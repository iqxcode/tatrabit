import { contextBridge, ipcRenderer } from 'electron'
import type { Msg } from '../shared/i18n'
import type { Api, EngineEvent } from '../shared/types'

const listen = <T>(channel: string, cb: (v: T) => void): (() => void) => {
  const h = (_: unknown, v: T): void => cb(v)
  ipcRenderer.on(channel, h)
  return () => void ipcRenderer.off(channel, h)
}

const api: Api = {
  info: () => ipcRenderer.invoke('info'),
  listDisks: () => ipcRenderer.invoke('disks'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (s) => ipcRenderer.invoke('settings:set', s),
  start: (disk, mode, random) => ipcRenderer.invoke('start', disk, mode, random),
  command: (c) => ipcRenderer.invoke('command', c),
  saveReport: () => ipcRenderer.invoke('report:save'),
  openReports: () => ipcRenderer.invoke('report:open'),
  openHomepage: () => ipcRenderer.invoke('homepage'),
  relaunchElevated: () => ipcRenderer.invoke('elevate'),
  onEvent: (cb) => listen<EngineEvent>('engine-event', cb),
  onFatal: (cb) => listen<Msg>('engine-fatal', cb),
  onWarning: (cb) => listen<Msg>('engine-warning', cb),
  reportData: () => ipcRenderer.invoke('report:data')
}

contextBridge.exposeInMainWorld('api', api)
