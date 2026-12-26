import { execFileSync } from 'node:child_process'
import { closeSync, constants, fsyncSync, openSync, readFileSync, readSync, writeSync } from 'node:fs'
import koffi from 'koffi'
import { flatten, isSystemDisk, lsblk, mountsOf } from '../disks/linux'
import { diskutil, parsePlist, systemDisks } from '../disks/mac'
import { DeviceError, posixError, type BlockDevice, type OpenOptions } from './device'

/** Priamy prístup k blokovým zariadeniam na Linuxe (/dev/sdX) a macOS (/dev/diskN). Beží s právami roota. */

const MAC = process.platform === 'darwin'

interface Geometry {
  size: number
  sectorSize: number
}

function geometry(id: string): Geometry {
  const name = id.slice('/dev/'.length)
  if (MAC) {
    const xml = execFileSync('/usr/sbin/diskutil', ['info', '-plist', name], { encoding: 'utf8', timeout: 30000 })
    const info = parsePlist(xml) as Record<string, unknown>
    return { size: Number(info.Size), sectorSize: Number(info.DeviceBlockSize) || 512 }
  }
  const sys = (f: string): number => Number(readFileSync(`/sys/class/block/${name}/${f}`, 'utf8'))
  // Súbor size je vždy v 512-bajtových jednotkách bez ohľadu na veľkosť sektora.
  return { size: sys('size') * 512, sectorSize: sys('queue/logical_block_size') }
}

/** Odpojí všetky zväzky. Systémový disk odmietne aj tu, nezávisle od kontroly v main. */
async function releaseVolumes(id: string, force: boolean): Promise<void> {
  if (MAC) {
    const sys = systemDisks(await diskutil('info', '-plist', '/'))
    if (!sys.size || sys.has(id.slice('/dev/'.length))) throw new DeviceError('deny.systemWrite')
    try {
      execFileSync('/usr/sbin/diskutil', ['unmountDisk', ...(force ? ['force'] : []), id], { stdio: 'pipe', timeout: 60000 })
    } catch {
      throw new DeviceError('err.locked')
    }
    return
  }
  const nodes = await lsblk(id)
  if (nodes.length !== 1 || isSystemDisk(nodes[0])) throw new DeviceError('deny.systemWrite')
  for (const n of flatten(nodes[0])) {
    if (!mountsOf(n).length) continue
    try {
      execFileSync('umount', ['--all-targets', n.path], { stdio: 'pipe', timeout: 60000 })
    } catch {
      throw new DeviceError('err.locked')
    }
  }
}

export async function openPosixDevice(id: string, opts: OpenOptions): Promise<PosixDevice> {
  if (!(MAC ? /^\/dev\/disk\d+$/ : /^\/dev\/[\w-]+$/).test(id)) throw new DeviceError('err.diskChanged')
  let geo: Geometry
  try {
    geo = geometry(id)
  } catch {
    throw new DeviceError('err.diskChanged')
  }
  if (geo.size !== opts.expectedSize) throw new DeviceError('err.diskChanged')
  if (opts.write) await releaseVolumes(id, opts.forceDismount)

  let flags = opts.write ? constants.O_RDWR : constants.O_RDONLY
  if (!MAC) {
    flags |= constants.O_DIRECT
    // O_EXCL na blokovom zariadení: zlyhá, ak ho používa pripojený zväzok, LVM, RAID…, a kým je otvorené, nedá sa pripojiť.
    if (opts.write) flags |= constants.O_EXCL
    if (opts.write && opts.writeThrough) flags |= constants.O_DSYNC
  }
  try {
    // Na macOS je bez vyrovnávacej pamäte znakové zariadenie rdiskN.
    return new PosixDevice(id, openSync(MAC ? id.replace('/disk', '/rdisk') : id, flags), geo)
  } catch (e) {
    throw posixError(e)
  }
}

export class PosixDevice implements BlockDevice {
  readonly size: number
  readonly sectorSize: number

  constructor(
    private readonly id: string,
    private readonly fd: number,
    geo: Geometry
  ) {
    this.size = geo.size
    this.sectorSize = geo.sectorSize
  }

  /** O_DIRECT vyžaduje pamäť zarovnanú aspoň na veľkosť sektora. */
  alloc(size: number): Buffer {
    const align = Math.max(4096, this.sectorSize)
    const raw = Buffer.alloc(size + align)
    const shift = (align - Number(koffi.address(raw) % BigInt(align))) % align
    return raw.subarray(shift, shift + size)
  }

  /** Jadro môže veľkú operáciu skrátiť, preto treba pokračovať až do konca bloku. */
  private transfer(op: typeof readSync | typeof writeSync, buf: Buffer, offset: number): void {
    let done = 0
    while (done < buf.length) {
      let n: number
      try {
        n = (op as (fd: number, b: Buffer, o: number, l: number, p: number) => number)(
          this.fd,
          buf,
          done,
          buf.length - done,
          offset + done
        )
      } catch (e) {
        throw posixError(e)
      }
      if (n <= 0) throw new DeviceError('err.short', { done, want: buf.length })
      done += n
    }
  }

  read(buf: Buffer, offset: number): void {
    this.transfer(readSync, buf, offset)
  }

  write(buf: Buffer, offset: number): void {
    this.transfer(writeSync, buf, offset)
  }

  flush(): void {
    try {
      fsyncSync(this.fd)
    } catch (e) {
      // Niektoré zariadenia (najmä rdisk na macOS) fsync nepodporujú.
      if (!['EINVAL', 'ENOTTY', 'ENOTSUP'].includes((e as NodeJS.ErrnoException).code ?? '')) throw posixError(e)
    }
  }

  alive(): boolean {
    try {
      return geometry(this.id).size === this.size
    } catch {
      return false
    }
  }

  close(): void {
    closeSync(this.fd)
  }
}
