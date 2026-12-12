// Runs inside Electron's main process: node scripts/test-db.js via `electron scripts/test-db.js`
const { app } = require('electron')
const fs = require('fs')
const path = require('path')
const { openDatabase } = require('../electron/db/index')
const { seedIfEmpty } = require('../electron/db/seed')
const buildApi = require('../electron/db/queries')

app.whenReady().then(() => {
  const dbPath = process.env.SUFRA_TEST_DB || '/tmp/sufra-test.db'
  for (const f of [dbPath, dbPath + '-wal', dbPath + '-shm']) { try { fs.rmSync(f, { force: true }) } catch {} }
  const db = openDatabase(dbPath)
  const seeded = seedIfEmpty(db)
  const api = buildApi(db)
  const out = { seeded }
  out.info = api['meta.info']().counts
  out.journal = db.pragma('journal_mode', { simple: true })
  const dash = api['dashboard.today']()
  out.dashboard = { revenue: dash.summary.revenue, orders: dash.summary.orders, net: dash.net, ms: dash.queryMs, top: dash.topItems.length }
  const list = api['orders.list']({ page: 1, pageSize: 5 })
  out.orders = { total: list.total, first: list.rows[0] && list.rows[0].code, hasLines: list.rows[0] && list.rows[0].lineCount }
  const rep = api['reports.day']({})
  out.report = { orders: rep.summary.orders, expenses: rep.expenses, tables: rep.byTable.length, invoices: rep.invoices.length, byHour: rep.byHour.length }
  out.customers = api['customers.list']({ page: 1, pageSize: 3 }).rows.map((r) => `${r.name}:${r.orderCount}`)
  out.inventory = api['inventory.list']({ page: 1, pageSize: 2 }).totals
  out.staff = api['staff.list']({ page: 1, pageSize: 2 }).totals
  out.invoices = api['invoices.list']({ page: 1, pageSize: 2 }).sum
  out.expenses = api['expenses.list']({ page: 1, pageSize: 2 }).sum
  out.bench = api['perf.bench']()
  // flow: create order -> kitchen -> close table -> invoice
  const created = api['orders.create']({ tableId: 'tbl-01', guests: 2, lines: [{ itemId: 'it-kebab', nameAr: 'كباب', nameEn: 'Kebab', price: 220, qty: 2 }] })
  out.created = created
  api['orders.setStatus']({ id: created.id, status: 'preparing' })
  const closed = api['orders.closeTable']({ tableId: 'tbl-01', paidWith: 'card' })
  out.closed = closed
  out.afterClose = api['orders.list']({ status: 'closed', page: 1, pageSize: 1 }).total
  console.log('RESULT ' + JSON.stringify(out, null, 2))
  db.close()
  app.exit(0)
})
