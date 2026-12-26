import { winError, type BlockDevice } from './device'

export interface SimFaults {
  /** Rozsahy [od, do) v bajtoch. */
  readErrors?: [number, number][]
  writeErrors?: [number, number][]
  corrupt?: [number, number][]
  slow?: [number, number][]
  /** Falošná kapacita: adresy sa zrkadlia modulo táto hodnota. */
  realSize?: number
  /** Od koľkej operácie je zariadenie „odpojené“. */
  unplugAfterOps?: number
  /** Simulovať reálnu rýchlosť (iba pre UI). */
  throttle?: boolean
}

const hit = (r: [number, number][] | undefined, off: number, len: number): boolean =>
  !!r?.some(([a, b]) => off < b && off + len > a)

const sleep = (ms: number): void => {
  if (ms > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

/** Disk v pamäti s voliteľnými chybami – pre testy a režim `--simulate`. */
export class SimDevice implements BlockDevice {
  readonly sectorSize = 512
  readonly data: Buffer
  private ops = 0

  constructor(
    readonly size: number,
    private readonly faults: SimFaults = {}
  ) {
    this.data = Buffer.alloc(faults.realSize ?? size)
  }

  alloc(size: number): Buffer {
    return Buffer.alloc(size)
  }

  private op(buf: Buffer, offset: number, mbps: number): void {
    if (offset % 512 || buf.length % 512) throw winError(87)
    if (offset + buf.length > this.size) throw winError(38)
    this.ops++
    if (!this.alive()) throw winError(1167)
    if (this.faults.throttle) {
      const curve = 1 - 0.45 * (offset / this.size)
      sleep(buf.length / (mbps * 1000 * curve * (0.9 + Math.random() * 0.2)))
    }
    if (hit(this.faults.slow, offset, buf.length)) sleep(this.faults.throttle ? 600 : 30)
  }

  read(buf: Buffer, offset: number): void {
    this.op(buf, offset, 160)
    if (hit(this.faults.readErrors, offset, buf.length)) throw winError(23)
    const at = offset % this.data.length
    this.data.copy(buf, 0, at, at + buf.length)
    for (const [a, b] of this.faults.corrupt ?? []) {
      const i = Math.max(a, offset)
      if (i < Math.min(b, offset + buf.length)) buf[i - offset] ^= 0x01
    }
  }

  write(buf: Buffer, offset: number): void {
    this.op(buf, offset, 90)
    if (hit(this.faults.writeErrors, offset, buf.length)) throw winError(1117)
    buf.copy(this.data, offset % this.data.length)
  }

  flush(): void {}
  alive(): boolean {
    return this.faults.unplugAfterOps === undefined || this.ops <= this.faults.unplugAfterOps
  }
  close(): void {}
}

const MB = 1024 * 1024
export const SIM_SIZE = 512 * MB

export const createDemoDevice = (): SimDevice =>
  new SimDevice(SIM_SIZE, {
    throttle: true,
    readErrors: [[300 * MB, 302 * MB]],
    corrupt: [[410 * MB, 411 * MB]],
    slow: [[150 * MB, 152 * MB]]
  })
