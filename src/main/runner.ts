import { powerSaveBlocker, utilityProcess } from 'electron'
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import type { EngineInput, EngineOutput } from '../engine/process'
import { MsgError, t, toMsg, type Msg } from '../shared/i18n'
import { SIM_ID, type EngineCommand, type EngineEvent, type TestConfig } from '../shared/types'

const CANCEL_TIMEOUT_MS = 15000

/** Testovací proces bez ohľadu na to, ako bol spustený. */
interface Engine {
  send(m: EngineInput): void
  kill(): void
}
interface Handlers {
  message(m: EngineOutput): void
  exit(reason: Msg): void
}

const script = (): string => join(__dirname, 'engine.js')

function launchUtility(h: Handlers): Engine {
  const proc = utilityProcess.fork(script(), [], { serviceName: 'TatraBit engine' })
  proc.on('message', h.message)
  proc.on('exit', (code) => h.exit({ key: 'err.crash', args: { code } }))
  return { send: (m) => proc.postMessage(m), kill: () => void proc.kill() }
}

/** Grafické okno na heslo pre sudo; heslo ide priamo do sudo, aplikácia ho nevidí. */
function createAskpass(): { file: string; remove: () => void } {
  const dir = mkdtempSync(join(tmpdir(), 'tatrabit-'))
  const file = join(dir, 'askpass')
  const dialog =
    'text returned of (display dialog (item 1 of argv) default answer "" with hidden answer with title "TatraBit" with icon caution)'
  const prompt = `'${t('admin.prompt').replace(/'/g, `'\\''`)}'`
  writeFileSync(
    file,
    `#!/bin/sh\nexec /usr/bin/osascript -e 'on run argv' -e '${dialog}' -e 'end run' ${prompt}\n`,
    { mode: 0o700 }
  )
  return { file, remove: () => rmSync(dir, { recursive: true, force: true }) }
}

/**
 * Linux a macOS: ako root beží iba testovací proces, nie celá aplikácia.
 * ELECTRON_RUN_AS_NODE spustí ten istý program ako obyčajný Node.
 */
function launchElevated(h: Handlers): Engine {
  const asNode = ['ELECTRON_RUN_AS_NODE=1', process.execPath, script()]
  let child: ChildProcessWithoutNullStreams
  let cleanup = (): void => {}
  if (process.getuid?.() === 0) child = spawn('env', asNode)
  else if (process.platform === 'darwin') {
    const askpass = createAskpass()
    cleanup = askpass.remove
    child = spawn('/usr/bin/sudo', ['-A', '/usr/bin/env', ...asNode], {
      env: { ...process.env, SUDO_ASKPASS: askpass.file }
    })
  } else child = spawn('pkexec', ['env', ...asNode])

  let ready = false
  child.stdin.on('error', () => {})
  child.stderr.on('data', (d: Buffer) => console.error(String(d).trim()))
  createInterface({ input: child.stdout }).on('line', (line) => {
    if (!line.startsWith('{')) return
    ready = true
    h.message(JSON.parse(line) as EngineOutput)
  })
  child.on('error', (e: NodeJS.ErrnoException) => {
    cleanup()
    h.exit(e.code === 'ENOENT' && process.platform === 'linux' ? { key: 'err.noPkexec' } : toMsg(e))
  })
  // close (nie exit): až keď je prečítaný celý stdout vrátane výsledku
  child.on('close', (code) => {
    cleanup()
    // pkexec končí kódom 126/127 a sudo kódom 1, keď používateľ heslo nezadá
    const denied = !ready && (process.platform === 'darwin' ? code === 1 : code === 126 || code === 127)
    h.exit(denied ? { key: 'admin.denied' } : { key: 'err.crash', args: { code: String(code) } })
  })
  return {
    send: (m) => void (child.stdin.writable && child.stdin.write(JSON.stringify(m) + '\n')),
    kill: () => {
      // Proces roota nemôžeme ukončiť signálom; skončí sám po zatvorení stdin.
      child.stdin.end()
      child.kill()
      h.exit({ key: 'err.unplugged' })
    }
  }
}

let engine: Engine | null = null
let blocker = -1
let killTimer: NodeJS.Timeout | undefined

export const isRunning = (): boolean => engine !== null

function finish(): void {
  clearTimeout(killTimer)
  killTimer = undefined
  if (blocker >= 0) powerSaveBlocker.stop(blocker)
  blocker = -1
  engine = null
}

/**
 * Spustí test v samostatnom procese. `verify` sa zavolá tesne pred začiatkom, keď už proces beží.
 * onFatal = test sa nezačal alebo proces spadol.
 */
export function startTest(
  config: TestConfig,
  verify: () => Promise<void>,
  onEvent: (e: EngineEvent) => void,
  onFatal: (message: Msg) => void
): void {
  if (engine) throw new MsgError('err.running')

  let ended = false
  let last: (() => void) | null = null
  const finishWith = (outcome: () => void): void => {
    last = outcome
    proc.send({ type: 'exit' })
  }
  const elevated = process.platform !== 'win32' && config.disk.id !== SIM_ID
  const proc = (elevated ? launchElevated : launchUtility)({
    message: (m) => {
      if (ended) return
      if (m.type === 'ready') {
        verify().then(
          () => proc.send({ type: 'run', config }),
          (e) => finishWith(() => onFatal(toMsg(e)))
        )
      }
      // Výsledok oznámime až po skončení procesu – vtedy sú isto uvoľnené zámky zväzkov.
      else if (m.type === 'fatal') finishWith(() => onFatal(m.message))
      else if (m.type === 'done') finishWith(() => onEvent(m))
      else onEvent(m)
    },
    exit: (reason) => {
      if (ended) return
      ended = true
      finish()
      if (last) last()
      else onFatal(reason)
    }
  })
  engine = proc
  if (config.settings.preventSleep) blocker = powerSaveBlocker.start('prevent-app-suspension')
}

export function sendCommand(c: EngineCommand): void {
  if (!engine) return
  const proc = engine
  proc.send(c)
  // Zamrznuté V/V: správu engine nespracuje, preto ho po čase ukončíme natvrdo.
  if (c.type === 'cancel') killTimer ??= setTimeout(() => proc.kill(), CANCEL_TIMEOUT_MS)
}

export const killTest = (): void => engine?.kill()
