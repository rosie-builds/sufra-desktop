const { _electron: electron } = require('playwright-core')
const path = require('path')
const fs = require('fs')

const SHOTS = '/downloads/sufra-shots'
const USER_DATA = '/tmp/sufra-e2e'
const TMP = '/tmp/sufra-e2e-files'
const log = []
const say = (...a) => { const line = a.join(' '); console.log(line); log.push(line) }

async function main() {
  fs.rmSync(USER_DATA, { recursive: true, force: true })
  fs.rmSync(TMP, { recursive: true, force: true })
  fs.mkdirSync(SHOTS, { recursive: true })
  fs.mkdirSync(TMP, { recursive: true })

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
  await page.waitForTimeout(2000)

  const shot = async (name) => { await page.screenshot({ path: path.join(SHOTS, name) }) }
  const api = (method, payload) => page.evaluate(([m, p]) => window.sufra.call(m, p), [method, payload])

  // ---------- 1. guest orders at a table
  await page.evaluate(() => { window.location.hash = '#/t/sufra-t01' })
  await page.waitForTimeout(1200)
  const before = await api('orders.list', { tableId: 'tbl-01', page: 1, pageSize: 1 })
  say('STEP1 orders at T-01 before:', before.total)
  await page.click('.menu-item .add-btn')
  await page.waitForTimeout(300)
  await page.click('.menu-item:nth-child(3) .add-btn').catch(() => {})
  await page.waitForTimeout(300)
  await shot('20-guest-menu.png')
  await page.click('.cart-bar .btn')
  await page.waitForTimeout(600)
  await shot('21-guest-cart.png')
  await page.click('.sheet .btn-primary')
  await page.waitForTimeout(1200)
  const after = await api('orders.list', { tableId: 'tbl-01', page: 1, pageSize: 5 })
  say('STEP1 orders at T-01 after:', after.total, 'newest:', after.rows[0] && `${after.rows[0].code} ${after.rows[0].status} ${after.rows[0].total}`)
  await shot('22-guest-sent.png')

  // ---------- 2. kitchen advances the ticket
  await page.evaluate(() => { window.location.hash = '#/kitchen' })
  await page.waitForTimeout(1500)
  await shot('23-kitchen.png')
  const newTicket = await page.evaluate(() => {
    const cols = [...document.querySelectorAll('.kds-col')]
    const newCol = cols[0]
    const tickets = [...newCol.querySelectorAll('.ticket')]
    const t = tickets.find((el) => el.innerText.includes('T-01'))
    if (!t) return null
    const code = t.querySelector('.ticket-code').innerText
    t.querySelector('.ticket-actions .btn').click()
    return code
  })
  say('STEP2 advanced ticket:', newTicket)
  await page.waitForTimeout(1200)
  await shot('24-kitchen-after.png')
  const st = await api('orders.list', { tableId: 'tbl-01', page: 1, pageSize: 1 })
  say('STEP2 status now:', st.rows[0] && st.rows[0].status)

  // ---------- 3. cashier closes the table and gets an invoice
  const closed = await api('orders.closeTable', { tableId: 'tbl-01', paidWith: 'card' })
  say('STEP3 closeTable:', JSON.stringify(closed))
  await page.evaluate(() => { window.location.hash = '#/admin/invoices' })
  await page.waitForTimeout(1400)
  await shot('25-invoices.png')
  const invs = await api('invoices.list', { page: 1, pageSize: 3 })
  say('STEP3 newest invoice:', invs.rows[0] && `${invs.rows[0].number} ${invs.rows[0].total} ${invs.rows[0].tableLabel}`)

  // ---------- 4. day report reflects it
  await page.evaluate(() => { window.location.hash = '#/admin/reports' })
  await page.waitForTimeout(1500)
  await shot('26-reports.png')
  const rep = await api('reports.day', {})
  say('STEP4 report:', JSON.stringify({ orders: rep.summary.orders, revenue: rep.summary.revenue, expenses: rep.expenses, net: rep.net, invoices: rep.invoices.length }))

  // ---------- 5. export: full backup + orders JSON/CSV + menu CSV
  const bpath = path.join(TMP, 'backup.json')
  const jpath = path.join(TMP, 'orders.json')
  const cpath = path.join(TMP, 'orders.csv')
  const mpath = path.join(TMP, 'menu.csv')
  const sqlPath = path.join(TMP, 'snapshot.db')
  const b = await api('backup.export', { kind: 'backup', path: bpath })
  say('STEP5 backup:', JSON.stringify({ bytes: b.bytes, orders: b.counts.orders, items: b.counts.items }))
  const oj = await api('backup.export', { kind: 'orders-json', path: jpath })
  const oc = await api('backup.export', { kind: 'orders-csv', path: cpath })
  const mc = await api('backup.export', { kind: 'menu-csv', path: mpath })
  const sq = await api('backup.export', { kind: 'sqlite', path: sqlPath })
  say('STEP5 exports:', JSON.stringify({ ordersJsonRows: oj.rows, ordersCsvRows: oc.rows, menuCsvRows: mc.rows, sqliteBytes: sq.bytes }))

  const bundle = JSON.parse(fs.readFileSync(bpath, 'utf8'))
  say('STEP5 bundle check:', JSON.stringify({ format: bundle.format, version: bundle.version, tables: Object.keys(bundle.data).length, firstOrderLines: (bundle.data.order_lines || []).length }))
  const csv = fs.readFileSync(cpath, 'utf8')
  const csvLines = csv.trim().split('\r\n')
  say('STEP5 csv check:', JSON.stringify({ bom: csv.charCodeAt(0) === 0xfeff, header: csvLines[0].slice(1, 60), rows: csvLines.length - 1 }))
  const menuCsv = fs.readFileSync(mpath, 'utf8')
  say('STEP5 menu csv rows:', menuCsv.trim().split('\r\n').length - 1)

  // ---------- 6. mutate, then import the backup back
  const newItem = await api('menu.saveItem', { item: { nameAr: 'صنف تجربة', nameEn: 'Temp item', price: 99, categoryId: 'cat-mezze', available: 1, prep: 3 } })
  const afterAdd = await api('meta.info')
  say('STEP6 items after adding temp item:', afterAdd.counts.items, newItem.id)

  const inspect = await api('backup.inspect', { path: bpath })
  say('STEP6 inspect backup:', JSON.stringify({ ok: inspect.ok, errors: inspect.errors.length, counts: inspect.counts }))
  const applied = await api('backup.apply', { path: bpath })
  say('STEP6 import result:', JSON.stringify({ ok: applied.ok, errors: applied.errors, safety: !!applied.safetyPath }))
  const afterImport = await api('meta.info')
  say('STEP6 items after import:', afterImport.counts.items, 'orders:', afterImport.counts.orders, 'invoices:', afterImport.counts.invoices)
  const tempGone = await api('menu.items', { q: 'صنف تجربة', page: 1, pageSize: 5 })
  say('STEP6 temp item still there?', tempGone.total)

  // ---------- 7. a broken file must be refused and leave the db intact
  const badPath = path.join(TMP, 'broken.json')
  fs.writeFileSync(badPath, JSON.stringify({ format: 'sufra-backup', version: 1, data: { orders: [{ id: 'x' }], items: 'nope' } }))
  const badInspect = await api('backup.inspect', { path: badPath })
  say('STEP7 broken inspect:', JSON.stringify({ ok: badInspect.ok, firstErrors: (badInspect.errors || []).slice(0, 3) }))
  const badApply = await api('backup.apply', { path: badPath })
  const afterBad = await api('meta.info')
  say('STEP7 broken apply:', JSON.stringify({ ok: badApply.ok }), 'orders still:', afterBad.counts.orders, 'items still:', afterBad.counts.items)

  await page.evaluate(() => { window.location.hash = '#/admin/data' })
  await page.waitForTimeout(1500)
  await shot('27-data.png')

  // ---------- 8. print views
  await page.evaluate(() => { window.location.hash = '#/print/report' })
  await page.waitForTimeout(1200)
  await shot('28-print-report.png')
  await page.evaluate(() => { window.location.hash = '#/print/qr' })
  await page.waitForTimeout(1200)
  await shot('29-print-qr.png')

  say('ERRORS:', errors.length ? errors.join(' || ') : 'none')
  fs.writeFileSync('/tmp/e2e-flow.log', log.join('\n'))
  await app.close()
}
main().catch((e) => { console.error('FAILED', e); fs.writeFileSync('/tmp/e2e-flow.log', log.join('\n') + '\nFAILED ' + e.message); process.exit(1) })
