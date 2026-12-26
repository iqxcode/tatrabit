import koffi from 'koffi'
import { DeviceError, winError, type BlockDevice, type OpenOptions } from './device'

/** Priamy prístup k \\.\PhysicalDriveN cez Win32 API (bez vlastného natívneho modulu). */

const k32 = koffi.load('kernel32.dll')
const CreateFileW = k32.func(
  'intptr_t __stdcall CreateFileW(str16 name, uint32_t access, uint32_t share, void* sa, uint32_t disp, uint32_t flags, intptr_t tpl)'
)
const CloseHandle = k32.func('bool __stdcall CloseHandle(intptr_t h)')
const GetLastError = k32.func('uint32_t __stdcall GetLastError()')
const ReadFile = k32.func('bool __stdcall ReadFile(intptr_t h, void* buf, uint32_t n, _Out_ uint32_t* done, void* ov)')
const WriteFile = k32.func(
  'bool __stdcall WriteFile(intptr_t h, const void* buf, uint32_t n, _Out_ uint32_t* done, void* ov)'
)
const SetFilePointerEx = k32.func('bool __stdcall SetFilePointerEx(intptr_t h, int64_t dist, void* out, uint32_t method)')
const FlushFileBuffers = k32.func('bool __stdcall FlushFileBuffers(intptr_t h)')
const DeviceIoControl = k32.func(
  'bool __stdcall DeviceIoControl(intptr_t h, uint32_t code, void* i, uint32_t il, void* o, uint32_t ol, _Out_ uint32_t* ret, void* ov)'
)
const FindFirstVolumeW = k32.func('intptr_t __stdcall FindFirstVolumeW(void* buf, uint32_t len)')
const FindNextVolumeW = k32.func('bool __stdcall FindNextVolumeW(intptr_t h, void* buf, uint32_t len)')
const FindVolumeClose = k32.func('bool __stdcall FindVolumeClose(intptr_t h)')

const GENERIC_READ = 0x80000000
const GENERIC_WRITE = 0x40000000
const SHARE_RW = 3
const OPEN_EXISTING = 3
const FLAG_NO_BUFFERING = 0x20000000
const FLAG_WRITE_THROUGH = 0x80000000

const IOCTL_DISK_GET_DRIVE_GEOMETRY_EX = 0x000700a0
const IOCTL_DISK_UPDATE_PROPERTIES = 0x00070140
const IOCTL_VOLUME_GET_VOLUME_DISK_EXTENTS = 0x00560000
const FSCTL_LOCK_VOLUME = 0x00090018
const FSCTL_DISMOUNT_VOLUME = 0x00090020

const open = (path: string, access: number, flags = 0): number =>
  Number(CreateFileW(path, access, SHARE_RW, null, OPEN_EXISTING, flags, 0))

function ioctl(h: number, code: number, outLen = 0): Buffer | null {
  const out = outLen ? Buffer.alloc(outLen) : null
  return DeviceIoControl(h, code, null, 0, out, outLen, [0], null) ? (out ?? Buffer.alloc(0)) : null
}

/** GUID cesty (bez koncového \) všetkých zväzkov, ktoré zasahujú na daný disk. */
function volumesOnDisk(disk: number): string[] {
  const found: string[] = []
  const name = Buffer.alloc(520)
  const find = Number(FindFirstVolumeW(name, 260))
  if (find === -1) throw winError(GetLastError())
  try {
    do {
      const path = name.toString('utf16le').split('\0')[0].replace(/\\$/, '')
      const h = open(path, 0)
      if (h === -1) continue
      try {
        // VOLUME_DISK_EXTENTS: počet @0, potom 24-bajtové DISK_EXTENT od @8
        const ext = ioctl(h, IOCTL_VOLUME_GET_VOLUME_DISK_EXTENTS, 8 + 24 * 32)
        if (!ext) continue
        for (let i = 0; i < Math.min(32, ext.readUInt32LE(0)); i++) {
          if (ext.readUInt32LE(8 + i * 24) === disk) {
            found.push(path)
            break
          }
        }
      } finally {
        CloseHandle(h)
      }
    } while (FindNextVolumeW(find, name, 260))
  } finally {
    FindVolumeClose(find)
  }
  return found
}

const sleep = (ms: number): void => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)

/** Zamkne a odpojí zväzok; handle musí ostať otvorený počas celého zápisu. */
function lockVolume(path: string, force: boolean): number {
  const h = open(path, (GENERIC_READ | GENERIC_WRITE) >>> 0)
  if (h === -1) throw winError(GetLastError())
  let locked = false
  for (let i = 0; i < 10 && !locked; i++) {
    if (i) sleep(300)
    locked = !!ioctl(h, FSCTL_LOCK_VOLUME)
  }
  if (!locked && !force) {
    CloseHandle(h)
    throw new DeviceError('err.locked')
  }
  if (!ioctl(h, FSCTL_DISMOUNT_VOLUME)) {
    const code = GetLastError()
    CloseHandle(h)
    throw winError(code)
  }
  return h
}

export class WinDevice implements BlockDevice {
  readonly size: number
  readonly sectorSize: number
  private readonly handle: number
  private readonly volumes: number[] = []

  constructor(
    disk: number,
    private readonly opts: OpenOptions
  ) {
    const access = opts.write ? (GENERIC_READ | GENERIC_WRITE) >>> 0 : GENERIC_READ
    const flags = (FLAG_NO_BUFFERING | (opts.write && opts.writeThrough ? FLAG_WRITE_THROUGH : 0)) >>> 0
    this.handle = open(`\\\\.\\PhysicalDrive${disk}`, access, flags)
    if (this.handle === -1) throw winError(GetLastError())
    try {
      // DISK_GEOMETRY_EX: BytesPerSector @20, DiskSize @24
      const geo = ioctl(this.handle, IOCTL_DISK_GET_DRIVE_GEOMETRY_EX, 256)
      if (!geo) throw winError(GetLastError())
      this.sectorSize = geo.readUInt32LE(20)
      this.size = Number(geo.readBigInt64LE(24))
      if (this.size !== opts.expectedSize) {
        throw new DeviceError('err.diskChanged')
      }
      if (opts.write) {
        for (const v of volumesOnDisk(disk)) this.volumes.push(lockVolume(v, opts.forceDismount))
      }
    } catch (e) {
      this.close()
      throw e
    }
  }

  alloc(size: number): Buffer {
    const align = Math.max(4096, this.sectorSize)
    const raw = Buffer.alloc(size + align)
    const shift = (align - Number(koffi.address(raw) % BigInt(align))) % align
    return raw.subarray(shift, shift + size)
  }

  private transfer(fn: typeof ReadFile, buf: Buffer, offset: number): void {
    if (!SetFilePointerEx(this.handle, offset, null, 0)) throw winError(GetLastError())
    const done = [0]
    if (!fn(this.handle, buf, buf.length, done, null)) throw winError(GetLastError())
    if (done[0] !== buf.length) throw new DeviceError('err.short', { done: done[0], want: buf.length })
  }

  read(buf: Buffer, offset: number): void {
    this.transfer(ReadFile, buf, offset)
  }

  write(buf: Buffer, offset: number): void {
    this.transfer(WriteFile, buf, offset)
  }

  flush(): void {
    if (!FlushFileBuffers(this.handle)) {
      const code = GetLastError()
      // 1 = ERROR_INVALID_FUNCTION: niektoré USB čítačky flush nepodporujú
      if (code !== 1 && code !== 50) throw winError(code)
    }
  }

  alive(): boolean {
    const geo = ioctl(this.handle, IOCTL_DISK_GET_DRIVE_GEOMETRY_EX, 256)
    return !!geo && Number(geo.readBigInt64LE(24)) === this.size
  }

  close(): void {
    if (this.opts.write) ioctl(this.handle, IOCTL_DISK_UPDATE_PROPERTIES)
    for (const v of this.volumes.splice(0)) CloseHandle(v)
    CloseHandle(this.handle)
  }
}
