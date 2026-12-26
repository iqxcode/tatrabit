/**
 * Vstupný bod testovacieho procesu.
 * V/V je synchrónne; keby zamrzol ovládač disku, UI ostane živé a main môže proces ukončiť.
 *
 * Beží dvoma spôsobmi (main/runner.ts):
 *  - ako Electron utilityProcess (Windows, simulovaný disk), správy cez parentPort,
 *  - ako root cez pkexec/sudo (Linux, macOS), správy ako riadky JSON cez stdin a stdout.
 */
import { createInterface } from 'node:readline'
import { toMsg, type Msg } from '../shared/i18n'
import { SIM_ID, type EngineCommand, type EngineEvent, type TestConfig } from '../shared/types'
import type { BlockDevice } from './device'
import { createDemoDevice } from './simDevice'
import { SurfaceTest } from './surfaceTest'

export type EngineInput = { type: 'run'; config: TestConfig } | { type: 'exit' } | EngineCommand
export type EngineOutput = EngineEvent | { type: 'ready' } | { type: 'fatal'; message: Msg }

const port = process.parentPort as typeof process.parentPort | undefined
const post = (m: EngineOutput): void =>
  port ? port.postMessage(m) : void process.stdout.write(JSON.stringify(m) + '\n')

let test: SurfaceTest | null = null
let running: Promise<void> = Promise.resolve()

async function open({ disk, mode, settings }: TestConfig): Promise<BlockDevice> {
  if (disk.id === SIM_ID) return createDemoDevice()
  const opts = {
    write: mode === 'write',
    writeThrough: settings.writeThrough,
    forceDismount: settings.forceDismount,
    expectedSize: disk.size
  }
  if (process.platform === 'win32') {
    const { WinDevice } = await import('./winDevice')
    return new WinDevice(Number(/PhysicalDrive(\d+)$/.exec(disk.id)?.[1] ?? NaN), opts)
  }
  const { openPosixDevice } = await import('./posixDevice')
  return openPosixDevice(disk.id, opts)
}

async function run(config: TestConfig): Promise<void> {
  const device = await open(config)
  try {
    test = new SurfaceTest(device, config, post)
    await test.run()
  } finally {
    device.close()
  }
}

function receive(m: EngineInput): void {
  if (m.type === 'run') {
    running = run(m.config).catch((e) => post({ type: 'fatal', message: toMsg(e) }))
  } else if (m.type === 'exit') {
    // Main potvrdil prijatie výsledku; pred koncom ešte nech sa zavrie zariadenie.
    void running.then(() => process.exit(0))
  } else if (m.type === 'pause') test?.pause()
  else if (m.type === 'resume') test?.resume()
  else test?.cancel()
}

if (port) port.on('message', ({ data }: { data: EngineInput }) => receive(data))
else {
  process.stdout.on('error', () => process.exit(1))
  createInterface({ input: process.stdin })
    .on('line', (line) => receive(JSON.parse(line) as EngineInput))
    // Aplikácia skončila alebo spadla: proces roota po nej nesmie ostať bežať.
    .on('close', () => {
      test?.cancel()
      receive({ type: 'exit' })
    })
}
post({ type: 'ready' })
