import type { DiskInfo } from '../shared/types'
import { listLinuxDisks } from './linux'
import { listMacDisks } from './mac'
import { listWindowsDisks } from './windows'

export { stopDiskHelper } from './windows'

let inflight: Promise<DiskInfo[]> | null = null

/** Všetky disky vrátane systémových; filtrovanie podľa nastavení robí volajúci. */
export function listDisks(): Promise<DiskInfo[]> {
  const list =
    process.platform === 'win32' ? listWindowsDisks : process.platform === 'darwin' ? listMacDisks : listLinuxDisks
  inflight ??= list().finally(() => (inflight = null))
  return inflight
}
