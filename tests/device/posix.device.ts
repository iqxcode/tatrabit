/**
 * Test skutočného prístupu k blokovému zariadeniu. NIČÍ jeho obsah, preto prijme iba loop zariadenie (Linux)
 * alebo obraz disku (macOS). Spúšťa ho scripts/test-device.sh, ktorý také zariadenie vytvorí a pripojí.
 */
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, constants, openSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { beforeAll, expect, it } from 'vitest'
import { diskutil } from '../../src/disks/mac'
import type { OpenOptions } from '../../src/engine/device'
import { openPosixDevice } from '../../src/engine/posixDevice'
import { SurfaceTest } from '../../src/engine/surfaceTest'
import { DEFAULT_SETTINGS, type DiskInfo, type EngineEvent, type TestConfig, type TestMode } from '../../src/shared/types'

const MAC = process.platform === 'darwin'
const id = process.env.TATRABIT_TEST_DEVICE ?? ''
const size = Number(process.env.TATRABIT_TEST_SIZE)
const mountPoint = process.env.TATRABIT_TEST_MOUNT ?? ''

const config = (mode: TestMode): TestConfig => ({
  disk: { id, size } as DiskInfo,
  mode,
  random: false,
  settings: { ...DEFAULT_SETTINGS, pattern: 'address' }
})
const opts = (write: boolean, extra: Partial<OpenOptions> = {}): OpenOptions => ({
  write,
  writeThrough: true,
  forceDismount: false,
  expectedSize: size,
  ...extra
})
const mounted = (): boolean => execFileSync('mount', { encoding: 'utf8' }).includes(` ${mountPoint} `)

async function digest(): Promise<string> {
  const dev = await openPosixDevice(id, opts(false))
  const buf = dev.alloc(1 << 20)
  const hash = createHash('sha256')
  for (let at = 0; at < size; at += buf.length) {
    dev.read(buf, at)
    hash.update(buf)
  }
  dev.close()
  return hash.digest('hex')
}

beforeAll(async () => {
  const safe = MAC
    ? /^\/dev\/disk\d+$/.test(id) && (await diskutil('info', '-plist', id)).BusProtocol === 'Disk Image'
    : /^\/dev\/loop\d+$/.test(id)
  if (!safe) throw new Error(`Odmietam testovať na „${id}“: nie je to loop zariadenie ani obraz disku.`)
})

it('odmietne disk s inou veľkosťou', async () => {
  await expect(openPosixDevice(id, opts(true, { expectedSize: size + 512 }))).rejects.toMatchObject({
    msg: { key: 'err.diskChanged' }
  })
  expect(mounted()).toBe(true)
})

it('čítanie prejde na pripojenom disku a nič nezmení', async () => {
  const before = await digest()
  const dev = await openPosixDevice(id, opts(false))
  const r = await new SurfaceTest(dev, config('read'), () => {}).run()
  dev.close()
  expect(r).toMatchObject({ status: 'passed', done: size })
  expect(mounted()).toBe(true)
  expect(await digest()).toBe(before)
})

it.skipIf(MAC)('zväzok s otvoreným súborom sa na zápis neotvorí', async () => {
  const fd = openSync(mountPoint, constants.O_RDONLY)
  await expect(openPosixDevice(id, opts(true))).rejects.toMatchObject({ msg: { key: 'err.locked' } })
  closeSync(fd)
  expect(mounted()).toBe(true)
})

it('zápis odpojí zväzky, prepíše celý disk a overí ho', async () => {
  const dev = await openPosixDevice(id, opts(true))
  expect(mounted()).toBe(false)
  const r = await new SurfaceTest(dev, config('write'), () => {}).run()
  // Prvých 16 bajtov vzoru „address“ na offsete 1 MiB
  const buf = dev.alloc(4096)
  dev.read(buf, 1 << 20)
  dev.close()
  expect(r).toMatchObject({ status: 'passed', errorCount: 0, done: 2 * size })
  expect(buf.readUInt32LE(0)).toBe(1 << 20)
  expect(buf.readUInt32LE(8)).toBe(~(1 << 20) >>> 0)
})

it.skipIf(MAC)('obsadené zariadenie sa na zápis neotvorí', async () => {
  const first = await openPosixDevice(id, opts(true))
  await expect(openPosixDevice(id, opts(true))).rejects.toMatchObject({ msg: { key: 'err.locked' } })
  first.close()
})

it('zostavený testovací proces komunikuje cez stdin a stdout', async () => {
  // TATRABIT_TEST_APP = program zo zabaleného balíka; vtedy sa skúša to isté, čo spúšťa pkexec/sudo.
  const app = process.env.TATRABIT_TEST_APP
  const script = app ? join(dirname(app), MAC ? '../Resources' : 'resources', 'app.asar/out/main/engine.js') : 'out/main/engine.js'
  const child = spawn(app || process.execPath, [script], {
    stdio: ['pipe', 'pipe', 'inherit'],
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }
  })
  const events: (EngineEvent | { type: 'ready' })[] = []
  for await (const line of createInterface({ input: child.stdout })) {
    const e = JSON.parse(line) as (typeof events)[number]
    events.push(e)
    if (e.type === 'ready') child.stdin.write(JSON.stringify({ type: 'run', config: config('write') }) + '\n')
    // Zatvorenie stdin = koniec aplikácie; proces musí skončiť sám.
    if (e.type === 'done') child.stdin.end()
  }
  const last = events.at(-1)!
  expect(events[0].type).toBe('ready')
  expect(last.type === 'done' && last.result.status).toBe('passed')
})
