import { app } from 'electron'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { detectLanguage, setLanguage } from '../shared/i18n'
import { sanitizeSettings, type Settings } from '../shared/types'

const file = (): string => join(app.getPath('userData'), 'settings.json')
let current: Settings | null = null

/**
 * Či aplikáciu tento používateľ spúšťa prvýkrát; ďalšie volania aj spustenia už vrátia false.
 * Zapíše prázdne nastavenia, aby sa jazyk ďalej riadil systémom, kým si používateľ niečo neuloží.
 */
export function takeFirstRun(): boolean {
  if (existsSync(file())) return false
  try {
    writeFileSync(file(), '{}')
  } catch {
    // bez zápisu sa okno O aplikácii nabudúce iba ukáže znova
  }
  return true
}

export function getSettings(): Settings {
  if (!current) {
    let raw: unknown = null
    try {
      raw = JSON.parse(readFileSync(file(), 'utf8'))
    } catch {
      // prvé spustenie alebo poškodený súbor → predvolené hodnoty
    }
    current = sanitizeSettings({ language: detectLanguage(app.getLocale()), ...(raw as object | null) })
    setLanguage(current.language)
  }
  return current
}

export function saveSettings(raw: unknown): Settings {
  current = sanitizeSettings(raw)
  setLanguage(current.language)
  writeFileSync(file() + '.tmp', JSON.stringify(current, null, 2))
  renameSync(file() + '.tmp', file())
  return current
}
