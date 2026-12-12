const { _electron: electron } = require('playwright-core')
const path = require('path')
const fs = require('fs')

const SHOTS = '/downloads/sufra-shots'
const USER_DATA = '/tmp/sufra-e2e'

async function main() {
  fs.rmSync(USER_DATA, { recursive: true, force: true })
  fs.mkdirSync(SHOTS, { recursive: true })
  const app = await electron.launch({
    executablePath: require('electron'),
    args: ['.', '--no-sandbox'],
    cwd: __dirname + '/..',
    env: { ...process.env, SUFRA_USER_DATA: USER_DATA, ELECTRON_DISABLE_SECURITY_WARNINGS: '1' }
  })
  const page = await app.firstWindow()
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))
  await page.waitForLoadState('domcontentloaded')
  await page.waitForTimeout(2500)
  console.log('URL:', page.url())
  console.log('TITLE:', await page.title())
  const bodyText = (await page.innerText('body')).slice(0, 400).replace(/\n+/g, ' | ')
  console.log('BODY:', bodyText)
  await page.screenshot({ path: path.join(SHOTS, '01-landing.png') })
  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none')
  await app.close()
}

main().catch((e) => { console.error('FAILED', e); process.exit(1) })
