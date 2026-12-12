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
    env: { ...process.env, SUFRA_USER_DATA: USER_DATA }
  })
  const page = await app.firstWindow()
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))
  await page.waitForTimeout(1800)

  const go = async (hash, file, wait = 1200) => {
    await page.evaluate((h) => { window.location.hash = h }, hash)
    await page.waitForTimeout(wait)
    await page.screenshot({ path: path.join(SHOTS, file) })
    const txt = (await page.innerText('main').catch(() => '')).slice(0, 160).replace(/\n+/g, ' | ')
    console.log(`== ${file} :: ${txt}`)
  }

  await go('#/admin', '02-admin-dashboard.png')
  await go('#/admin/orders', '03-orders.png')
  await go('#/admin/menu', '04-menu.png')
  await go('#/admin/tables', '05-tables.png')
  await go('#/admin/reports', '06-reports.png')
  await go('#/admin/customers', '07-customers.png')
  await go('#/admin/suppliers', '08-suppliers.png')
  await go('#/admin/inventory', '09-inventory.png')
  await go('#/admin/staff', '10-staff.png')
  await go('#/admin/invoices', '11-invoices.png')
  await go('#/admin/expenses', '12-expenses.png')
  await go('#/admin/settings', '13-settings.png')
  await go('#/admin/data', '14-data.png')
  await go('#/kitchen', '15-kitchen.png')

  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none')
  await app.close()
}
main().catch((e) => { console.error('FAILED', e); process.exit(1) })
