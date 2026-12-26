/** Typy a predvolené hodnoty spoločné pre main, engine aj renderer. */
import { LANGUAGES, type Language, type Msg, type MsgKey } from './i18n'

export type TestMode = 'read' | 'write'
export const PATTERNS = ['random', 'address', 'zeros', 'ones', '55', 'AA', 'cycle', 'custom'] as const
export type PatternId = (typeof PATTERNS)[number]
/** pass = zapíše celý disk a potom celý overí; block = každý blok zapíše a hneď overí. */
export type VerifyStrategy = 'pass' | 'block'
export type Theme = 'system' | 'light' | 'dark'

export interface Settings {
  showFixedDisks: boolean
  showSystemDisks: boolean
  blockSize: number
  pattern: PatternId
  customPattern: string
  verifyStrategy: VerifyStrategy
  repeats: number
  retries: number
  slowBlockMs: number
  /** 0 = nikdy nezastaviť */
  stopAfterErrors: number
  rangeStart: number
  rangeEnd: number
  /** Najmenší rozostup po sebe idúcich blokov v náhodných režimoch, v % testovaného rozsahu; 0 = bez obmedzenia */
  randomGap: number
  writeThrough: boolean
  forceDismount: boolean
  preventSleep: boolean
  notifyOnFinish: boolean
  autoSaveReport: boolean
  /** Graf času bloku v okne; v protokole a tabuľke je vždy. */
  showTimeChart: boolean
  theme: Theme
  language: Language
}

export const BLOCK_SIZES = [64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384].map((k) => k * 1024)

/** Pri väčšom rozostupe by poradie už nebolo náhodné: blok zo stredu by nemal kam pokračovať. */
export const MAX_RANDOM_GAP = 25

export const DEFAULT_SETTINGS: Settings = {
  showFixedDisks: false,
  showSystemDisks: false,
  blockSize: 1024 * 1024,
  pattern: 'random',
  customPattern: 'DE AD BE EF',
  verifyStrategy: 'pass',
  repeats: 1,
  retries: 2,
  slowBlockMs: 500,
  stopAfterErrors: 0,
  rangeStart: 0,
  rangeEnd: 100,
  randomGap: 10,
  writeThrough: true,
  forceDismount: false,
  preventSleep: true,
  notifyOnFinish: true,
  autoSaveReport: true,
  showTimeChart: true,
  theme: 'system',
  language: 'sk'
}

export const SIM_ID = 'simulated'

export interface DiskInfo {
  /** Cesta zariadenia: \\.\PhysicalDriveN, /dev/sdX, /dev/diskN alebo SIM_ID */
  id: string
  name: string
  serial: string
  uniqueId: string
  bus: string
  size: number
  removable: boolean
  system: boolean
  readOnly: boolean
  offline: boolean
  /** mount = písmeno jednotky alebo prípojný bod; prázdny, ak zväzok nie je pripojený */
  volumes: { mount: string; label: string; fs: string }[]
}

export interface TestConfig {
  disk: DiskInfo
  mode: TestMode
  /** Bloky v náhodnom poradí; každý sa aj tak spracuje práve raz za opakovanie. */
  random: boolean
  settings: Settings
}

/** Kľúč názvu režimu; režimy sú štyri: čítanie alebo zápis, postupne alebo náhodne. */
export const modeKey = (mode: TestMode, random: boolean) => `mode.${mode}${random ? 'Random' : ''}` as const

/** Počet dielikov grafu a mapy povrchu naprieč testovaným rozsahom; jeden dielik = 0,1 %. */
export const BINS = 1000

export type Phase = 'write' | 'read'
export const CELL = { none: 0, ok: 1, slow: 2, error: 3 } as const

export interface BlockError {
  offset: number
  length: number
  phase: Phase
  kind: 'io' | 'mismatch'
  message: Msg
  pass: number
}

export interface Progress {
  phase: Phase
  pass: number
  passes: number
  /** Bajty spracované cez všetky fázy a opakovania */
  done: number
  total: number
  position: number
  speed: number
  avgRead: number
  avgWrite: number
  elapsedMs: number
  etaMs: number | null
  errorCount: number
  slowCount: number
  paused: boolean
}

/** Štatistika úspešných operácií cez všetky opakovania; rýchlosti v B/s. */
export interface PhaseStats {
  bytes: number
  avg: number
  /** Medián, minimum a maximum rýchlosti jednotlivých celých blokov. */
  median: number
  min: number
  max: number
  avgMs: number
  maxMs: number
}

export interface TestResult extends Progress {
  status: 'passed' | 'failed' | 'cancelled' | 'aborted'
  abortReason?: Msg
  config: TestConfig
  startedAt: string
  finishedAt: string
  rangeFrom: number
  rangeTo: number
  readSpeeds: (number | null)[]
  writeSpeeds: (number | null)[]
  /** Čas najpomalšieho bloku v každom dieliku (ms), z posledného opakovania ako rýchlosti. */
  blockMs: Record<Phase, (number | null)[]>
  /** Stav dielikov mapy zvlášť pre zápis a čítanie, hodnoty CELL. */
  cells: Record<Phase, number[]>
  stats: { read: PhaseStats | null; write: PhaseStats | null }
  /** Najviac MAX_ERRORS záznamov; errorCount je vždy presný. */
  errors: BlockError[]
}

export const MAX_ERRORS = 10000

export type EngineEvent =
  | { type: 'start'; rangeFrom: number; rangeTo: number }
  /** Nové opakovanie: grafy začínajú odznova, mapa povrchu ostáva. */
  | { type: 'pass'; pass: number }
  | {
      type: 'progress'
      progress: Progress
      bins: { i: number; phase: Phase; speed: number; blockMs: number }[]
      cells: { i: number; phase: Phase; state: number }[]
      errors: BlockError[]
    }
  | { type: 'done'; result: TestResult }

export type EngineCommand = { type: 'pause' } | { type: 'resume' } | { type: 'cancel' }

export interface AppInfo {
  platform: string
  version: string
  author: string
  homepage: string
  /** false = skutočné disky sa nedajú testovať, kým sa aplikácia nespustí ako správca (iba Windows) */
  elevated: boolean
  simulate: boolean
  /** Či má zmysel ponúknuť reštart s právami správcu (nie pod dev serverom). */
  canRelaunch: boolean
  /** Prvé spustenie: samo sa otvorí okno O aplikácii s upozornením na riziko. */
  firstRun: boolean
}

export interface Api {
  info(): Promise<AppInfo>
  listDisks(): Promise<DiskInfo[]>
  getSettings(): Promise<Settings>
  setSettings(s: Settings): Promise<Settings>
  start(disk: DiskInfo, mode: TestMode, random: boolean): Promise<void>
  command(c: EngineCommand): Promise<void>
  saveReport(): Promise<string | null>
  openReports(): Promise<void>
  /** Otvorí stránku projektu v prehliadači; adresu určuje main, nie renderer. */
  openHomepage(): Promise<void>
  relaunchElevated(): Promise<void>
  onEvent(cb: (e: EngineEvent) => void): () => void
  onFatal(cb: (message: Msg) => void): () => void
  /** Chyba, ktorá nemení stav testu (napr. neuložený protokol). */
  onWarning(cb: (message: Msg) => void): () => void
  /** Iba pre skryté okno, ktoré kreslí snímku do protokolu. */
  reportData(): Promise<TestResult | null>
}

/** Prečo disk nemožno testovať; null = možno. Používa UI aj main (autoritatívna kontrola). */
export function diskBlockReason(d: DiskInfo, mode: TestMode, s: Settings): MsgKey | null {
  if (d.system && !s.showSystemDisks) return 'deny.system'
  if (!d.system && !d.removable && !s.showFixedDisks) return 'deny.fixed'
  if (mode === 'write' && d.system) return 'deny.systemWrite'
  if (mode === 'write' && d.readOnly) return 'deny.readOnly'
  return null
}

const clampInt = (v: unknown, min: number, max: number, def: number): number => {
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def
}

export function parseHexPattern(text: string): Uint8Array | null {
  const hex = text.replace(/0x|[\s,;:-]/gi, '')
  if (!hex || hex.length % 2 || hex.length > 1024 || !/^[0-9a-f]+$/i.test(hex)) return null
  return Uint8Array.from(hex.match(/../g)!, (h) => parseInt(h, 16))
}

/** Doplní chýbajúce a opraví neplatné hodnoty (súbor aj vstup z rendereru sú nedôveryhodné). */
export function sanitizeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = DEFAULT_SETTINGS
  const bool = (k: keyof Settings): boolean => (typeof r[k] === 'boolean' ? (r[k] as boolean) : (d[k] as boolean))
  const pick = <T,>(k: keyof Settings, allowed: readonly T[]): T =>
    allowed.includes(r[k] as T) ? (r[k] as T) : (d[k] as T)
  const rangeStart = clampInt(r.rangeStart, 0, 99, d.rangeStart)
  return {
    showFixedDisks: bool('showFixedDisks'),
    showSystemDisks: bool('showSystemDisks'),
    blockSize: pick('blockSize', BLOCK_SIZES),
    pattern: pick('pattern', PATTERNS),
    customPattern:
      typeof r.customPattern === 'string' && parseHexPattern(r.customPattern) ? r.customPattern : d.customPattern,
    verifyStrategy: pick('verifyStrategy', ['pass', 'block'] as const),
    repeats: clampInt(r.repeats, 1, 100, d.repeats),
    retries: clampInt(r.retries, 0, 10, d.retries),
    slowBlockMs: clampInt(r.slowBlockMs, 10, 60000, d.slowBlockMs),
    stopAfterErrors: clampInt(r.stopAfterErrors, 0, 1000000, d.stopAfterErrors),
    rangeStart,
    rangeEnd: clampInt(r.rangeEnd, rangeStart + 1, 100, 100),
    randomGap: clampInt(r.randomGap, 0, MAX_RANDOM_GAP, d.randomGap),
    writeThrough: bool('writeThrough'),
    forceDismount: bool('forceDismount'),
    preventSleep: bool('preventSleep'),
    notifyOnFinish: bool('notifyOnFinish'),
    autoSaveReport: bool('autoSaveReport'),
    showTimeChart: bool('showTimeChart'),
    theme: pick('theme', ['system', 'light', 'dark'] as const),
    language: pick('language', LANGUAGES)
  }
}
