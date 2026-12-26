import { app } from 'electron'
import { spawn } from 'node:child_process'
import koffi from 'koffi'
import { MsgError } from '../shared/i18n'

/** Na Linuxe a macOS si práva pýta až testovací proces (runner.ts), aplikácia beží bez nich. */
export function isElevated(): boolean {
  if (process.platform !== 'win32') return true
  try {
    return !!koffi.load('shell32.dll').func('int __stdcall IsUserAnAdmin()')()
  } catch {
    return false
  }
}

/** Zabalená aplikácia má requireAdministrator v manifeste; toto slúži pre `npm start`. */
export function relaunchElevated(): Promise<void> {
  const q = (s: string): string => `'${s.replace(/'/g, "''")}'`
  const args = app.isPackaged ? [] : [`"${app.getAppPath()}"`]
  const cmd =
    `Start-Process -Verb RunAs -FilePath ${q(process.execPath)}` +
    (args.length ? ` -ArgumentList ${args.map(q).join(',')}` : '')
  app.releaseSingleInstanceLock()
  return new Promise((resolve, reject) => {
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { windowsHide: true })
    p.on('error', reject)
    p.on('exit', (code) => {
      if (code === 0) {
        resolve()
        app.quit()
      } else {
        app.requestSingleInstanceLock()
        reject(new MsgError('admin.denied'))
      }
    })
  })
}
