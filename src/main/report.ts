import { version } from '../../package.json'
import {
  diskLabel,
  formatBlock,
  formatBytes,
  formatDate,
  formatDuration,
  formatMs,
  formatNumber,
  formatSpeed
} from '../shared/format'
import { locale, t, tm } from '../shared/i18n'
import { BINS, CELL, modeKey, type PhaseStats, type TestResult } from '../shared/types'

/** Protokol v aktuálnom jazyku aplikácie. */
export function toText(r: TestResult): string {
  const { disk, mode, settings: s } = r.config
  const write = mode === 'write'
  const title = `TatraBit ${version} – ${t('rep.title')}`
  const table = (rows: [string, string][]): string[] => {
    const w = Math.max(...rows.map(([k]) => k.length)) + 3
    return rows.map(([k, v]) => `${`${k}:`.padEnd(w)}${v}`)
  }
  const stats = (name: string, p: PhaseStats | null): string[] =>
    p
      ? [
          '',
          `${t('stats.title')} – ${name}`,
          ...table([
            [t('stats.avg'), formatSpeed(p.avg)],
            [t('stats.median'), formatSpeed(p.median)],
            [t('stats.min'), formatSpeed(p.min)],
            [t('stats.max'), formatSpeed(p.max)],
            [t('stats.avgMs'), formatMs(p.avgMs)],
            [t('stats.maxMs'), formatMs(p.maxMs)],
            [t('stats.bytes'), formatBytes(p.bytes)]
          ])
        ]
      : []

  const rows: [string, string][] = [
    [t('rep.result'), t(`done.${r.status}`) + (r.abortReason ? ` ${tm(r.abortReason)}` : '')],
    [t('step.disk'), `${disk.name} (${[diskLabel(disk.id), disk.bus, formatBytes(disk.size)].filter(Boolean).join(', ')})`],
    [t('rep.serial'), disk.serial || '–'],
    [t('step.mode'), t(modeKey(mode, r.config.random))],
    [t('rep.start'), formatDate(r.startedAt)],
    [t('rep.end'), formatDate(r.finishedAt)],
    [t('rep.duration'), formatDuration(r.elapsedMs)],
    [t('rep.range'), `${r.rangeFrom} – ${r.rangeTo} B`],
    [t('set.block'), formatBlock(s.blockSize)]
  ]
  if (r.config.random) rows.push([t('set.gap'), String(s.randomGap)])
  if (write) {
    rows.push(
      [t('set.pattern'), t(`pattern.${s.pattern}`) + (s.pattern === 'custom' ? ` ${s.customPattern}` : '')],
      [t('set.verify'), t(s.verifyStrategy === 'pass' ? 'set.verifyPass' : 'set.verifyBlock')]
    )
  }
  rows.push(
    [t('rep.passes'), `${r.pass} / ${r.passes}`],
    [t('rep.done'), `${formatNumber((r.done / r.total) * 100, 1)} %`],
    [t('run.errors'), formatNumber(r.errorCount)],
    [t('run.slow'), `${formatNumber(r.slowCount)} (${t('rep.slowNote', { ms: s.slowBlockMs })})`]
  )

  const lines = [
    title,
    '='.repeat(title.length),
    ...table(rows),
    ...stats(t('word.read'), r.stats.read),
    ...stats(t('word.write'), r.stats.write)
  ]
  if (r.errors.length) {
    lines.push('', `${t('rep.errors')}:`)
    for (const e of r.errors) {
      lines.push(`  ${e.offset}; ${e.length}; ${t(`word.${e.phase}`)}; ${e.pass}; ${tm(e.message)}`)
    }
    if (r.errorCount > r.errors.length) lines.push(`  ${t('rep.more', { n: r.errorCount - r.errors.length })}`)
  }
  return '\ufeff' + lines.join('\r\n') + '\r\n'
}

/** Rýchlosti a časy najpomalších blokov posledného opakovania po dielikoch. Bodkočiarka a miestna desatinná značka kvôli Excelu. */
export function toCsv(r: TestResult): string {
  const states = Object.fromEntries(Object.entries(CELL).map(([k, v]) => [v, k]))
  const comma = locale() !== 'en-GB'
  const num = (v: number | null, digits: number): string => {
    const text = v === null ? '' : v.toFixed(digits)
    return comma ? text.replace('.', ',') : text
  }
  const mb = (v: number | null): string => num(v === null ? null : v / 1e6, 2)
  const rows = r.cells.read.map((c, i) => {
    const at = Math.floor(r.rangeFrom + ((r.rangeTo - r.rangeFrom) * i) / BINS)
    return [
      at,
      mb(r.readSpeeds[i]),
      mb(r.writeSpeeds[i]),
      states[c],
      states[r.cells.write[i]],
      num(r.blockMs.read[i], 3),
      num(r.blockMs.write[i], 3)
    ].join(';')
  })
  return '\ufeff' + ['offset_B;read_MB_s;write_MB_s;read_state;write_state;read_block_max_ms;write_block_max_ms', ...rows].join('\r\n') + '\r\n'
}

export const toJson = (r: TestResult): string =>
  JSON.stringify(
    {
      app: `TatraBit ${version}`,
      ...r,
      abortReason: r.abortReason && tm(r.abortReason),
      errors: r.errors.map((e) => ({ ...e, message: tm(e.message) }))
    },
    null,
    2
  )
