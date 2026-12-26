import {
  BINS,
  CELL,
  MAX_ERRORS,
  type BlockError,
  type EngineEvent,
  type Phase,
  type PhaseStats,
  type Progress,
  type TestConfig,
  type TestResult
} from '../shared/types'
import { MsgError, toMsg, type Msg } from '../shared/i18n'
import type { BlockDevice } from './device'
import { spacedOrder } from './order'
import { createPattern, type Fill } from './patterns'

const REPORT_MS = 200
const YIELD_MS = 30

class Stop extends Error {
  constructor(
    readonly status: 'cancelled' | 'aborted' | 'failed',
    readonly reason?: Msg
  ) {
    super(status)
  }
}

/** Test povrchu nad ľubovoľným BlockDevice. Nezávisí od Electronu ani Windows. */
export class SurfaceTest {
  private paused = false
  private cancelled = false
  private wake: (() => void) | null = null

  constructor(
    private readonly dev: BlockDevice,
    private readonly config: TestConfig,
    private readonly emit: (e: EngineEvent) => void,
    private readonly seed = (Math.random() * 0x7fffffff) | 0
  ) {}

  pause(): void {
    this.paused = true
  }
  resume(): void {
    this.paused = false
    this.wake?.()
  }
  cancel(): void {
    this.cancelled = true
    this.wake?.()
  }

  async run(): Promise<TestResult> {
    const { dev, config } = this
    const s = config.settings
    const bs = s.blockSize
    if (bs % dev.sectorSize) throw new MsgError('err.sector', { n: dev.sectorSize })

    const from = Math.floor((dev.size * s.rangeStart) / 100 / bs) * bs
    const to = s.rangeEnd >= 100 ? dev.size : Math.min(dev.size, Math.ceil((dev.size * s.rangeEnd) / 100 / bs) * bs)
    const span = to - from
    const writing = config.mode === 'write'

    const buf = dev.alloc(bs)
    const expected = writing ? dev.alloc(bs) : buf
    const readSpeeds: (number | null)[] = new Array(BINS).fill(null)
    const writeSpeeds: (number | null)[] = new Array(BINS).fill(null)
    const blockMs: Record<Phase, (number | null)[]> = {
      read: new Array(BINS).fill(null),
      write: new Array(BINS).fill(null)
    }
    const cells: Record<Phase, number[]> = {
      read: new Array(BINS).fill(CELL.none),
      write: new Array(BINS).fill(CELL.none)
    }
    const acc = { read: newAcc(), write: newAcc() }
    const errors: BlockError[] = []
    let newErrors: BlockError[] = []
    const dirtyBins = new Set<string>()
    const dirtyCells = { read: new Set<number>(), write: new Set<number>() }

    const startedAt = new Date()
    const t0 = performance.now()
    let pausedMs = 0
    let lastReport = 0
    let lastYield = t0
    let recent = { bytes: 0, ms: 0 }

    const p: Progress = {
      phase: writing ? 'write' : 'read',
      pass: 1,
      passes: s.repeats,
      done: 0,
      total: span * s.repeats * (writing ? 2 : 1),
      position: from,
      speed: 0,
      avgRead: 0,
      avgWrite: 0,
      elapsedMs: 0,
      etaMs: null,
      errorCount: 0,
      slowCount: 0,
      paused: false
    }

    const refresh = (): void => {
      p.elapsedMs = performance.now() - t0 - pausedMs
      p.etaMs = p.done > 0 && p.elapsedMs > 1000 ? (p.elapsedMs * (p.total - p.done)) / p.done : null
      p.avgRead = rate(acc.read.bytes, acc.read.ms)
      p.avgWrite = rate(acc.write.bytes, acc.write.ms)
    }

    const report = (): void => {
      refresh()
      if (recent.ms > 0) p.speed = rate(recent.bytes, recent.ms)
      recent = { bytes: 0, ms: 0 }
      this.emit({
        type: 'progress',
        progress: { ...p },
        bins: [...dirtyBins].map((key) => {
          const phase: Phase = key[0] === 'r' ? 'read' : 'write'
          const i = Number(key.slice(1))
          return { i, phase, speed: (phase === 'read' ? readSpeeds : writeSpeeds)[i]!, blockMs: blockMs[phase][i]! }
        }),
        cells: (['read', 'write'] as const).flatMap((phase) =>
          [...dirtyCells[phase]].map((i) => ({ i, phase, state: cells[phase][i] }))
        ),
        errors: newErrors
      })
      dirtyBins.clear()
      dirtyCells.read.clear()
      dirtyCells.write.clear()
      newErrors = []
      lastReport = performance.now()
    }

    /** Pustí k slovu správy (pauza, zrušenie) a počká, kým trvá pauza. */
    const checkpoint = async (): Promise<void> => {
      const now = performance.now()
      if (now - lastReport >= REPORT_MS) report()
      if (now - lastYield >= YIELD_MS) {
        await new Promise((r) => setImmediate(r))
        lastYield = performance.now()
      }
      if (this.paused && !this.cancelled) {
        const since = performance.now()
        p.paused = true
        report()
        await new Promise<void>((r) => (this.wake = r))
        this.wake = null
        pausedMs += performance.now() - since
        p.paused = false
        report()
      }
      if (this.cancelled) throw new Stop('cancelled')
    }

    /** Označí dieliky mapy, ktoré blok pretína; horší stav vždy vyhráva. */
    const mark = (phase: Phase, offset: number, len: number, state: number): void => {
      // Násobí sa pred delením, inak by zaokrúhlenie na hranici označilo aj susedný dielik.
      const a = Math.floor(((offset - from) * BINS) / span)
      const b = Math.min(BINS - 1, Math.ceil(((offset + len - from) * BINS) / span) - 1)
      for (let i = a; i <= Math.max(a, b); i++) {
        if (state > cells[phase][i]) {
          cells[phase][i] = state
          dirtyCells[phase].add(i)
        }
      }
    }

    const addError = (e: BlockError): void => {
      p.errorCount++
      if (errors.length < MAX_ERRORS) {
        errors.push(e)
        newErrors.push(e)
      }
      mark(e.phase, e.offset, e.length, CELL.error)
      if (s.stopAfterErrors && p.errorCount >= s.stopAfterErrors) {
        throw new Stop('failed', { key: 'err.limit', args: { n: s.stopAfterErrors } })
      }
    }

    /** Jedna V/V operácia s opakovaním; true = úspech. */
    const io = (phase: Phase, b: Buffer, offset: number): boolean => {
      for (let attempt = 0; ; attempt++) {
        const start = performance.now()
        try {
          if (phase === 'read') dev.read(b, offset)
          else dev.write(b, offset)
          const ms = performance.now() - start
          const a = acc[phase]
          a.bytes += b.length
          a.ms += ms
          a.ops++
          a.maxMs = Math.max(a.maxMs, ms)
          // Kratší posledný blok by skreslil minimum, preto sa do rozdelenia neráta.
          if (b.length === bs) a.speeds.add(rate(bs, ms))
          recent.bytes += b.length
          recent.ms += ms
          const i = Math.min(BINS - 1, Math.floor(((offset - from) * BINS) / span))
          a.binBytes[i] += b.length
          a.binMs[i] += ms
          ;(phase === 'read' ? readSpeeds : writeSpeeds)[i] = rate(a.binBytes[i], a.binMs[i])
          blockMs[phase][i] = Math.max(blockMs[phase][i] ?? 0, ms)
          dirtyBins.add(phase[0] + i)
          // Aj blok prečítaný až na opakovaný pokus je podozrivý.
          const slow = ms > s.slowBlockMs || attempt > 0
          if (slow) p.slowCount++
          mark(phase, offset, b.length, slow ? CELL.slow : CELL.ok)
          return true
        } catch (e) {
          if (!dev.alive()) throw new Stop('aborted', { key: 'err.unplugged' })
          if (attempt >= s.retries) {
            addError({ offset, length: b.length, phase, kind: 'io', message: toMsg(e), pass: p.pass })
            return false
          }
        }
      }
    }

    const verify = (got: Buffer, offset: number, fill: Fill): void => {
      const want = expected.subarray(0, got.length)
      fill(want, offset)
      if (got.equals(want)) return
      let first = -1
      let count = 0
      for (let i = 0; i < got.length; i++) {
        if (got[i] !== want[i]) {
          if (first < 0) first = i
          count++
        }
      }
      addError({
        offset,
        length: got.length,
        phase: 'read',
        kind: 'mismatch',
        message: { key: 'err.mismatch', args: { count, at: offset + first } },
        pass: p.pass
      })
    }

    const blocks = Math.ceil(span / bs)
    let sweeps = 0
    /** Prejde všetky bloky rozsahu; pri náhodnom režime má každý prechod iné poradie. */
    const sweep = async (step: (b: Buffer, offset: number) => void): Promise<void> => {
      const order = config.random ? spacedOrder(blocks, this.seed + sweeps++, s.randomGap) : null
      for (let i = 0; i < blocks; i++) {
        await checkpoint()
        const offset = from + (order ? order.next().value! : i) * bs
        p.position = offset
        step(buf.subarray(0, Math.min(bs, to - offset)), offset)
      }
    }

    const setPhase = (phase: Phase): void => {
      p.phase = phase
      recent = { bytes: 0, ms: 0 }
    }

    const flush = (): void => {
      const start = performance.now()
      try {
        dev.flush()
      } catch (e) {
        if (!dev.alive()) throw new Stop('aborted', { key: 'err.unplugged' })
        throw new Stop('aborted', toMsg(e))
      }
      acc.write.ms += performance.now() - start
    }

    let status: TestResult['status'] = 'passed'
    let abortReason: Msg | undefined
    this.emit({ type: 'start', rangeFrom: from, rangeTo: to })
    try {
      for (let pass = 1; pass <= s.repeats; pass++) {
        p.pass = pass
        if (pass > 1) {
          report()
          readSpeeds.fill(null)
          writeSpeeds.fill(null)
          blockMs.read.fill(null)
          blockMs.write.fill(null)
          for (const a of [acc.read, acc.write]) {
            a.binBytes.fill(0)
            a.binMs.fill(0)
          }
          this.emit({ type: 'pass', pass })
        }
        if (!writing) {
          setPhase('read')
          await sweep((b, off) => {
            io('read', b, off)
            p.done += b.length
          })
          continue
        }
        const fill = createPattern(s.pattern, s.customPattern, this.seed, pass)
        if (s.verifyStrategy === 'block') {
          await sweep((b, off) => {
            p.phase = 'write'
            fill(b, off)
            const written = io('write', b, off)
            p.done += b.length
            p.phase = 'read'
            // Nech prípadné „nič neprečítané“ nevyzerá ako úspech
            b.fill(0)
            if (written && io('read', b, off)) verify(b, off, fill)
            p.done += b.length
          })
          flush()
        } else {
          // Neúspešne zapísané bloky sa už neoverujú, aby sa jedna chyba nerátala dvakrát.
          const bad = new Set<number>()
          setPhase('write')
          await sweep((b, off) => {
            fill(b, off)
            if (!io('write', b, off)) bad.add(off)
            p.done += b.length
          })
          flush()
          setPhase('read')
          await sweep((b, off) => {
            if (!bad.has(off) && io('read', b, off)) verify(b, off, fill)
            p.done += b.length
          })
        }
      }
      if (p.errorCount > 0) status = 'failed'
    } catch (e) {
      if (!(e instanceof Stop)) throw e
      status = e.status
      abortReason = e.reason
    }

    report()
    const result: TestResult = {
      ...p,
      etaMs: null,
      status,
      abortReason,
      config,
      startedAt: startedAt.toISOString(),
      finishedAt: new Date().toISOString(),
      rangeFrom: from,
      rangeTo: to,
      readSpeeds,
      writeSpeeds,
      blockMs,
      cells,
      stats: { read: summarize(acc.read), write: summarize(acc.write) },
      errors
    }
    this.emit({ type: 'done', result })
    return result
  }
}

/** Rozdelenie rýchlostí v logaritmických priehradkách: medián s presnosťou 1 % pri stálej spotrebe pamäte. */
class Speeds {
  min = Infinity
  max = 0
  private n = 0
  private readonly buckets = new Map<number, number>()

  add(v: number): void {
    if (!(v > 0)) return
    this.min = Math.min(this.min, v)
    this.max = Math.max(this.max, v)
    this.n++
    const key = Math.round(Math.log(v) * 100)
    this.buckets.set(key, (this.buckets.get(key) ?? 0) + 1)
  }

  median(): number {
    let left = this.n / 2
    for (const [key, count] of [...this.buckets].sort((a, b) => a[0] - b[0])) {
      left -= count
      if (left <= 0) return Math.min(this.max, Math.max(this.min, Math.exp(key / 100)))
    }
    return 0
  }
}

interface Acc {
  bytes: number
  /** Čas V/V vrátane vyprázdnenia vyrovnávacej pamäte */
  ms: number
  ops: number
  maxMs: number
  speeds: Speeds
  binBytes: number[]
  binMs: number[]
}

const newAcc = (): Acc => ({
  bytes: 0,
  ms: 0,
  ops: 0,
  maxMs: 0,
  speeds: new Speeds(),
  binBytes: new Array(BINS).fill(0),
  binMs: new Array(BINS).fill(0)
})

function summarize(a: Acc): PhaseStats | null {
  if (!a.ops) return null
  const avg = rate(a.bytes, a.ms)
  const whole = a.speeds.max > 0
  return {
    bytes: a.bytes,
    avg,
    median: whole ? a.speeds.median() : avg,
    min: whole ? a.speeds.min : avg,
    max: whole ? a.speeds.max : avg,
    avgMs: a.ms / a.ops,
    maxMs: a.maxMs
  }
}

/** Bajty za sekundu. */
const rate = (bytes: number, ms: number): number => (ms > 0 ? (bytes / ms) * 1000 : 0)
