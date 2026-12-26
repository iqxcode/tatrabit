import { afterEach, describe, expect, it } from 'vitest'
import { formatSpeed } from '../src/shared/format'
import { detectLanguage, DICTS, LANGUAGES, setLanguage, t, type MsgKey } from '../src/shared/i18n'

afterEach(() => setLanguage('sk'))

describe.each(LANGUAGES)('slovník %s', (lang) => {
  const dict = DICTS[lang]
  it('má rovnaké kľúče a zástupné texty ako slovenčina', () => {
    expect(Object.keys(dict).sort()).toEqual(Object.keys(DICTS.sk).sort())
    const holes = (s: string): string[] => (s.match(/\{\w+\}/g) ?? []).sort()
    for (const k of Object.keys(dict) as MsgKey[]) {
      expect(dict[k], k).not.toBe('')
      expect(holes(dict[k]), k).toEqual(holes(DICTS.sk[k]))
    }
  })
})

it('jazyk mení text aj formát čísel', () => {
  setLanguage('en')
  expect(t('run.pass', { n: 1, total: 3 })).toBe('pass 1 of 3')
  expect(formatSpeed(12.34e6)).toBe('12.3 MB/s')
  setLanguage('de')
  expect(formatSpeed(12.34e6)).toBe('12,3 MB/s')
})

it('neznámy jazyk systému padne na angličtinu', () => {
  expect(['sk-SK', 'cs', 'de-AT', 'fr-FR'].map(detectLanguage)).toEqual(['sk', 'cs', 'de', 'en'])
})
