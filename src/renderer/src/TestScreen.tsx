import { useState } from 'react'
import { diskLabel, formatBlock, formatBytes, formatDuration, formatMs, formatNumber, formatSpeed } from '../../shared/format'
import { t, tm, type MsgKey } from '../../shared/i18n'
import { BINS, modeKey, SIM_ID, type DiskInfo, type Settings, type TestMode, type TestResult } from '../../shared/types'
import { LineChart } from './LineChart'
import { Icon } from './ui'
import type { TestView } from './useTest'

const OUTCOME: Record<TestResult['status'], { cls: string; icon: 'ok' | 'warn' }> = {
  passed: { cls: 'good', icon: 'ok' },
  failed: { cls: 'critical', icon: 'warn' },
  cancelled: { cls: 'warning', icon: 'warn' },
  aborted: { cls: 'critical', icon: 'warn' }
}

const CELLS = ['none', 'ok', 'slow', 'error'] as const

const Stat = (p: { label: string; value: string; lineKey?: string }) => (
  <div className="stat">
    <span>
      {p.lineKey && <i className={`key ${p.lineKey}`} />} {p.label}
    </span>
    <strong>{p.value}</strong>
  </div>
)

function Statistics({ stats }: { stats: TestResult['stats'] }) {
  const heads: MsgKey[] = [
    'stats.avg',
    'stats.median',
    'stats.min',
    'stats.max',
    'stats.avgMs',
    'stats.maxMs',
    'stats.bytes'
  ]
  return (
    <section className="panel">
      <header>
        <h3>{t('stats.title')}</h3>
      </header>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th />
              {heads.map((h) => (
                <th key={h}>{t(h)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(['read', 'write'] as const).map((phase) => {
              const s = stats[phase]
              return (
                s && (
                  <tr key={phase}>
                    <th scope="row">
                      <i className={`key ${phase}`} /> {t(`word.${phase}`)}
                    </th>
                    <td>{formatSpeed(s.avg)}</td>
                    <td>{formatSpeed(s.median)}</td>
                    <td>{formatSpeed(s.min)}</td>
                    <td>{formatSpeed(s.max)}</td>
                    <td>{formatMs(s.avgMs)}</td>
                    <td>{formatMs(s.maxMs)}</td>
                    <td>{formatBytes(s.bytes)}</td>
                  </tr>
                )
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function TestScreen(props: {
  view: TestView
  result: TestResult | null
  disk: DiskInfo
  mode: TestMode
  random: boolean
  settings: Settings
  showTimeChart: boolean
  /** Statická podoba pre snímku do protokolu: bez tlačidiel, všetko rozbalené. */
  report?: boolean
  onClose?: () => void
  onError?: (e: unknown) => void
}) {
  const { view, result, disk, mode, random, settings, showTimeChart, report } = props
  const [cancelling, setCancelling] = useState(false)
  const [saving, setSaving] = useState(false)
  const [table, setTable] = useState(false)
  const p = view.progress
  const write = mode === 'write'
  const fraction = p ? p.done / p.total : 0
  const speed = (v: number | null | undefined): string => (v ? formatSpeed(v) : '–')
  const at = (i: number): number => view.rangeFrom + ((view.rangeTo - view.rangeFrom) * i) / BINS

  const perBlock = write && settings.verifyStrategy === 'block'
  const phase: MsgKey = !p
    ? 'run.opening'
    : p.paused
      ? 'run.paused'
      : perBlock
        ? 'run.both'
        : p.phase === 'write'
          ? 'run.writing'
          : write
            ? 'run.verifying'
            : 'run.reading'
  const outcome = result && OUTCOME[result.status]
  const ms = (v: number | null): string => (v === null ? '–' : formatMs(v))
  const legend = write && (
    <span className="legend">
      <span>
        <i className="key read" /> {t('word.read')}
      </span>
      <span>
        <i className="key write" /> {t('word.write')}
      </span>
    </span>
  )

  return (
    <main className="test">
      {outcome ? (
        <div className={`banner ${outcome.cls}`} role="status">
          <Icon name={outcome.icon} size={22} />
          <span>
            <strong>{t(`done.${result.status}`)}</strong> {result.abortReason && tm(result.abortReason)}
          </span>
        </div>
      ) : (
        <div className="phase">
          <strong>{t(phase)}</strong>
          {p && p.passes > 1 && <span>{t('run.pass', { n: p.pass, total: p.passes })}</span>}
          {p && <span>{formatSpeed(p.speed)}</span>}
          <span className="right">
            {p?.etaMs != null && !p.paused ? t('run.left', { time: formatDuration(p.etaMs) }) : ''}
          </span>
        </div>
      )}

      <div className="progress">
        <progress value={fraction} max={1} aria-label={t('run.progress')} />
        <b>{Math.floor(fraction * 100)} %</b>
      </div>
      <p className="hint">
        {[
          disk.id === SIM_ID ? t('sim.disk') : disk.name,
          report && diskLabel(disk.id),
          report && disk.serial,
          formatBytes(disk.size),
          t(modeKey(mode, random)),
          t('home.block', { size: formatBlock(settings.blockSize) }),
          report && write && t(`pattern.${settings.pattern}`),
          t('run.time', { time: formatDuration(p?.elapsedMs ?? 0) })
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>

      <div className="stats">
        <Stat label={t('run.avgRead')} value={speed(p?.avgRead)} lineKey="read" />
        {write && <Stat label={t('run.avgWrite')} value={speed(p?.avgWrite)} lineKey="write" />}
        <Stat label={t('run.errors')} value={formatNumber(p?.errorCount ?? 0)} />
        <Stat label={t('run.slow')} value={formatNumber(p?.slowCount ?? 0)} />
      </div>

      {result && (result.stats.read || result.stats.write) && <Statistics stats={result.stats} />}

      <section className="panel">
        <header>
          <h3>{t('chart.title')}</h3>
          {legend}
          {!report && (
            <button className="ghost" onClick={() => setTable(!table)}>
              {t(table ? 'chart.chart' : 'chart.table')}
            </button>
          )}
        </header>
        {table ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('chart.position')}</th>
                  <th>{t('word.read')}</th>
                  {write && <th>{t('word.write')}</th>}
                  <th>{write ? `${t('chart.time')} (${t('word.read')})` : t('chart.time')}</th>
                  {write && <th>{`${t('chart.time')} (${t('word.write')})`}</th>}
                  <th>{write ? `${t('word.state')} (${t('word.read')})` : t('word.state')}</th>
                  {write && <th>{`${t('word.state')} (${t('word.write')})`}</th>}
                </tr>
              </thead>
              <tbody>
                {view.cells.read.map((c, i) => (
                  <tr key={i}>
                    <td>{formatBytes(at(i))}</td>
                    <td>{speed(view.read[i])}</td>
                    {write && <td>{speed(view.write[i])}</td>}
                    <td>{ms(view.blockMs.read[i])}</td>
                    {write && <td>{ms(view.blockMs.write[i])}</td>}
                    <td>{t(`map.${CELLS[c]}`)}</td>
                    {write && <td>{t(`map.${CELLS[view.cells.write[i]]}`)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <LineChart
            label={t('chart.title')}
            read={view.read}
            write={view.write}
            showWrite={write}
            from={view.rangeFrom}
            to={view.rangeTo}
            unit={1e6}
            format={formatSpeed}
          />
        )}
      </section>

      {showTimeChart && !table && (
        <section className="panel">
          <header>
            <h3>{t('chart.timeTitle')}</h3>
            {legend}
          </header>
          <LineChart
            label={t('chart.timeTitle')}
            read={view.blockMs.read}
            write={view.blockMs.write}
            showWrite={write}
            from={view.rangeFrom}
            to={view.rangeTo}
            unit={1}
            format={formatMs}
          />
        </section>
      )}

      <section className="panel">
        <header>
          <h3>{t('map.title')}</h3>
          <span className="legend">
            {write && <span>{t('map.split')}</span>}
            {CELLS.map((c) => (
              <span key={c}>
                <i className={`cell ${c}`} /> {t(`map.${c}`)}
              </span>
            ))}
          </span>
        </header>
        <div className={write ? 'map split' : 'map'} role="img" aria-label={`${t('map.title')}, ${t('run.errors')}: ${p?.errorCount ?? 0}`}>
          {view.cells.read.map((c, i) => {
            const r = CELLS[c]
            if (!write) return <i key={i} className={`cell ${r}`} title={`${formatBytes(at(i))}: ${t(`map.${r}`)}`} />
            const w = CELLS[view.cells.write[i]]
            const title = `${formatBytes(at(i))}\n${t('word.write')}: ${t(`map.${w}`)}\n${t('word.read')}: ${t(`map.${r}`)}`
            return (
              <span key={i} title={title}>
                <i className={`cell ${w}`} />
                <i className={`cell ${r}`} />
              </span>
            )
          })}
        </div>
      </section>

      {view.errors.length > 0 && (
        <details className="panel" open={report}>
          <summary>{t('errors.last', { n: view.errors.length })}</summary>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('word.offset')}</th>
                  <th>{t('word.phase')}</th>
                  <th>{t('word.description')}</th>
                </tr>
              </thead>
              <tbody>
                {view.errors.toReversed().map((e, i) => (
                  <tr key={i}>
                    <td>{formatNumber(e.offset)}</td>
                    <td>{t(`word.${e.phase}`)}</td>
                    <td>{tm(e.message)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      {!report && (
        <div className="actions">
          {result ? (
            <>
              <button onClick={() => void window.api.openReports()}>{t('done.folder')}</button>
              <button
                disabled={saving}
                onClick={() => {
                  setSaving(true)
                  window.api
                    .saveReport()
                    .catch((e) => props.onError?.(e))
                    .finally(() => setSaving(false))
                }}
              >
                {t(saving ? 'done.saving' : 'done.save')}
              </button>
              <button className="primary" onClick={props.onClose}>
                {t('done.new')}
              </button>
            </>
          ) : (
            <>
              <button
                disabled={!p || cancelling}
                onClick={() => void window.api.command({ type: p?.paused ? 'resume' : 'pause' })}
              >
                {t(p?.paused ? 'run.resume' : 'run.pause')}
              </button>
              <button
                disabled={!p || cancelling}
                onClick={() => {
                  setCancelling(true)
                  void window.api.command({ type: 'cancel' })
                }}
              >
                {t(cancelling ? 'run.cancelling' : 'run.cancel')}
              </button>
            </>
          )}
        </div>
      )}
    </main>
  )
}
