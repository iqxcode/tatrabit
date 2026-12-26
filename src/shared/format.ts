import { locale, t } from './i18n'
import { SIM_ID } from './types'

export const formatNumber = (v: number, digits = 0): string =>
  v.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })

/** Desiatkové jednotky – rovnako ako výrobcovia diskov. */
export function formatBytes(b: number): string {
  const units = ['B', 'kB', 'MB', 'GB', 'TB', 'PB']
  let i = 0
  while (b >= 1000 && i < units.length - 1) {
    b /= 1000
    i++
  }
  return `${formatNumber(b, i === 0 || b >= 100 ? 0 : 1)} ${units[i]}`
}

/** Veľkosť bloku je mocnina dvoch, preto KiB/MiB. */
export const formatBlock = (b: number): string => (b >= 1048576 ? `${b / 1048576} MiB` : `${b / 1024} KiB`)

/** Vstup v bajtoch za sekundu. */
export const formatSpeed = (bps: number): string => `${formatNumber(bps / 1e6, bps >= 1e8 ? 0 : 1)} MB/s`

export const formatMs = (ms: number): string => `${formatNumber(ms, ms >= 100 ? 0 : ms >= 1 ? 1 : 3)} ms`

/** Označenie disku pre používateľa: „Disk 1“ na Windows, inak cesta zariadenia. */
export function diskLabel(id: string): string {
  if (id === SIM_ID) return ''
  const n = /PhysicalDrive(\d+)$/.exec(id)
  return n ? t('pick.number', { n: n[1] }) : id
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`
}

export const formatDate = (iso: string): string => new Date(iso).toLocaleString(locale())
