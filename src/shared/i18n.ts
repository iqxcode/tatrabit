import { cs } from './locales/cs'
import { de } from './locales/de'
import { en } from './locales/en'
import { sk } from './locales/sk'

export type MsgKey = keyof typeof sk
export type Dict = Record<MsgKey, string>
/** Nepreložená správa: engine posiela kľúč, text vznikne až pri zobrazení v aktuálnom jazyku. */
export interface Msg {
  key: MsgKey
  args?: Record<string, string | number>
}

export const LANGUAGES = ['sk', 'cs', 'en', 'de'] as const
export type Language = (typeof LANGUAGES)[number]
export const LANGUAGE_NAMES: Record<Language, string> = { sk: 'Slovenčina', cs: 'Čeština', en: 'English', de: 'Deutsch' }

export const DICTS: Record<Language, Dict> = { sk, cs, en, de }
const LOCALES: Record<Language, string> = { sk: 'sk-SK', cs: 'cs-CZ', en: 'en-GB', de: 'de-DE' }

let current: Language = 'sk'

/** Jazyk je spoločný pre celý proces; main aj renderer si ho nastavujú zvlášť. */
export const setLanguage = (l: Language): void => void (current = l)
export const locale = (): string => LOCALES[current]

export function t(key: MsgKey, args: Msg['args'] = {}): string {
  return DICTS[current][key].replace(/\{(\w+)\}/g, (_, name: string) => String(args[name] ?? ''))
}

export const tm = (m: Msg): string => t(m.key, m.args)

export function detectLanguage(systemLocale: string): Language {
  const code = systemLocale.slice(0, 2).toLowerCase()
  return LANGUAGES.find((l) => l === code) ?? 'en'
}

/** Chyba s preložiteľnou správou. */
export class MsgError extends Error {
  readonly msg: Msg
  constructor(key: MsgKey, args?: Msg['args']) {
    super(key)
    this.msg = { key, args }
  }
}

export const toMsg = (e: unknown): Msg =>
  e instanceof MsgError ? e.msg : { key: 'err.raw', args: { text: e instanceof Error ? e.message : String(e) } }
