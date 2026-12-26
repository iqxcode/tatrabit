/**
 * Zvýši verziu, zostaví aplikáciu a zabalí ju do dist/ pre systém, na ktorom beží.
 * Verzia je CalVer YY.MM.build (mesiac bez úvodnej nuly). Build sa v novom mesiaci počíta od 1.
 *   --same       ponechá súčasnú verziu
 *   --bump-only  iba zvýši verziu
 */
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const flag = (name) => process.argv.includes(name)
const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
const write = (f, data) => writeFileSync(f, JSON.stringify(data, null, 2) + '\n')

const pkg = read('package.json')
if (!flag('--same')) {
  const now = new Date()
  const yy = now.getFullYear() % 100
  const mm = now.getMonth() + 1
  const [y, m, build] = pkg.version.split('.').map(Number)
  pkg.version = `${yy}.${mm}.${y === yy && m === mm ? build + 1 : 1}`
  write('package.json', pkg)
  const lock = read('package-lock.json')
  lock.version = lock.packages[''].version = pkg.version
  write('package-lock.json', lock)
}
console.log(`TatraBit ${pkg.version}`)
if (flag('--bump-only')) process.exit(0)

const target = { win32: '--win', linux: '--linux', darwin: '--mac' }[process.platform]
if (!target) throw new Error(`Nepodporovaný systém: ${process.platform}`)

// Balíky deb a rpm vyžadujú domovskú stránku; na GitHub Actions je to adresa repozitára.
const { GITHUB_SERVER_URL = 'https://github.com', GITHUB_REPOSITORY } = process.env
const homepage = pkg.homepage ?? (GITHUB_REPOSITORY ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}` : GITHUB_SERVER_URL)

// Predvolená úroveň 9 balí portable verziu niekoľko minút
const env = { ...process.env, ELECTRON_BUILDER_COMPRESSION_LEVEL: '5' }
for (const cmd of [
  'npx electron-vite build',
  `npx electron-builder ${target} --publish never -c.extraMetadata.homepage=${homepage}`
]) {
  execSync(cmd, { stdio: 'inherit', env })
}
