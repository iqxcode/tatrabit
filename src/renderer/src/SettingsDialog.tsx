import { useState, type ReactNode } from 'react'
import { formatBlock } from '../../shared/format'
import { t } from '../../shared/i18n'
import {
  BLOCK_SIZES,
  DEFAULT_SETTINGS,
  MAX_RANDOM_GAP,
  parseHexPattern,
  PATTERNS,
  type PatternId,
  type Settings,
  type Theme,
  type VerifyStrategy
} from '../../shared/types'
import { errorText, Modal } from './ui'

type NumKey = { [K in keyof Settings]: Settings[K] extends number ? K : never }[keyof Settings]
type BoolKey = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings]

export function SettingsDialog(props: {
  settings: Settings
  platform: string
  onSave: (s: Settings) => Promise<void>
  onClose: () => void
}) {
  const [s, setS] = useState(props.settings)
  const [error, setError] = useState<string | null>(null)
  const set = (p: Partial<Settings>): void => setS((o) => ({ ...o, ...p }))

  const badHex = s.pattern === 'custom' && !parseHexPattern(s.customPattern)
  const badRange = !(s.rangeStart >= 0 && s.rangeEnd <= 100 && s.rangeStart < s.rangeEnd)

  const row = (label: string, control: ReactNode, hint?: string): ReactNode => (
    <label className="field">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      {control}
    </label>
  )
  const check = (key: BoolKey, label: string, hint?: string): ReactNode =>
    row(label, <input type="checkbox" checked={s[key]} onChange={(e) => set({ [key]: e.target.checked })} />, hint)
  const num = (key: NumKey, label: string, min: number, max: number, hint?: string): ReactNode =>
    row(
      label,
      <input
        type="number"
        min={min}
        max={max}
        value={Number.isNaN(s[key]) ? '' : s[key]}
        onChange={(e) => set({ [key]: e.target.valueAsNumber })}
      />,
      hint
    )

  return (
    <Modal
      title={t('set.title')}
      onClose={props.onClose}
      footer={
        <>
          <button className="left" onClick={() => setS({ ...DEFAULT_SETTINGS, language: s.language })}>
            {t('set.defaults')}
          </button>
          {error && <span className="hint">{error}</span>}
          <button onClick={props.onClose}>{t('common.cancel')}</button>
          <button
            className="primary"
            disabled={badHex || badRange}
            onClick={() => props.onSave(s).catch((e) => setError(errorText(e)))}
          >
            {t('common.save')}
          </button>
        </>
      }
    >
      <h3>{t('set.disks')}</h3>
      {check('showFixedDisks', t('set.fixed'))}
      {check('showSystemDisks', t('set.system'), t('set.systemHint'))}

      <h3>{t('set.test')}</h3>
      {row(
        t('set.block'),
        <select value={s.blockSize} onChange={(e) => set({ blockSize: Number(e.target.value) })}>
          {BLOCK_SIZES.map((b) => (
            <option key={b} value={b}>
              {formatBlock(b)}
            </option>
          ))}
        </select>,
        t('set.blockHint')
      )}
      {num('repeats', t('set.repeats'), 1, 100)}
      {num('rangeStart', t('set.from'), 0, 99)}
      {num('rangeEnd', t('set.to'), 1, 100, badRange ? t('set.badRange') : undefined)}
      {num('randomGap', t('set.gap'), 0, MAX_RANDOM_GAP, t('set.gapHint', { max: MAX_RANDOM_GAP }))}
      {num('retries', t('set.retries'), 0, 10)}
      {num('slowBlockMs', t('set.slow'), 10, 60000)}
      {num('stopAfterErrors', t('set.stopAfter'), 0, 1000000, t('set.stopAfterHint'))}

      <h3>{t('set.write')}</h3>
      {row(
        t('set.pattern'),
        <select value={s.pattern} onChange={(e) => set({ pattern: e.target.value as PatternId })}>
          {PATTERNS.map((id) => (
            <option key={id} value={id}>
              {t(`pattern.${id}`)}
            </option>
          ))}
        </select>,
        t('set.patternHint')
      )}
      {s.pattern === 'custom' &&
        row(
          t('set.hex'),
          <input value={s.customPattern} onChange={(e) => set({ customPattern: e.target.value })} />,
          badHex ? t('set.badHex') : undefined
        )}
      {row(
        t('set.verify'),
        <select value={s.verifyStrategy} onChange={(e) => set({ verifyStrategy: e.target.value as VerifyStrategy })}>
          <option value="pass">{t('set.verifyPass')}</option>
          <option value="block">{t('set.verifyBlock')}</option>
        </select>,
        t('set.verifyHint')
      )}
      {check('writeThrough', t('set.through'), t('set.throughHint'))}
      {/* Linux používaný disk na zápis neotvorí (O_EXCL), vynútenie by nemalo účinok. */}
      {props.platform !== 'linux' && check('forceDismount', t('set.force'), t('set.forceHint'))}

      <h3>{t('set.app')}</h3>
      {check('showTimeChart', t('set.timeChart'), t('set.timeChartHint'))}
      {check('preventSleep', t('set.sleep'))}
      {check('notifyOnFinish', t('set.notify'))}
      {check('autoSaveReport', t('set.autoSave'), t('set.autoSaveHint'))}
      {row(
        t('set.theme'),
        <select value={s.theme} onChange={(e) => set({ theme: e.target.value as Theme })}>
          <option value="system">{t('set.themeSystem')}</option>
          <option value="light">{t('set.themeLight')}</option>
          <option value="dark">{t('set.themeDark')}</option>
        </select>
      )}
    </Modal>
  )
}
