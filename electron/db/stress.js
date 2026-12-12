'use strict'
const { mulberry32, ITEMS, CUSTOMERS } = require('./seed')

/**
 * Fill the database with a realistic multi-month history so the app can be
 * checked against "thousands of records". One transaction, prepared statements.
 */
function seedStress(db, { orders: target = 50000, months = 18, startSeq = 2000 } = {}) {
  const rand = mulberry32(99117)
  const tables = db.prepare('SELECT id FROM dining_tables').all().map((r) => r.id)
  const customers = db.prepare('SELECT id FROM customers').all().map((r) => r.id)
  const settings = db.prepare('SELECT tax_rate, service_rate FROM settings WHERE id = 1').get()
  const grill = ITEMS.filter((i) => i.categoryId === 'cat-grill' || i.categoryId === 'cat-main')
  const sides = ITEMS.filter((i) => i.categoryId === 'cat-mezze')
  const drinks = ITEMS.filter((i) => i.categoryId === 'cat-drink' || i.categoryId === 'cat-coffee')
  const sweets = ITEMS.filter((i) => i.categoryId === 'cat-sweet')

  const now = Date.now()
  const span = months * 30 * 86400000
  const insOrder = db.prepare(
    `INSERT INTO orders (id, code, table_id, customer_id, status, guests, note, subtotal, tax, service, total, paid_with, created_at, updated_at, closed_at)
     VALUES (?, ?, ?, ?, 'closed', ?, '', ?, ?, ?, ?, ?, ?, ?, ?)`
  )
  const insLine = db.prepare(
    'INSERT INTO order_lines (order_id, item_id, name_ar, name_en, price, qty, note) VALUES (?, ?, ?, ?, ?, ?, ?)'
  )
  const insInvoice = db.prepare(
    `INSERT INTO invoices (id, number, order_id, table_label, customer_name, subtotal, tax, service, total, status, paid_with, issued_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?)`
  )
  const pickFrom = (arr, n) => {
    const out = []
    for (let i = 0; i < n; i++) out.push(arr[Math.floor(rand() * arr.length)])
    return out
  }

  const run = db.transaction(() => {
    for (let i = 0; i < target; i++) {
      const at = now - Math.floor(rand() * span)
      const lines = [
        ...pickFrom(sides, 1 + Math.floor(rand() * 2)),
        ...pickFrom(grill, 1 + Math.floor(rand() * 2)),
        ...(rand() > 0.6 ? pickFrom(sweets, 1) : []),
        ...pickFrom(drinks, 1 + Math.floor(rand() * 2))
      ]
      let subtotal = 0
      const prepared = lines.map((it) => {
        const qty = 1 + Math.floor(rand() * 2)
        subtotal += it.price * qty
        return { it, qty }
      })
      const tax = Math.round(subtotal * settings.tax_rate * 100) / 100
      const service = Math.round(subtotal * settings.service_rate * 100) / 100
      const total = Math.round((subtotal + tax + service) * 100) / 100
      const id = `ord-stress-${i}`
      const seq = startSeq + i
      const closedAt = Math.min(at + (35 + Math.floor(rand() * 40)) * 60000, now - 60000)
      const tableId = tables[Math.floor(rand() * tables.length)]
      const customerId = rand() > 0.55 ? customers[Math.floor(rand() * customers.length)] : null
      insOrder.run(id, `#${seq}`, tableId, customerId, 2 + Math.floor(rand() * 4), subtotal, tax, service, total,
        rand() > 0.7 ? 'card' : 'cash', at, closedAt, closedAt)
      for (const { it, qty } of prepared) insLine.run(id, it.id, it.nameAr, it.nameEn, it.price, qty, '')
      if (i % 3 === 0) {
        insInvoice.run(`inv-stress-${i}`, `INV-${100000 + i}`, id, '', 'عميل نقدي', subtotal, tax, service, total,
          rand() > 0.7 ? 'card' : 'cash', closedAt)
      }
    }
  })
  const t0 = Date.now()
  run()
  const ms = Date.now() - t0
  const counts = {
    orders: db.prepare('SELECT COUNT(*) AS n FROM orders').get().n,
    lines: db.prepare('SELECT COUNT(*) AS n FROM order_lines').get().n,
    invoices: db.prepare('SELECT COUNT(*) AS n FROM invoices').get().n
  }
  return { inserted: target, ms, counts }
}

module.exports = { seedStress }
