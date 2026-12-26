import { useEffect, useState } from 'react'
import { formatDate } from '../../shared/format'
import { setLanguage, t } from '../../shared/i18n'
import type { AppInfo, Settings, TestResult } from '../../shared/types'
import { TestScreen } from './TestScreen'
import { viewFromResult } from './useTest'

const SHOWN_ERRORS = 40

/** Obsah skrytého okna, z ktorého vzniká snímka do protokolu (main/snapshot.ts). */
export function ReportView() {
  const [data, setData] = useState<{ r: TestResult; s: Settings; info: AppInfo } | null>(null)
  useEffect(() => {
    void Promise.all([window.api.reportData(), window.api.getSettings(), window.api.info()]).then(([r, s, info]) => {
      if (r) setData({ r, s, info })
    })
  }, [])
  if (!data) return null
  const { r, s, info } = data
  setLanguage(s.language)
  return (
    <div className="report">
      <header className="topbar">
        <h1>TatraBit</h1>
        <span>{t('rep.title')}</span>
        <span className="spacer" />
        <span>
          {formatDate(r.startedAt)} · {info.version}
        </span>
      </header>
      <TestScreen
        report
        showTimeChart
        view={viewFromResult(r, SHOWN_ERRORS)}
        result={r}
        disk={r.config.disk}
        mode={r.config.mode}
        random={r.config.random}
        settings={r.config.settings}
      />
    </div>
  )
}
