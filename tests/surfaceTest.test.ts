import { describe, expect, it } from 'vitest'
import { SimDevice, type SimFaults } from '../src/engine/simDevice'
import { SurfaceTest } from '../src/engine/surfaceTest'
import {
  BINS,
  CELL,
  DEFAULT_SETTINGS,
  type DiskInfo,
  type EngineEvent,
  type PatternId,
  type Settings,
  type TestMode
} from '../src/shared/types'

const KB = 1024
const MB = 1024 * KB
const SIZE = 8 * MB

function setup(mode: TestMode, faults: SimFaults = {}, s: Partial<Settings> = {}, size = SIZE, random = false) {
  const dev = new SimDevice(size, faults)
  const events: EngineEvent[] = []
  const settings = { ...DEFAULT_SETTINGS, blockSize: 64 * KB, retries: 0, ...s }
  const test = new SurfaceTest(dev, { disk: { size } as DiskInfo, mode, random, settings }, (e) => events.push(e), 42)
  return { dev, events, test }
}

describe('čítanie', () => {
  it('prejde celý disk a nikdy nezapíše', async () => {
    const { dev, test } = setup('read', {}, {}, SIZE + 512)
    dev.data.fill(0x5a)
    dev.write = () => {
      throw new Error('zápis v režime čítania!')
    }
    const r = await test.run()
    expect(r.status).toBe('passed')
    expect(r.done).toBe(SIZE + 512)
    expect(r.cells.read.every((c) => c === CELL.ok)).toBe(true)
    expect(dev.data.every((b) => b === 0x5a)).toBe(true)
  })

  it('nahlási presnú pozíciu chybného bloku a pokračuje', async () => {
    const { test } = setup('read', { readErrors: [[MB + 512, MB + 1024]] })
    const r = await test.run()
    expect(r.status).toBe('failed')
    expect(r.errors).toHaveLength(1)
    expect(r.errors[0]).toMatchObject({ offset: MB, length: 64 * KB, kind: 'io', phase: 'read' })
    expect(r.done).toBe(SIZE)
  })

  it('opakuje podľa nastavenia', async () => {
    const { test, events } = setup('read', {}, { repeats: 3 })
    const r = await test.run()
    expect(r.done).toBe(3 * SIZE)
    expect(events.filter((e) => e.type === 'pass')).toHaveLength(2)
  })

  it('zastaví po dosiahnutí limitu chýb', async () => {
    const { test } = setup('read', { readErrors: [[0, SIZE]] }, { stopAfterErrors: 5 })
    const r = await test.run()
    expect(r.status).toBe('failed')
    expect(r.errorCount).toBe(5)
  })

  it('odpojený disk ukončí test', async () => {
    const { test } = setup('read', { unplugAfterOps: 10 }, { retries: 3 })
    const r = await test.run()
    expect(r.status).toBe('aborted')
    expect(r.errorCount).toBe(0)
  })

  it('označí pomalé bloky', async () => {
    const { test } = setup('read', { slow: [[0, 1]] }, { slowBlockMs: 10 })
    const r = await test.run()
    expect(r.slowCount).toBeGreaterThanOrEqual(1)
    expect(r.cells.read[0]).toBe(CELL.slow)
    // Čas bloku v dieliku je najdlhší z jeho blokov a sedí so štatistikou.
    expect(r.blockMs.read[0]).toBeGreaterThan(10)
    expect(Math.max(...r.blockMs.read.map((v) => v ?? 0))).toBe(r.stats.read!.maxMs)
    expect(r.blockMs.write.every((v) => v === null)).toBe(true)
  })
})

describe('náhodné poradie', () => {
  const offsets = (dev: SimDevice, op: 'read' | 'write'): number[] => {
    const seen: number[] = []
    const original = dev[op].bind(dev)
    dev[op] = (b, offset) => {
      seen.push(offset)
      original(b, offset)
    }
    return seen
  }
  const sorted = (a: number[]): number[] => a.toSorted((x, y) => x - y)

  it('čítanie prejde každý blok práve raz, aj kratší posledný, a nezapisuje', async () => {
    const { dev, test } = setup('read', {}, {}, SIZE + 512, true)
    const reads = offsets(dev, 'read')
    const writes = offsets(dev, 'write')
    const r = await test.run()
    const all = Array.from({ length: SIZE / (64 * KB) + 1 }, (_, i) => i * 64 * KB)
    expect(r.status).toBe('passed')
    expect(r.done).toBe(SIZE + 512)
    expect(reads).not.toEqual(all)
    expect(Math.min(...reads.slice(1).map((v, i) => Math.abs(v - reads[i])))).toBeGreaterThanOrEqual((SIZE * 10) / 100)
    expect(sorted(reads)).toEqual(all)
    expect(writes).toEqual([])
    expect(r.cells.read.every((c) => c === CELL.ok)).toBe(true)
  })

  it.each(['pass', 'block'] as const)('zápis a overenie (%s) ostane v rozsahu a nájde chybu', async (verifyStrategy) => {
    const at = 3 * MB + 777
    const s = { verifyStrategy, rangeStart: 25, rangeEnd: 50 }
    const { dev, test } = setup('write', { corrupt: [[at, at + 1]] }, s, SIZE, true)
    const reads = offsets(dev, 'read')
    const writes = offsets(dev, 'write')
    const r = await test.run()
    const all = Array.from({ length: (2 * MB) / (64 * KB) }, (_, i) => 2 * MB + i * 64 * KB)
    expect(writes).not.toEqual(all)
    expect(sorted(writes)).toEqual(all)
    expect(sorted(reads)).toEqual(all)
    expect(r.errors).toHaveLength(1)
    expect(r.errors[0].message).toEqual({ key: 'err.mismatch', args: { count: 1, at } })
  })

  it('odhalí falošnú kapacitu', async () => {
    const { test } = setup('write', { realSize: SIZE / 2 }, {}, SIZE, true)
    expect((await test.run()).errorCount).toBe(SIZE / 2 / (64 * KB))
  })
})

const patterns: PatternId[] = ['random', 'zeros', 'ones', '55', 'AA', 'cycle', 'address', 'custom']

describe.each(['pass', 'block'] as const)('zápis a overenie (%s)', (verifyStrategy) => {
  it.each(patterns)('dobrý disk prejde so vzorom %s', async (pattern) => {
    const { test } = setup('write', {}, { verifyStrategy, pattern, repeats: 2, customPattern: 'AB CD EF' }, 2 * MB + 512)
    const r = await test.run()
    expect(r.status).toBe('passed')
    expect(r.done).toBe(r.total)
  })

  it('odhalí jeden zmenený bajt', async () => {
    const at = 3 * MB + 777
    const { test } = setup('write', { corrupt: [[at, at + 1]] }, { verifyStrategy })
    const r = await test.run()
    expect(r.errors).toHaveLength(1)
    expect(r.errors[0].kind).toBe('mismatch')
    expect(r.errors[0].message).toEqual({ key: 'err.mismatch', args: { count: 1, at } })
  })

  it('chybu zápisu ráta raz', async () => {
    const { test } = setup('write', { writeErrors: [[MB, MB + 1]] }, { verifyStrategy })
    const r = await test.run()
    expect(r.errorCount).toBe(1)
    expect(r.errors[0]).toMatchObject({ phase: 'write', kind: 'io' })
  })

  it('nezapíše mimo zvoleného rozsahu', async () => {
    const { dev, test } = setup('write', {}, { verifyStrategy, pattern: 'ones', rangeStart: 25, rangeEnd: 50 })
    const r = await test.run()
    expect([r.rangeFrom, r.rangeTo]).toEqual([2 * MB, 4 * MB])
    expect(dev.data.subarray(0, 2 * MB).every((b) => b === 0)).toBe(true)
    expect(dev.data.subarray(2 * MB, 4 * MB).every((b) => b === 0xff)).toBe(true)
    expect(dev.data.subarray(4 * MB).every((b) => b === 0)).toBe(true)
  })
})

it.each(['random', 'address'] as const)('vzor %s odhalí falošnú kapacitu', async (pattern) => {
  const { test } = setup('write', { realSize: SIZE / 2 }, { pattern })
  const r = await test.run()
  expect(r.errorCount).toBe(SIZE / 2 / (64 * KB))
})

it('chybný blok označí na mape iba svoje políčko', async () => {
  const block = 4 * KB
  const bad = Array.from({ length: BINS / 10 }, (_, i) => i * 10 + (i % 10))
  const readErrors = bad.map((i): [number, number] => [i * block, i * block + 1])
  const { test } = setup('read', { readErrors }, { blockSize: block }, BINS * block)
  const r = await test.run()
  expect(r.cells.read.flatMap((c, i) => (c === CELL.error ? [i] : []))).toEqual(bad)
})

it.each(['pass', 'block'] as const)('mapa rozlišuje zápis a čítanie (%s)', async (verifyStrategy) => {
  const block = 4 * KB
  const one = (i: number): [number, number][] => [[i * block, i * block + 1]]
  const { test, events } = setup(
    'write',
    { writeErrors: one(10), readErrors: one(20), corrupt: one(30) },
    { blockSize: block, verifyStrategy, slowBlockMs: 10000 },
    BINS * block
  )
  const { cells } = await test.run()
  const at = (i: number): number[] => [cells.write[i], cells.read[i]]
  expect(at(0)).toEqual([CELL.ok, CELL.ok])
  // Nezapísaný blok sa neoveruje
  expect(at(10)).toEqual([CELL.error, CELL.none])
  expect(at(20)).toEqual([CELL.ok, CELL.error])
  expect(at(30)).toEqual([CELL.ok, CELL.error])
  // Priebežné udalosti musia poskladať tú istú mapu ako výsledok
  const live = { read: new Array(BINS).fill(CELL.none), write: new Array(BINS).fill(CELL.none) }
  for (const e of events) if (e.type === 'progress') for (const c of e.cells) live[c.phase][c.i] = c.state
  expect(live).toEqual(cells)
})

it('v režime čítania ostane mapa zápisu prázdna', async () => {
  const r = await setup('read').test.run()
  expect(r.cells.write.every((c) => c === CELL.none)).toBe(true)
})

it('pauza zastaví prácu, zrušenie test ukončí', async () => {
  const { test, events } = setup('read', { slow: [[0, SIZE]] })
  const running = test.run()
  test.pause()
  await new Promise((r) => setTimeout(r, 150))
  const progress = () => events.filter((e) => e.type === 'progress').at(-1)!.progress
  expect(progress().paused).toBe(true)
  const done = progress().done
  await new Promise((r) => setTimeout(r, 100))
  expect(progress().done).toBe(done)
  test.resume()
  await new Promise((r) => setTimeout(r, 100))
  test.cancel()
  const r = await running
  expect(r.status).toBe('cancelled')
  expect(r.done).toBeGreaterThan(done)
  expect(r.done).toBeLessThan(SIZE)
})

describe('štatistika', () => {
  it('drží poradie min ≤ medián ≤ max a ráta všetky opakovania', async () => {
    const { test } = setup('write', { slow: [[0, 1]] }, { repeats: 2 }, SIZE + 512)
    const { stats } = await test.run()
    for (const s of [stats.read!, stats.write!]) {
      expect(s.bytes).toBe(2 * (SIZE + 512))
      expect(s.min).toBeLessThanOrEqual(s.median)
      expect(s.median).toBeLessThanOrEqual(s.max)
      expect(s.maxMs).toBeGreaterThanOrEqual(25)
      expect(s.min).toBeLessThan((64 * KB) / 0.025)
    }
  })

  it('bez úspešnej operácie nie je štatistika', async () => {
    const { test } = setup('read', { readErrors: [[0, SIZE]] })
    const { stats } = await test.run()
    expect(stats).toEqual({ read: null, write: null })
  })
})
