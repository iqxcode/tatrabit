import { MsgError, type MsgKey } from '../shared/i18n'

/** Minimálne rozhranie blokového zariadenia, nad ktorým beží test. */
export interface BlockDevice {
  readonly size: number
  readonly sectorSize: number
  /** Buffer vhodne zarovnaný pre toto zariadenie. */
  alloc(size: number): Buffer
  /** Prečíta/zapíše presne buf.length bajtov, inak vyhodí DeviceError. */
  read(buf: Buffer, offset: number): void
  write(buf: Buffer, offset: number): void
  flush(): void
  /** false = zariadenie zmizlo (odpojené), test nemá zmysel dokončovať. */
  alive(): boolean
  close(): void
}

export class DeviceError extends MsgError {}

const KNOWN = [2, 5, 19, 21, 23, 27, 32, 55, 121, 483, 1117, 1167]
const ALIAS: Record<number, number> = { 433: 1167 }

const ERRNO: Record<string, MsgKey> = {
  EIO: 'win.1117',
  ENODATA: 'win.23',
  EILSEQ: 'win.23',
  EREMOTEIO: 'win.1117',
  ETIMEDOUT: 'win.121',
  EROFS: 'win.19',
  ENXIO: 'win.1167',
  ENODEV: 'win.1167',
  ENOENT: 'win.1167',
  ENOMEDIUM: 'win.21',
  EACCES: 'err.permission',
  EPERM: 'err.permission',
  EBUSY: 'err.locked'
}

/** Chyba podľa errno (Linux, macOS). */
export function posixError(e: unknown): DeviceError {
  const code = (e as NodeJS.ErrnoException)?.code
  const key = code && ERRNO[code]
  return key ? new DeviceError(key, { code }) : new DeviceError('err.raw', { text: String((e as Error)?.message ?? e) })
}

export interface OpenOptions {
  write: boolean
  writeThrough: boolean
  forceDismount: boolean
  /** Veľkosť zo zoznamu diskov; nesúlad = pod tou istou cestou je už iný disk. */
  expectedSize: number
}

/** Chyba podľa kódu Windows (GetLastError). */
export function winError(code: number): DeviceError {
  const known = ALIAS[code] ?? code
  return new DeviceError(`win.${KNOWN.includes(known) ? known : 0}` as MsgKey, { code })
}
