const { _electron: electron } = require('playwright-core')
const path = require('path')
const fs = require('fs')

const SHOTS = '/downloads/sufra-shots'
const USER_DATA = '/tmp/sufra-e2e-scale'
const log = []
const say = (...a) => { const line = a.join(' '); console.log(line); log.push(line) }

async function main() {
  fs.rmSync(USER_DATA, { recursive: true, force: true })
  const app = await electron.launch({
    executablePath: require('electron'),
    args: ['.', '--no-sandbox'],
    cwd: __dirname + '/..',
    env: { ...process.env, SUFRA_USER_DATA: USER_DATA }
  })
  const page = await app.firstWindow()
  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))
  await page.waitForTimeout(2000)
  const api = (m, p) => page.evaluate(([mm, pp]) => window.sufra.call(mm, pp), [m, p])

  const t0 = Date.now()
  const stress = await api('stress.seed', { orders: 50000, months: 18 })
  say('SEED', JSON.stringify(stress), 'wall', Date.now() - t0, 'ms')

  const arch = await api('maintenance.archive', {})
  say('ARCHIVE', JSON.stringify(arch))

  const bench = await api('perf.bench')
  say('BENCH', JSON.stringify(bench))
  const info = await api('meta.info')
  say('INFO', JSON.stringify({ counts: info.counts, dbMB: Math.round(info.dbBytes / 1048576 * 10) / 10, journal: info.journalMode }))

  await page.evaluate(() => { window.location.hash = '#/admin' })
  await page.waitForTimeout(2000)
  await page.screenshot({ path: path.join(SHOTS, '30-scale-dashboard.png') })

  await page.evaluate(() => { window.location.hash = '#/admin/orders' })
  await page.waitForTimeout(1800)
  await page.screenshot({ path: path.join(SHOTS, '31-scale-orders-p1.png') })

  // jump deep: click the last page button
  await page.click('.pager .pages button[title="last"]').catch(() => {})
  await page.waitForTimeout(1800)
  const pagerInfo = await page.innerText('.pager .info').catch(() => '')
  say('DEEP PAGE', pagerInfo)
  await page.screenshot({ path: path.join(SHOTS, '32-scale-orders-deep.png') })

  // 250 rows per page + virtualised body
  await page.selectOption('.pager select', '250').catch(() => {})
  await page.waitForTimeout(1800)
  const renderedRows = await page.evaluate(() => document.querySelectorAll('.vwrap tbody tr').length)
  say('VIRTUALISED rows in DOM for a 250-row page:', renderedRows)
  await page.screenshot({ path: path.join(SHOTS, '33-scale-orders-250.png') })

  await page.evaluate(() => { window.location.hash = '#/admin/reports' })
  await page.waitForTimeout(2000)
  await page.screenshot({ path: path.join(SHOTS, '34-scale-reports.png') })
  const rep = await api('reports.range', { from: Date.now() - 90 * 86400000, to: Date.now() + 60000 })
  say('RANGE 90d rows:', rep.length, 'top:', JSON.stringify(rep[0]))

  await page.evaluate(() => { window.location.hash = '#/admin/data' })
  await page.waitForTimeout(1200)
  await page.click('text=قياس الأداء').catch(() => {})
  await page.waitForTimeout(1500)
  await page.screenshot({ path: path.join(SHOTS, '35-scale-bench.png') })

  say('ERRORS:', errors.length ? errors.join(' || ') : 'none')
  fs.writeFileSync('/tmp/scale.log', log.join('\n'))
  await app.close()
}
main().catch((e) => { console.error('FAILED', e); fs.writeFileSync('/tmp/scale.log', log.join('\n') + '\nFAILED ' + e.message); process.exit(1) })
