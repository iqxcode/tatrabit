import { execFile } from 'node:child_process'
import { MsgError } from '../shared/i18n'
import type { DiskInfo } from '../shared/types'

/** Spustí systémový nástroj a vráti jeho výstup. LC_ALL=C: výstup nesmie závisieť od jazyka systému. */
export function run(cmd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      cmd,
      args,
      { timeout: 30000, maxBuffer: 32 * 1024 * 1024, env: { ...process.env, LC_ALL: 'C' } },
      (error, stdout, stderr) => {
        if (error) reject(new MsgError('err.list', { text: stderr.trim() || error.message }))
        else resolve(stdout)
      }
    )
  })
}

/**
 * Ak sa nepodarilo určiť, na čom beží systém (ZFS, kontajner, neznámy výstup), považuj za systémový
 * každý pevný disk. Radšej zakázať zápis na dobrý disk než povoliť na zlý.
 */
export const failClosed = (disks: DiskInfo[]): DiskInfo[] =>
  disks.some((d) => d.system) ? disks : disks.map((d) => (d.removable ? d : { ...d, system: true }))
