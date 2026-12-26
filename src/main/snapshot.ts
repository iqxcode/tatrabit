import { BrowserWindow, ipcMain } from 'electron'
import { join } from 'node:path'
import type { TestResult } from '../shared/types'

const WIDTH = 1000
const TIMEOUT_MS = 20000

const pending = new Map<number, TestResult>()

export function registerSnapshot(): void {
  ipcMain.handle('report:data', (e) => pending.get(e.sender.id) ?? null)
}

/**
 * Nakreslí výsledok v skrytom okne tým istým UI a vráti PNG.
 * Nezávisí od veľkosti, rolovania ani minimalizovania hlavného okna.
 */
export async function renderReport(result: TestResult, devUrl: string | undefined): Promise<Buffer> {
  const w = new BrowserWindow({
    width: WIDTH,
    height: 600,
    useContentSize: true,
    show: false,
    frame: false,
    webPreferences: { preload: join(__dirname, '../preload/index.js'), sandbox: true, offscreen: true }
  })
  const { id } = w.webContents
  pending.set(id, result)
  let timer: NodeJS.Timeout | undefined
  const draw = async (): Promise<Buffer> => {
    if (devUrl) await w.loadURL(`${devUrl}#report`)
    else await w.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'report' })
    const height: number = await w.webContents.executeJavaScript(`(async () => {
      while (!document.querySelector('.report')) await new Promise((r) => setTimeout(r, 30))
      await new Promise((r) => setTimeout(r, 200))
      return Math.ceil(document.querySelector('.report').getBoundingClientRect().height)
    })()`)
    w.setContentSize(WIDTH, height)
    await new Promise((r) => setTimeout(r, 400))
    return (await w.webContents.capturePage()).toPNG()
  }
  try {
    return await Promise.race([
      draw(),
      new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error('PNG timeout')), TIMEOUT_MS)))
    ])
  } finally {
    clearTimeout(timer)
    pending.delete(id)
    if (!w.isDestroyed()) w.destroy()
  }
}
