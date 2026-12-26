import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, Notification, screen, shell } from 'electron'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { author, homepage, version } from '../../package.json'
import { SIM_SIZE } from '../engine/simDevice'
import { MsgError, t, tm, toMsg } from '../shared/i18n'
import { diskBlockReason, SIM_ID, type AppInfo, type DiskInfo, type EngineCommand, type TestResult } from '../shared/types'
import { listDisks, stopDiskHelper } from '../disks'
import { isElevated, relaunchElevated } from './elevation'
import { toCsv, toJson, toText } from './report'
import { isRunning, killTest, sendCommand, startTest } from './runner'
import { getSettings, saveSettings, takeFirstRun } from './settings'
import { registerSnapshot, renderReport } from './snapshot'

const simulate = process.argv.includes('--simulate')
const devUrl = app.isPackaged ? undefined : process.env.ELECTRON_RENDERER_URL
let win: BrowserWindow | null = null
let lastResult: TestResult | null = null

const simDisk = (): DiskInfo => ({
  id: SIM_ID,
  name: t('sim.disk'),
  serial: 'SIM-0001',
  uniqueId: 'simulated',
  bus: 'USB',
  size: SIM_SIZE,
  removable: true,
  system: false,
  readOnly: false,
  offline: false,
  volumes: []
})

const allDisks = async (): Promise<DiskInfo[]> => {
  const disks = await listDisks()
  return simulate ? [simDisk(), ...disks] : disks
}

const reportsDir = (): string => {
  const dir = join(app.getPath('userData'), 'reports')
  mkdirSync(dir, { recursive: true })
  return dir
}

/** sv-SE = miestny čas v tvare „2026-01-31 18:05:09“, ktorý sa dá abecedne triediť. */
const reportName = (r: TestResult): string =>
  `${new Date(r.startedAt).toLocaleString('sv-SE').replace(/[: ]/g, '-')} ${r.config.disk.name}`.replace(
    /[^\p{L}\p{N} ._-]/gu,
    '_'
  )

function createWindow(): void {
  win = new BrowserWindow({
    width: 960,
    height: Math.min(1000, screen.getPrimaryDisplay().workAreaSize.height),
    minWidth: 820,
    minHeight: 620,
    show: false,
    autoHideMenuBar: true,
    title: 'TatraBit',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#14181c' : '#f4f6f7',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), sandbox: true, contextIsolation: true }
  })
  win.once('ready-to-show', () => win?.show())
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.on('close', (e) => {
    if (!isRunning()) return
    const choice = dialog.showMessageBoxSync(win!, {
      type: 'warning',
      message: t('run.quit'),
      buttons: [t('run.quitNo'), t('run.quitYes')],
      defaultId: 0,
      cancelId: 0
    })
    if (choice === 0) e.preventDefault()
    else killTest()
  })
  win.on('closed', () => (win = null))
  if (devUrl) void win.loadURL(devUrl)
  else void win.loadFile(join(__dirname, '../renderer/index.html'))
}

async function start(wanted: DiskInfo, mode: unknown, random: unknown): Promise<void> {
  if (isRunning()) throw new MsgError('err.running')
  if (mode !== 'read' && mode !== 'write') throw new MsgError('err.mode')
  const settings = getSettings()
  // Cesty diskov sa po prepojení USB menia: znova načítať a overiť, že ide o ten istý disk.
  const check = async (): Promise<DiskInfo> => {
    const disk = (await allDisks()).find((d) => d.id === wanted?.id)
    if (!disk || disk.size !== wanted.size || disk.serial !== wanted.serial || disk.uniqueId !== wanted.uniqueId) {
      throw new MsgError('err.diskChanged')
    }
    const reason = diskBlockReason(disk, mode, settings)
    if (reason) throw new MsgError(reason)
    return disk
  }
  const disk = await check()

  lastResult = null
  startTest(
    { disk, mode, random: random === true, settings },
    // Zadávanie hesla správcu môže trvať dlho a disk sa medzitým mohol vymeniť.
    async () => void (await check()),
    (e) => {
      win?.webContents.send('engine-event', e)
      if (e.type === 'progress') win?.setProgressBar(e.progress.done / e.progress.total)
      if (e.type === 'done') void finished(e.result)
    },
    (message) => {
      win?.setProgressBar(-1)
      win?.webContents.send('engine-fatal', message)
    }
  )
}

const textOf = (e: unknown): string => (e instanceof Error ? e.message : String(e))

async function finished(r: TestResult): Promise<void> {
  lastResult = r
  win?.setProgressBar(-1)
  if (r.config.settings.notifyOnFinish && win && !win.isFocused()) {
    win.flashFrame(true)
    new Notification({ title: t('done.notify'), body: `${r.config.disk.name}: ${t(`done.${r.status}`)}` }).show()
  }
  if (r.config.settings.autoSaveReport) {
    try {
      const base = join(reportsDir(), reportName(r))
      writeFileSync(`${base}.txt`, toText(r))
      writeFileSync(`${base}.csv`, toCsv(r))
      writeFileSync(`${base}.png`, await renderReport(r, devUrl))
    } catch (e) {
      win?.webContents.send('engine-warning', { key: 'err.report', args: { text: textOf(e) } })
    }
  }
}

/** Dialóg potvrdzuje prepísanie iba zvoleného súboru, preto sprievodná snímka nikdy nič neprepíše. */
function freeImagePath(base: string): string {
  let path = `${base}.png`
  for (let i = 2; existsSync(path); i++) path = `${base} (${i}).png`
  return path
}

async function saveReport(): Promise<string | null> {
  const r = lastResult
  if (!r || !win) return null
  const { filePath } = await dialog.showSaveDialog(win, {
    defaultPath: join(app.getPath('documents'), `${reportName(r)}.txt`),
    filters: [
      { name: t('rep.fText'), extensions: ['txt'] },
      { name: t('rep.fCsv'), extensions: ['csv'] },
      { name: t('rep.fJson'), extensions: ['json'] },
      { name: t('rep.fPng'), extensions: ['png'] }
    ]
  })
  if (!filePath) return null
  const ext = extname(filePath).toLowerCase()
  try {
    const image = await renderReport(r, devUrl)
    if (ext === '.png') writeFileSync(filePath, image)
    else {
      writeFileSync(filePath, ext === '.csv' ? toCsv(r) : ext === '.json' ? toJson(r) : toText(r))
      writeFileSync(freeImagePath(ext ? filePath.slice(0, -ext.length) : filePath), image)
    }
  } catch (e) {
    throw new MsgError('err.report', { text: textOf(e) })
  }
  return filePath
}

/** Chyby posiela rendereru ako text v aktuálnom jazyku (vlastné triedy chýb cez IPC neprejdú). */
function handle<A extends unknown[]>(channel: string, fn: (...args: A) => unknown): void {
  ipcMain.handle(channel, async (_e, ...args) => {
    try {
      return await fn(...(args as A))
    } catch (e) {
      throw new Error(tm(toMsg(e)))
    }
  })
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (win?.isMinimized()) win.restore()
    win?.focus()
  })
  void app.whenReady().then(() => {
    if (process.platform === 'win32') app.setAppUserModelId('sk.tatrabit.app')
    // Na macOS ostáva predvolené menu, nesie skratky ako Cmd+C a Cmd+Q.
    if (process.platform !== 'darwin') Menu.setApplicationMenu(null)
    nativeTheme.themeSource = getSettings().theme
    const elevated = isElevated()
    const firstRun = takeFirstRun()
    handle('info', (): AppInfo => ({
      platform: process.platform,
      version,
      author,
      homepage,
      elevated,
      simulate,
      canRelaunch: !elevated && !devUrl,
      firstRun
    }))
    handle('disks', allDisks)
    handle('settings:get', () => getSettings())
    handle('settings:set', (s: unknown) => {
      const saved = saveSettings(s)
      nativeTheme.themeSource = saved.theme
      return saved
    })
    handle('start', (disk: DiskInfo, mode: unknown, random: unknown) => start(disk, mode, random))
    handle('command', (c: EngineCommand) => sendCommand(c))
    handle('report:save', saveReport)
    handle('report:open', () => void shell.openPath(reportsDir()))
    handle('homepage', () => shell.openExternal(homepage))
    handle('elevate', relaunchElevated)
    registerSnapshot()
    createWindow()
  })
  app.on('window-all-closed', () => app.quit())
  app.on('will-quit', () => {
    killTest()
    stopDiskHelper()
  })
}
