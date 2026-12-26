import type { DiskInfo } from '../shared/types'
import { failClosed, run } from './common'

type Plist = string | number | boolean | Plist[] | { [key: string]: Plist }
type Dict = { [key: string]: Plist }

const unescape = (s: string): string =>
  s.replace(/&(lt|gt|quot|apos|amp|#(\d+)|#x([\da-f]+));/gi, (_, n: string, dec?: string, hex?: string) =>
    dec
      ? String.fromCodePoint(Number(dec))
      : hex
        ? String.fromCodePoint(parseInt(hex, 16))
        : { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[n.toLowerCase()]!
  )

/** Čítač XML plistov v rozsahu, aký vypisuje diskutil. */
export function parsePlist(xml: string): Plist {
  const body = xml.slice(xml.indexOf('<plist'))
  const tokens = [...body.matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>([^<]*)/gi)].map((m) => ({
    close: !!m[1],
    tag: m[2],
    empty: !!m[3],
    text: m[4]
  }))
  let i = 1 // za <plist>
  const value = (): Plist => {
    const tok = tokens[i++]
    if (!tok || tok.close) throw new Error('Neplatný plist')
    if (tok.tag === 'true' || tok.tag === 'false') {
      if (!tok.empty) i++
      return tok.tag === 'true'
    }
    if (tok.tag === 'dict') {
      const out: Dict = {}
      if (tok.empty) return out
      while (!tokens[i].close) {
        const key = unescape(tokens[i].text)
        i += 2 // <key> a </key>
        out[key] = value()
      }
      i++
      return out
    }
    if (tok.tag === 'array') {
      const out: Plist[] = []
      if (tok.empty) return out
      while (!tokens[i].close) out.push(value())
      i++
      return out
    }
    if (!tok.empty) i++
    return tok.tag === 'integer' || tok.tag === 'real' ? Number(tok.text) : tok.empty ? '' : unescape(tok.text)
  }
  return value()
}

const DISKUTIL = '/usr/sbin/diskutil'
export const diskutil = async (...args: string[]): Promise<Dict> => parsePlist(await run(DISKUTIL, args)) as Dict

const str = (v: Plist | undefined): string => (typeof v === 'string' ? v.trim() : '')
const list = (v: Plist | undefined): Dict[] => (Array.isArray(v) ? (v as Dict[]) : [])
/** disk0s2 → disk0 */
const whole = (id: string): string => /^disk\d+/.exec(id)?.[0] ?? ''
/** `info` a `list` pomenúvajú fyzické úložisko APFS rôzne. */
const stores = (d: Dict): string[] =>
  list(d.APFSPhysicalStores).map((s) => whole(str(s.APFSPhysicalStore) || str(s.DeviceIdentifier)))

/** Disky, na ktorých leží „/“: pri APFS aj fyzický disk pod kontajnerom. */
export const systemDisks = (rootInfo: Dict): Set<string> =>
  new Set([whole(str(rootInfo.ParentWholeDisk)), ...stores(rootInfo)].filter(Boolean))

export function parseMacDisks(infos: Dict[], all: Dict, rootInfo: Dict): DiskInfo[] {
  const sys = systemDisks(rootInfo)
  const entries = list(all.AllDisksAndPartitions)
  const volume = (v: Dict): DiskInfo['volumes'][number] => ({
    mount: str(v.MountPoint),
    label: str(v.VolumeName),
    fs: str(v.Content)
  })
  const disks = infos
    .filter((d) => Number(d.Size) > 0)
    .map((d): DiskInfo => {
      const id = str(d.DeviceIdentifier)
      const own = entries.filter((e) => str(e.DeviceIdentifier) === id)
      const containers = entries.filter((e) => stores(e).includes(id))
      const system = sys.has(id)
      return {
        id: `/dev/${id}`,
        name: str(d.MediaName) || str(d.IORegistryEntryName) || id,
        serial: '',
        uniqueId: str(d.DiskUUID) || str(d.DeviceTreePath),
        bus: str(d.BusProtocol),
        size: Number(d.Size),
        removable: !system && (d.Internal === false || d.RemovableMedia === true || d.RemovableMediaOrExternalDevice === true),
        system,
        readOnly: d.WritableMedia === false,
        offline: false,
        volumes: [
          ...own.flatMap((e) => [e, ...list(e.Partitions)]).filter((v) => str(v.VolumeName) || str(v.MountPoint)),
          ...containers.flatMap((e) => list(e.APFSVolumes))
        ].map(volume)
      }
    })
  return failClosed(disks)
}

export async function listMacDisks(): Promise<DiskInfo[]> {
  const [physical, all, root] = await Promise.all([
    diskutil('list', '-plist', 'physical'),
    diskutil('list', '-plist'),
    diskutil('info', '-plist', '/')
  ])
  const ids = Array.isArray(physical.WholeDisks) ? (physical.WholeDisks as string[]) : []
  // Disk odpojený uprostred zisťovania jednoducho vynecháme.
  const infos = await Promise.all(ids.map((id) => diskutil('info', '-plist', id).catch(() => null)))
  return parseMacDisks(infos.filter((d) => d !== null), all, root)
}
