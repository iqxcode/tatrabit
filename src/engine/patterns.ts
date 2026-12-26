import { MsgError } from '../shared/i18n'
import { parseHexPattern, type PatternId } from '../shared/types'

/** Naplní `buf` očakávanými dátami pre daný offset disku. Musí byť deterministická: volá sa pri zápise aj overení. */
export type Fill = (buf: Buffer, offset: number) => void

const CYCLE = [0x55, 0xaa, 0xff, 0x00]

export function createPattern(id: PatternId, customHex: string, seed: number, pass: number): Fill {
  switch (id) {
    case 'zeros':
      return (b) => void b.fill(0)
    case 'ones':
      return (b) => void b.fill(0xff)
    case '55':
      return (b) => void b.fill(0x55)
    case 'AA':
      return (b) => void b.fill(0xaa)
    case 'cycle':
      return (b) => void b.fill(CYCLE[(pass - 1) % CYCLE.length])
    case 'custom': {
      const bytes = parseHexPattern(customHex)
      if (!bytes) throw new MsgError('set.badHex')
      return (b) => void b.fill(bytes)
    }
    case 'address':
      // Každých 16 bajtov nesie svoju absolútnu adresu a jej doplnok – odhalí falošnú kapacitu.
      return (b, offset) => {
        for (let i = 0; i + 16 <= b.length; i += 16) {
          const a = offset + i
          const lo = a >>> 0
          const hi = Math.floor(a / 0x100000000) >>> 0
          b.writeUInt32LE(lo, i)
          b.writeUInt32LE(hi, i + 4)
          b.writeUInt32LE(~lo >>> 0, i + 8)
          b.writeUInt32LE(~hi >>> 0, i + 12)
        }
      }
    case 'random':
      // xorshift32; seed závisí od adresy, takže aj zrkadlené bloky sa líšia.
      return (b, offset) => {
        const words = new Uint32Array(b.buffer, b.byteOffset, b.length >>> 2)
        const sector = Math.floor(offset / 512)
        let x =
          (Math.imul(sector >>> 0, 0x9e3779b1) ^
            Math.imul(Math.floor(sector / 0x100000000) + 1, 0x85ebca6b) ^
            Math.imul(seed + pass, 0xc2b2ae35)) >>>
            0 || 1
        for (let i = 0; i < words.length; i++) {
          x ^= x << 13
          x ^= x >>> 17
          x ^= x << 5
          words[i] = x
        }
      }
  }
}
