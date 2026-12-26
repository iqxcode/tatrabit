import { readFileSync } from 'node:fs'
import type { DiskInfo } from '../shared/types'
import { failClosed, run } from './common'

type Flag = boolean | string | number | null

export interface LsblkNode {
  name: string
  path: string
  type: string
  size: number | string | null
  model?: string | null
  vendor?: string | null
  serial?: string | null
  tran?: string | null
  rm?: Flag
  ro?: Flag
  hotplug?: Flag
  label?: string | null
  fstype?: string | null
  wwn?: string | null
  mountpoint?: string | null
  mountpoints?: (string | null)[]
  children?: LsblkNode[]
}

const COLUMNS = 'NAME,PATH,TYPE,SIZE,MODEL,VENDOR,SERIAL,TRAN,RM,RO,HOTPLUG,LABEL,FSTYPE,WWN'
/** Čokoľvek z tohto na disku znamená, že na ňom beží systém. */
const SYSTEM_MOUNTS = /^(\/|\[SWAP\]|\/(boot|efi|usr|var|home|etc|opt|root|srv|nix)(\/.*)?)$/

// Staršie verzie lsblk vracajú "0"/"1" namiesto true/false.
const flag = (v: Flag | undefined): boolean => v === true || v === 1 || v === '1'
const text = (v: string | null | undefined): string => (v ?? '').trim()

export const flatten = (n: LsblkNode): LsblkNode[] => [n, ...(n.children ?? []).flatMap(flatten)]
export const mountsOf = (n: LsblkNode): string[] =>
  (n.mountpoints ?? [n.mountpoint ?? null]).filter((m): m is string => !!m)
export const isSystemDisk = (n: LsblkNode): boolean =>
  flatten(n).some((c) => mountsOf(c).some((m) => SYSTEM_MOUNTS.test(m)))

/** Strom zariadení; `device` obmedzí výpis na jeden disk. */
export async function lsblk(device?: string): Promise<LsblkNode[]> {
  const args = (mount: string): string[] => ['-J', '-b', '-o', `${COLUMNS},${mount}`, ...(device ? [device] : [])]
  // MOUNTPOINTS pozná až util-linux 2.37
  const out = await run('lsblk', args('MOUNTPOINTS')).catch(() => run('lsblk', args('MOUNTPOINT')))
  return (JSON.parse(out) as { blockdevices: LsblkNode[] }).blockdevices
}

/** `cardType` vracia "SD" pre pamäťové karty a "MMC" pre vstavanú eMMC. */
export function parseLsblk(nodes: LsblkNode[], cardType: (name: string) => string): DiskInfo[] {
  const disks = nodes
    .filter((n) => n.type === 'disk' && Number(n.size) > 0 && !/^(zram|ram|nbd|fd)\d|^mmcblk\d+(boot|rpmb)/.test(n.name))
    .map((n): DiskInfo => {
      const mmc = n.name.startsWith('mmcblk')
      const system = isSystemDisk(n)
      return {
        id: n.path,
        name: [text(n.vendor), text(n.model)].filter(Boolean).join(' ') || n.name,
        serial: text(n.serial),
        uniqueId: text(n.wwn),
        bus: mmc ? cardType(n.name) || 'MMC' : text(n.tran).toUpperCase(),
        size: Number(n.size),
        removable: !system && (flag(n.rm) || flag(n.hotplug) || n.tran === 'usb' || (mmc && cardType(n.name) === 'SD')),
        system,
        readOnly: flag(n.ro),
        offline: false,
        volumes: flatten(n)
          .filter((c) => c.fstype || mountsOf(c).length)
          .map((c) => ({ mount: mountsOf(c)[0] ?? '', label: text(c.label), fs: text(c.fstype) }))
      }
    })
  return failClosed(disks)
}

export async function listLinuxDisks(): Promise<DiskInfo[]> {
  return parseLsblk(await lsblk(), (name) => {
    try {
      return readFileSync(`/sys/block/${name}/device/type`, 'utf8').trim()
    } catch {
      return ''
    }
  })
}
