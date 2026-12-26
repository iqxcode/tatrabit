import { tm } from '../../shared/i18n'
import { useEffect, useRef, useState } from 'react'
import { BINS, CELL, type BlockError, type Phase, type Progress, type TestResult } from '../../shared/types'

export interface TestView {
  progress: Progress | null
  rangeFrom: number
  rangeTo: number
  read: (number | null)[]
  write: (number | null)[]
  blockMs: Record<Phase, (number | null)[]>
  cells: Record<Phase, number[]>
  /** Posledné chyby na zobrazenie; úplný zoznam je v protokole. */
  errors: BlockError[]
}

const SHOWN_ERRORS = 200

const empty = (): TestView => ({
  progress: null,
  rangeFrom: 0,
  rangeTo: 0,
  read: new Array(BINS).fill(null),
  write: new Array(BINS).fill(null),
  blockMs: { read: new Array(BINS).fill(null), write: new Array(BINS).fill(null) },
  cells: { read: new Array(BINS).fill(CELL.none), write: new Array(BINS).fill(CELL.none) },
  errors: []
})

export const viewFromResult = (r: TestResult, errors: number): TestView => ({
  progress: r,
  rangeFrom: r.rangeFrom,
  rangeTo: r.rangeTo,
  read: r.readSpeeds,
  write: r.writeSpeeds,
  blockMs: r.blockMs,
  cells: r.cells,
  errors: r.errors.slice(-errors)
})

export function useTest(onError: (m: string) => void) {
  const data = useRef(empty())
  const [, tick] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'running' | 'finished'>('idle')
  const [result, setResult] = useState<TestResult | null>(null)

  useEffect(() => {
    const offEvent = window.api.onEvent((e) => {
      const v = data.current
      if (e.type === 'start') {
        data.current = { ...empty(), rangeFrom: e.rangeFrom, rangeTo: e.rangeTo }
        setResult(null)
        setPhase('running')
      } else if (e.type === 'pass') {
        v.read = new Array(BINS).fill(null)
        v.write = new Array(BINS).fill(null)
        v.blockMs = empty().blockMs
      } else if (e.type === 'progress') {
        v.progress = e.progress
        v.read = [...v.read]
        v.write = [...v.write]
        v.blockMs = { read: [...v.blockMs.read], write: [...v.blockMs.write] }
        for (const b of e.bins) {
          v[b.phase][b.i] = b.speed
          v.blockMs[b.phase][b.i] = b.blockMs
        }
        if (e.cells.length) {
          v.cells = { read: [...v.cells.read], write: [...v.cells.write] }
          for (const c of e.cells) v.cells[c.phase][c.i] = c.state
        }
        if (e.errors.length) v.errors = [...v.errors, ...e.errors].slice(-SHOWN_ERRORS)
      } else {
        setResult(e.result)
        setPhase('finished')
      }
      tick((n) => n + 1)
    })
    const offFatal = window.api.onFatal((m) => {
      onError(tm(m))
      setPhase('idle')
    })
    const offWarning = window.api.onWarning((m) => onError(tm(m)))
    return () => {
      offWarning()
      offEvent()
      offFatal()
    }
  }, [])

  return {
    view: data.current,
    result,
    active: phase === 'running',
    visible: phase !== 'idle',
    /** Okamžite prepne na obrazovku testu; dáta prídu udalosťou `start`. */
    begin: () => setPhase((p) => (p === 'idle' ? 'running' : p)),
    close: () => {
      data.current = empty()
      setResult(null)
      setPhase('idle')
    }
  }
}

export type TestState = ReturnType<typeof useTest>
