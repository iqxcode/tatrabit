import { useEffect, useState } from 'react'
import { formatBlock, formatBytes } from '../../shared/format'
import { LANGUAGE_NAMES, LANGUAGES, setLanguage, t, type Language } from '../../shared/i18n'
import { diskBlockReason, modeKey, SIM_ID, type AppInfo, type DiskInfo, type Settings, type TestMode } from '../../shared/types'
import { AboutDialog } from './AboutDialog'
import { ConfirmWrite } from './ConfirmWrite'
import { DiskPicker } from './DiskPicker'
import { SettingsDialog } from './SettingsDialog'
import { TestScreen } from './TestScreen'
import { errorText, Icon } from './ui'
import { useTest } from './useTest'

export function App() {
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [settings, setSettings] = useState<Settings | null>(null)
  const [disk, setDisk] = useState<DiskInfo | null>(null)
  const [mode, setMode] = useState<TestMode>('read')
  const [random, setRandom] = useState(false)
  const [dialog, setDialog] = useState<'disks' | 'settings' | 'confirm' | 'about' | null>(null)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const test = useTest(setError)

  useEffect(() => {
    void window.api.info().then((i) => {
      setInfo(i)
      if (i.firstRun) setDialog('about')
    })
    void window.api.getSettings().then(setSettings)
  }, [])

  const language = settings?.language
  useEffect(() => {
    if (language) document.documentElement.lang = language
  }, [language])

  if (!settings || !info) return null
  // Nastaviť ešte pred vykreslením potomkov, aby celý strom použil nový jazyk naraz.
  setLanguage(settings.language)

  const fail = (e: unknown): void => setError(errorText(e))
  const reason = disk && diskBlockReason(disk, mode, settings)
  const needsAdmin = !info.elevated && disk?.id !== SIM_ID

  const start = async (): Promise<void> => {
    setDialog(null)
    setError(null)
    setStarting(true)
    try {
      await window.api.start(disk!, mode, random)
      test.begin()
    } catch (e) {
      fail(e)
    } finally {
      setStarting(false)
    }
  }

  return (
    <>
      <header className="topbar">
        <h1>TatraBit</h1>
        {info.simulate && <span className="tag">{t('top.simulation')}</span>}
        <span className="spacer" />
        <select
          aria-label={t('common.language')}
          value={settings.language}
          onChange={(e) =>
            window.api.setSettings({ ...settings, language: e.target.value as Language }).then(setSettings, fail)
          }
        >
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {LANGUAGE_NAMES[l]}
            </option>
          ))}
        </select>
        <button className="ghost" disabled={test.active} onClick={() => setDialog('settings')}>
          <Icon name="gear" size={20} /> {t('top.settings')}
        </button>
        <button className="ghost" onClick={() => setDialog('about')}>
          <Icon name="info" size={20} /> {t('top.about')}
        </button>
      </header>

      {error && (
        <div className="banner critical" role="alert">
          <Icon name="warn" size={20} />
          <span>{error}</span>
          <button className="ghost" onClick={() => setError(null)} aria-label={t('common.close')}>
            <Icon name="close" size={18} />
          </button>
        </div>
      )}
      {!info.elevated && !test.visible && (
        <div className="banner warning">
          <Icon name="warn" size={20} />
          <span>{t('admin.needed')}</span>
          {info.canRelaunch && (
            <button onClick={() => window.api.relaunchElevated().catch(fail)}>{t('admin.relaunch')}</button>
          )}
        </div>
      )}

      {test.visible ? (
        <TestScreen
          view={test.view}
          result={test.result}
          disk={disk!}
          mode={mode}
          random={random}
          settings={test.result?.config.settings ?? settings}
          showTimeChart={settings.showTimeChart}
          onClose={test.close}
          onError={fail}
        />
      ) : (
        <main className="home">
          <div className="steps">
            <section className={disk ? 'step done' : 'step current'}>
              <div className="bubble">
                <Icon name="disk" size={40} />
              </div>
              <h2>{t('step.disk')}</h2>
              {disk ? (
                <>
                  <p className="picked">
                    <strong>{disk.id === SIM_ID ? t('sim.disk') : disk.name}</strong>
                    <span>
                      {formatBytes(disk.size)}
                      {disk.volumes.length > 0 && ` · ${disk.volumes.map((v) => v.mount || v.label).filter(Boolean).join(' ')}`}
                    </span>
                  </p>
                  <button onClick={() => setDialog('disks')}>{t('home.change')}</button>
                </>
              ) : (
                <button className="primary" onClick={() => setDialog('disks')}>
                  {t('home.pick')}
                </button>
              )}
            </section>

            <section className="step done">
              <div className="bubble">
                <Icon name="mode" size={40} />
              </div>
              <h2>{t('step.mode')}</h2>
              <div className="modes" role="radiogroup" aria-label={t('mode.label')}>
                {[false, true].flatMap((r) =>
                  (['read', 'write'] as const).map((m) => (
                    <label key={modeKey(m, r)}>
                      <input
                        type="radio"
                        name="mode"
                        checked={mode === m && random === r}
                        onChange={() => {
                          setMode(m)
                          setRandom(r)
                        }}
                      />
                      <span>
                        <strong>{t(modeKey(m, r))}</strong>
                        <small>{t(`mode.${m}Hint`)}</small>
                      </span>
                    </label>
                  ))
                )}
              </div>
            </section>

            <section className={disk ? 'step current' : 'step'}>
              <div className="bubble">
                <Icon name="play" size={40} />
              </div>
              <h2>{t('step.test')}</h2>
              <button
                className={mode === 'write' ? 'danger' : 'primary'}
                disabled={!disk || !!reason || needsAdmin || starting}
                onClick={() => (mode === 'write' ? setDialog('confirm') : void start())}
              >
                {t(starting ? 'home.starting' : 'home.start')}
              </button>
              {reason && <p className="hint">{t(reason)}</p>}
            </section>
          </div>
          <p className="summary">
            {[
              t('home.block', { size: formatBlock(settings.blockSize) }),
              mode === 'write' && t(`pattern.${settings.pattern}`),
              random && t('home.gap', { n: settings.randomGap }),
              t('home.repeats', { n: settings.repeats }),
              settings.rangeStart === 0 && settings.rangeEnd === 100
                ? t('home.whole')
                : t('home.range', { from: settings.rangeStart, to: settings.rangeEnd })
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </main>
      )}

      {dialog === 'disks' && (
        <DiskPicker
          settings={settings}
          selected={disk}
          onClose={() => setDialog(null)}
          onPick={(d) => {
            setDisk(d)
            setDialog(null)
          }}
        />
      )}
      {dialog === 'settings' && (
        <SettingsDialog
          settings={settings}
          platform={info.platform}
          onClose={() => setDialog(null)}
          onSave={async (s) => {
            const saved = await window.api.setSettings(s)
            setSettings(saved)
            if (disk && diskBlockReason(disk, 'read', saved)) setDisk(null)
            setDialog(null)
          }}
        />
      )}
      {dialog === 'confirm' && disk && (
        <ConfirmWrite disk={disk} settings={settings} onClose={() => setDialog(null)} onConfirm={() => void start()} />
      )}
      {dialog === 'about' && <AboutDialog info={info} onClose={() => setDialog(null)} />}
    </>
  )
}
