import { useLayoutEffect, useRef, useState } from 'react'
import { formatBytes, formatNumber } from '../../shared/format'
import { t } from '../../shared/i18n'
import { BINS } from '../../shared/types'

const H = 190
const M = { top: 10, right: 12, bottom: 24, left: 48 }

type Series = (number | null)[]

function niceMax(v: number): { max: number; step: number } {
  if (v <= 0) return { max: 10, step: 5 }
  const raw = v / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!
  return { max: Math.ceil(v / step) * step, step }
}

/** Počet desatinných miest, aby sa značky osi nezliali do rovnakých čísel. */
const decimals = (step: number): number => {
  let d = 0
  while (d < 6 && Math.abs(step * 10 ** d - Math.round(step * 10 ** d)) > 1e-6) d++
  return d
}

/** Hodnota podľa pozície na disku; bloky väčšie než dielik nechávajú medzery, tie čiara premostí. */
export function LineChart(props: {
  label: string
  read: Series
  write: Series
  showWrite: boolean
  from: number
  to: number
  /** Koľko jednotiek údajov je jedna jednotka osi (1e6 pre B/s → MB/s). */
  unit: number
  format: (v: number) => string
}) {
  const { label, read, write, showWrite, from, to, unit, format } = props
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(800)
  const [hover, setHover] = useState<number | null>(null)

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])

  const series = [
    { key: 'read', name: t('word.read'), data: read },
    ...(showWrite ? [{ key: 'write', name: t('word.write'), data: write }] : [])
  ]
  const iw = Math.max(50, width - M.left - M.right)
  const ih = H - M.top - M.bottom
  const top = Math.max(0, ...series.flatMap((s) => s.data.map((v) => (v ?? 0) / unit)))
  const { max, step } = niceMax(top)
  const x = (i: number): number => M.left + (i / (BINS - 1)) * iw
  const y = (v: number): number => M.top + ih - (v / unit / max) * ih
  const at = (i: number): number => from + ((to - from) * i) / BINS

  const path = (d: Series): string => {
    let out = ''
    d.forEach((v, i) => {
      if (v !== null) out += `${out ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`
    })
    return out
  }

  /** Najbližší dielik, ktorý má dáta. */
  const pick = (clientX: number): void => {
    const px = clientX - box.current!.getBoundingClientRect().left - M.left
    const want = Math.round((px / iw) * (BINS - 1))
    let best: number | null = null
    for (let i = 0; i < BINS; i++) {
      if (series.some((s) => s.data[i] !== null) && (best === null || Math.abs(i - want) < Math.abs(best - want))) best = i
    }
    setHover(best)
  }

  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step)
  const has = hover !== null && series.some((s) => s.data[hover] !== null)

  return (
    <div className="chart" ref={box} onPointerMove={(e) => pick(e.clientX)} onPointerLeave={() => setHover(null)}>
      <svg width={width} height={H} role="img" aria-label={label}>
        {ticks.map((v) => (
          <g key={v}>
            <line className={v === 0 ? 'baseline' : 'grid'} x1={M.left} x2={M.left + iw} y1={y(v * unit)} y2={y(v * unit)} />
            <text x={M.left - 8} y={y(v * unit) + 4} textAnchor="end">
              {formatNumber(v, decimals(step))}
            </text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <text
            key={f}
            x={M.left + f * iw}
            y={H - 6}
            textAnchor={f === 0 ? 'start' : f === 1 ? 'end' : 'middle'}
          >
            {formatBytes(from + (to - from) * f)}
          </text>
        ))}
        {series.map((s) => (
          <path key={s.key} className={`line ${s.key}`} d={path(s.data)} />
        ))}
        {has && (
          <>
            <line className="cross" x1={x(hover!)} x2={x(hover!)} y1={M.top} y2={M.top + ih} />
            {series.map(
              (s) =>
                s.data[hover!] !== null && (
                  <circle key={s.key} className={`dot ${s.key}`} cx={x(hover!)} cy={y(s.data[hover!]!)} r={5} />
                )
            )}
          </>
        )}
      </svg>
      {has && (
        <div className="tooltip" style={x(hover!) > width / 2 ? { right: width - x(hover!) + 12 } : { left: x(hover!) + 12 }}>
          <small>{t('chart.position')} {formatBytes(at(hover!))}</small>
          {series.map(
            (s) =>
              s.data[hover!] !== null && (
                <div key={s.key}>
                  <i className={`key ${s.key}`} /> <strong>{format(s.data[hover!]!)}</strong> {s.name}
                </div>
              )
          )}
        </div>
      )}
    </div>
  )
}
