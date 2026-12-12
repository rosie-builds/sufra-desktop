'use strict'
const { cam, camAll } = require('./index')

const DAY = 86400000
const nowMs = () => Date.now()
const uid = (p) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

function dayBounds(ms) {
  const d = new Date(ms)
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  return { start, end: start + DAY }
}

function pageArgs(p = {}) {
  const page = Math.max(1, parseInt(p.page, 10) || 1)
  const pageSize = Math.min(500, Math.max(1, parseInt(p.pageSize, 10) || 50))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

function like(q) {
  return `%${String(q).trim().replace(/[%_]/g, (m) => '\\' + m)}%`
}

module.exports = function buildApi(db) {
  const getSettingsRaw = () => db.prepare('SELECT * FROM settings WHERE id = 1').get()
  const getSettings = () => cam(getSettingsRaw())

  const api = {}

  /* ------------------------------------------------------------------ meta */
  api['meta.info'] = () => {
    const s = getSettingsRaw()
    const one = (sql) => db.prepare(sql).get().n
    const file = db.prepare('PRAGMA page_count').get().page_count * db.prepare('PRAGMA page_size').get().page_size
    return {
      version: require('../../package.json').version,
      dbPath: db.name,
      dbBytes: file,
      journalMode: db.pragma('journal_mode', { simple: true }),
      counts: {
        orders: one('SELECT COUNT(*) AS n FROM orders'),
        archived: one('SELECT COUNT(*) AS n FROM orders_archive'),
        orderLines: one('SELECT COUNT(*) AS n FROM order_lines'),
        items: one('SELECT COUNT(*) AS n FROM items'),
        tables: one('SELECT COUNT(*) AS n FROM dining_tables'),
        customers: one('SELECT COUNT(*) AS n FROM customers'),
        invoices: one('SELECT COUNT(*) AS n FROM invoices'),
        expenses: one('SELECT COUNT(*) AS n FROM expenses'),
        inventory: one('SELECT COUNT(*) AS n FROM inventory'),
        staff: one('SELECT COUNT(*) AS n FROM staff'),
        suppliers: one('SELECT COUNT(*) AS n FROM suppliers')
      },
      archiveAfterDays: s.archive_after_days,
      settings: cam(s)
    }
  }

  /* -------------------------------------------------------------- settings */
  api['settings.get'] = () => getSettings()
  api['settings.save'] = (patch = {}) => {
    const cur = getSettings()
    const next = { ...cur, ...patch }
    db.prepare(
      `UPDATE settings SET name_ar=@nameAr, name_en=@nameEn, tagline_ar=@taglineAr, tagline_en=@taglineEn,
        phone=@phone, address_ar=@addressAr, address_en=@addressEn, currency=@currency, symbol=@symbol,
        tax_rate=@taxRate, service_rate=@serviceRate, open_hour=@openHour, close_hour=@closeHour,
        archive_after_days=@archiveAfterDays, public_base_url=@publicBaseUrl, updated_at=@updatedAt WHERE id=1`
    ).run({
      nameAr: next.nameAr, nameEn: next.nameEn, taglineAr: next.taglineAr, taglineEn: next.taglineEn,
      phone: next.phone, addressAr: next.addressAr, addressEn: next.addressEn, currency: next.currency,
      symbol: next.symbol, taxRate: Number(next.taxRate) || 0, serviceRate: Number(next.serviceRate) || 0,
      openHour: Number(next.openHour) || 0, closeHour: Number(next.closeHour) || 0,
      archiveAfterDays: Number(next.archiveAfterDays) || 90, publicBaseUrl: next.publicBaseUrl || '',
      updatedAt: nowMs()
    })
    return getSettings()
  }

  /* ------------------------------------------------------------------ menu */
  api['menu.categories'] = () => camAll(db.prepare('SELECT * FROM categories ORDER BY sort, name_ar').all())

  api['menu.items'] = (p = {}) => {
    const { page, pageSize, offset } = pageArgs(p)
    const where = []
    const args = []
    if (p.categoryId) { where.push('i.category_id = ?'); args.push(p.categoryId) }
    if (p.q) { where.push("(i.name_ar LIKE ? ESCAPE '\\' OR i.name_en LIKE ? ESCAPE '\\')"); args.push(like(p.q), like(p.q)) }
    if (p.availableOnly) where.push('i.available = 1')
    const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const total = db.prepare(`SELECT COUNT(*) AS n FROM items i ${w}`).get(...args).n
    const rows = db.prepare(
      `SELECT i.*, c.name_ar AS category_name_ar, c.name_en AS category_name_en
         FROM items i LEFT JOIN categories c ON c.id = i.category_id ${w}
        ORDER BY c.sort, i.name_ar LIMIT ? OFFSET ?`
    ).all(...args, pageSize, offset)
    return { rows: camAll(rows), total, page, pageSize }
  }

  api['menu.all'] = () => ({
    categories: camAll(db.prepare('SELECT * FROM categories ORDER BY sort, name_ar').all()),
    items: camAll(db.prepare('SELECT * FROM items ORDER BY name_ar').all())
  })

  api['menu.saveItem'] = (p = {}) => {
    const it = p.item || {}
    const id = it.id || uid('it')
    db.prepare(
      `INSERT INTO items (id, category_id, name_ar, name_en, desc_ar, desc_en, price, available, popular, prep)
       VALUES (@id, @categoryId, @nameAr, @nameEn, @descAr, @descEn, @price, @available, @popular, @prep)
       ON CONFLICT(id) DO UPDATE SET category_id=@categoryId, name_ar=@nameAr, name_en=@nameEn, desc_ar=@descAr,
         desc_en=@descEn, price=@price, available=@available, popular=@popular, prep=@prep`
    ).run({
      id, categoryId: it.categoryId || null, nameAr: it.nameAr || '', nameEn: it.nameEn || '',
      descAr: it.descAr || '', descEn: it.descEn || '', price: Number(it.price) || 0,
      available: it.available ? 1 : 0, popular: it.popular ? 1 : 0, prep: Number(it.prep) || 5
    })
    return { id }
  }
  api['menu.deleteItem'] = (p) => { db.prepare('DELETE FROM items WHERE id = ?').run(p.id); return { ok: true } }
  api['menu.toggleAvailable'] = (p) => {
    db.prepare('UPDATE items SET available = ? WHERE id = ?').run(p.available ? 1 : 0, p.id)
    return { ok: true }
  }
  api['menu.saveCategory'] = (p = {}) => {
    const c = p.category || {}
    const id = c.id || uid('cat')
    db.prepare(
      `INSERT INTO categories (id, name_ar, name_en, sort, active) VALUES (@id, @nameAr, @nameEn, @sort, @active)
       ON CONFLICT(id) DO UPDATE SET name_ar=@nameAr, name_en=@nameEn, sort=@sort, active=@active`
    ).run({ id, nameAr: c.nameAr || '', nameEn: c.nameEn || '', sort: Number(c.sort) || 0, active: c.active ? 1 : 0 })
    return { id }
  }
  api['menu.deleteCategory'] = (p) => { db.prepare('DELETE FROM categories WHERE id = ?').run(p.id); return { ok: true } }

  /* ---------------------------------------------------------------- tables */
  api['tables.list'] = () => camAll(db.prepare('SELECT * FROM dining_tables ORDER BY label').all())
  api['tables.byToken'] = (p) => cam(db.prepare('SELECT * FROM dining_tables WHERE token = ?').get(p.token))
  api['tables.save'] = (p = {}) => {
    const t = p.table || {}
    const id = t.id || uid('tbl')
    db.prepare(
      `INSERT INTO dining_tables (id, label, zone_ar, zone_en, seats, token, status)
       VALUES (@id, @label, @zoneAr, @zoneEn, @seats, @token, @status)
       ON CONFLICT(id) DO UPDATE SET label=@label, zone_ar=@zoneAr, zone_en=@zoneEn, seats=@seats, token=@token, status=@status`
    ).run({
      id, label: t.label || '', zoneAr: t.zoneAr || '', zoneEn: t.zoneEn || '',
      seats: Number(t.seats) || 2, token: t.token || uid('sufra'), status: t.status || 'free'
    })
    return { id }
  }
  api['tables.delete'] = (p) => { db.prepare('DELETE FROM dining_tables WHERE id = ?').run(p.id); return { ok: true } }
  api['tables.rotateToken'] = (p) => {
    const token = uid('sufra')
    db.prepare('UPDATE dining_tables SET token = ? WHERE id = ?').run(token, p.id)
    return { token }
  }

  /* ---------------------------------------------------------------- orders */
  const ORDER_COLS = `o.id, o.code, o.table_id, o.customer_id, o.status, o.guests, o.note, o.subtotal, o.tax,
    o.service, o.total, o.paid_with, o.created_at, o.updated_at, o.closed_at,
    t.label AS table_label, c.name AS customer_name, c.phone AS customer_phone`

  api['orders.list'] = (p = {}) => {
    const { page, pageSize, offset } = pageArgs(p)
    const where = []
    const args = []
    if (p.status && p.status !== 'all') { where.push('o.status = ?'); args.push(p.status) }
    if (p.open) where.push("o.status <> 'closed'")
    if (p.tableId) { where.push('o.table_id = ?'); args.push(p.tableId) }
    if (p.customerId) { where.push('o.customer_id = ?'); args.push(p.customerId) }
    if (p.from) { where.push('o.created_at >= ?'); args.push(Number(p.from)) }
    if (p.to) { where.push('o.created_at < ?'); args.push(Number(p.to)) }
    if (p.q) {
      where.push("(o.code LIKE ? ESCAPE '\\' OR o.id LIKE ? ESCAPE '\\' OR t.label LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\' OR c.phone LIKE ? ESCAPE '\\')")
      const l = like(p.q); args.push(l, l, l, l, l)
    }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const total = db.prepare(
      `SELECT COUNT(*) AS n FROM orders o LEFT JOIN dining_tables t ON t.id = o.table_id
        LEFT JOIN customers c ON c.id = o.customer_id ${w}`
    ).get(...args).n
    const rows = db.prepare(
      `SELECT ${ORDER_COLS},
        (SELECT COUNT(*) FROM order_lines l WHERE l.order_id = o.id) AS line_count,
        (SELECT SUM(l.qty) FROM order_lines l WHERE l.order_id = o.id) AS item_count
       FROM orders o LEFT JOIN dining_tables t ON t.id = o.table_id
       LEFT JOIN customers c ON c.id = o.customer_id ${w}
       ORDER BY o.created_at DESC LIMIT ? OFFSET ?`
    ).all(...args, pageSize, offset)
    return { rows: camAll(rows), total, page, pageSize }
  }

  api['orders.get'] = (p) => {
    const o = db.prepare(
      `SELECT ${ORDER_COLS} FROM orders o LEFT JOIN dining_tables t ON t.id = o.table_id
        LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?`
    ).get(p.id)
    if (!o) {
      const a = db.prepare(`SELECT * FROM orders_archive WHERE id = ?`).get(p.id)
      if (!a) return null
      const lines = db.prepare('SELECT * FROM order_lines_archive WHERE order_id = ?').all(p.id)
      return { ...cam(a), lines: camAll(lines), archived: true }
    }
    const lines = db.prepare('SELECT * FROM order_lines WHERE order_id = ? ORDER BY id').all(p.id)
    return { ...cam(o), lines: camAll(lines), archived: false }
  }

  api['orders.live'] = () => {
    const rows = db.prepare(
      `SELECT ${ORDER_COLS} FROM orders o LEFT JOIN dining_tables t ON t.id = o.table_id
        LEFT JOIN customers c ON c.id = o.customer_id
        WHERE o.status <> 'closed' ORDER BY o.created_at ASC`
    ).all()
    const orders = camAll(rows)
    if (!orders.length) return []
    const ids = orders.map((o) => o.id)
    const lines = db.prepare(
      `SELECT * FROM order_lines WHERE order_id IN (${ids.map(() => '?').join(',')}) ORDER BY id`
    ).all(...ids)
    const byOrder = new Map(orders.map((o) => [o.id, o]))
    for (const l of camAll(lines)) {
      const o = byOrder.get(l.orderId)
      if (o) (o.lines = o.lines || []).push(l)
    }
    return orders
  }

  api['orders.openForTable'] = (p) => camAll(db.prepare(
    `SELECT * FROM orders WHERE table_id = ? AND status <> 'closed' ORDER BY created_at ASC`
  ).all(p.tableId))

  api['orders.create'] = (p = {}) => {
    const settings = getSettings()
    const lines = (p.lines || []).filter((l) => l && l.qty > 0)
    if (!lines.length) throw new Error('الطلب فاضي — ضيف صنف واحد على الأقل')
    const subtotal = lines.reduce((s, l) => s + Number(l.price) * Number(l.qty), 0)
    const tax = Math.round(subtotal * settings.taxRate * 100) / 100
    const service = Math.round(subtotal * settings.serviceRate * 100) / 100
    const total = Math.round((subtotal + tax + service) * 100) / 100
    const now = nowMs()
    const id = uid('ord')
    const seq = db.prepare('SELECT COALESCE(MAX(rowid), 0) AS n FROM orders').get().n
    const code = `#${1000 + seq + 1}`
    const run = db.transaction(() => {
      db.prepare(
        `INSERT INTO orders (id, code, table_id, customer_id, status, guests, note, subtotal, tax, service, total, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, code, p.tableId || null, p.customerId || null, Number(p.guests) || 2, p.note || '',
        subtotal, tax, service, total, now, now)
      const ins = db.prepare(
        'INSERT INTO order_lines (order_id, item_id, name_ar, name_en, price, qty, note) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      for (const l of lines) ins.run(id, l.itemId || null, l.nameAr || '', l.nameEn || '', Number(l.price) || 0, Number(l.qty) || 1, l.note || '')
      if (p.tableId) db.prepare("UPDATE dining_tables SET status = 'occupied' WHERE id = ?").run(p.tableId)
    })
    run()
    return { id, code, subtotal, tax, service, total }
  }

  api['orders.setStatus'] = (p) => {
    const now = nowMs()
    db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(p.status, now, p.id)
    return { ok: true }
  }

  api['orders.closeTable'] = (p = {}) => {
    const now = nowMs()
    const open = db.prepare("SELECT * FROM orders WHERE table_id = ? AND status <> 'closed'").all(p.tableId)
    if (!open.length) return { closed: 0 }
    const run = db.transaction(() => {
      const subtotal = open.reduce((s, o) => s + o.subtotal, 0)
      const tax = open.reduce((s, o) => s + o.tax, 0)
      const service = open.reduce((s, o) => s + o.service, 0)
      const total = Math.round((subtotal + tax + service) * 100) / 100
      const tbl = db.prepare('SELECT * FROM dining_tables WHERE id = ?').get(p.tableId)
      const cus = p.customerId ? db.prepare('SELECT * FROM customers WHERE id = ?').get(p.customerId) : null
      const upd = db.prepare("UPDATE orders SET status = 'closed', closed_at = ?, updated_at = ?, paid_with = ?, customer_id = COALESCE(?, customer_id) WHERE id = ?")
      for (const o of open) upd.run(now, now, p.paidWith || 'cash', p.customerId || null, o.id)
      db.prepare("UPDATE dining_tables SET status = 'free' WHERE id = ?").run(p.tableId)
      db.prepare("UPDATE staff_calls SET status = 'done', done_at = ? WHERE table_id = ? AND status = 'open'").run(now, p.tableId)
      const n = db.prepare('SELECT COUNT(*) AS n FROM invoices').get().n
      const invId = uid('inv')
      db.prepare(
        `INSERT INTO invoices (id, number, order_id, table_label, customer_name, subtotal, tax, service, total, status, paid_with, issued_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?)`
      ).run(invId, `INV-${1000 + n + 1}`, open.map((o) => o.id).join(','),
        tbl ? tbl.label : '', cus ? cus.name : 'عميل نقدي', subtotal, tax, service, total, p.paidWith || 'cash', now)
      return { invoiceId: invId, total }
    })
    const res = run()
    return { closed: open.length, ...res }
  }

  /* ----------------------------------------------------------------- calls */
  api['calls.open'] = () => camAll(db.prepare(
    `SELECT c.*, t.label AS table_label FROM staff_calls c LEFT JOIN dining_tables t ON t.id = c.table_id
      WHERE c.status = 'open' ORDER BY c.created_at ASC`
  ).all())
  api['calls.create'] = (p = {}) => {
    const id = uid('call')
    db.prepare("INSERT INTO staff_calls (id, table_id, type, status, created_at) VALUES (?, ?, ?, 'open', ?)")
      .run(id, p.tableId, p.type || 'waiter', nowMs())
    return { id }
  }
  api['calls.resolve'] = (p) => {
    db.prepare("UPDATE staff_calls SET status = 'done', done_at = ? WHERE id = ?").run(nowMs(), p.id)
    return { ok: true }
  }

  /* ------------------------------------------------------------- dashboard */
  // Reports read live + archived tickets. Each branch is filtered by its own
  // closed_at index before the union, so a big archive never slows a day report.
  const RANGE_CTE = `
    WITH ord AS (
      SELECT id, guests, total, subtotal, tax, service, closed_at FROM orders
        WHERE status = 'closed' AND closed_at >= @from AND closed_at < @to
      UNION ALL
      SELECT id, guests, total, subtotal, tax, service, closed_at FROM orders_archive
        WHERE status = 'closed' AND closed_at >= @from AND closed_at < @to
    ),
    ln AS (
      SELECT l.order_id, l.name_ar, l.name_en, l.price, l.qty, l.item_id
        FROM order_lines l JOIN ord ON ord.id = l.order_id
      UNION ALL
      SELECT l.order_id, l.name_ar, l.name_en, l.price, l.qty, l.item_id
        FROM order_lines_archive l JOIN ord ON ord.id = l.order_id
    )`

  function rangeSummary(from, to) {
    return cam(db.prepare(
      `${RANGE_CTE}
       SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue, COALESCE(SUM(subtotal), 0) AS subtotal,
              COALESCE(SUM(tax), 0) AS tax, COALESCE(SUM(service), 0) AS service, COALESCE(SUM(guests), 0) AS guests
         FROM ord`
    ).get({ from, to }))
  }

  function topItems(from, to, limit = 6) {
    return camAll(db.prepare(
      `${RANGE_CTE}
       SELECT name_ar, name_en, SUM(qty) AS qty, SUM(price * qty) AS total
         FROM ln GROUP BY name_ar ORDER BY qty DESC LIMIT @limit`
    ).all({ from, to, limit }))
  }

  function byHour(from, to) {
    return camAll(db.prepare(
      `${RANGE_CTE}
       SELECT CAST(strftime('%H', closed_at / 1000, 'unixepoch', 'localtime') AS INTEGER) AS hour,
              COUNT(*) AS orders, COALESCE(SUM(total), 0) AS total
         FROM ord GROUP BY hour ORDER BY hour`
    ).all({ from, to }))
  }

  function byCategory(from, to) {
    return camAll(db.prepare(
      `${RANGE_CTE}
       SELECT COALESCE(c.name_ar, 'أخرى') AS name_ar, COALESCE(c.name_en, 'Other') AS name_en,
              SUM(ln.qty) AS qty, SUM(ln.price * ln.qty) AS total
         FROM ln LEFT JOIN items i ON i.id = ln.item_id
         LEFT JOIN categories c ON c.id = i.category_id
        GROUP BY c.id ORDER BY total DESC`
    ).all({ from, to }))
  }

  api['dashboard.today'] = () => {
    const t0 = Date.now()
    const { start, end } = dayBounds(nowMs())
    const summary = rangeSummary(start, end)
    const expenses = cam(db.prepare(
      'SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS n FROM expenses WHERE spent_at >= ? AND spent_at < ?'
    ).get(start, end))
    const live = cam(db.prepare(
      `SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS value FROM orders WHERE status <> 'closed'`
    ).get())
    const calls = db.prepare("SELECT COUNT(*) AS n FROM staff_calls WHERE status = 'open'").get().n
    const tables = cam(db.prepare(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN status <> 'free' THEN 1 ELSE 0 END) AS occupied FROM dining_tables`
    ).get())
    const lowStock = db.prepare('SELECT COUNT(*) AS n FROM inventory WHERE stock <= min_stock').get().n
    const top = topItems(start, end, 6)
    const hours = byHour(start, end)
    const cats = byCategory(start, end)
    const recent = camAll(db.prepare(
      `SELECT o.id, o.code, o.total, o.status, o.created_at, t.label AS table_label
         FROM orders o LEFT JOIN dining_tables t ON t.id = o.table_id
        ORDER BY o.created_at DESC LIMIT 8`
    ).all())
    const avg = summary.orders ? summary.revenue / summary.orders : 0
    const elapsed = Date.now() - t0
    return {
      date: start,
      summary: { ...summary, avgTicket: avg },
      expenses: expenses.total,
      expensesCount: expenses.n,
      net: summary.revenue - expenses.total,
      live,
      calls,
      tables,
      lowStock,
      topItems: top,
      byHour: hours,
      byCategory: cats,
      recent,
      queryMs: elapsed
    }
  }

  api['reports.day'] = (p = {}) => {
    const base = p.date ? new Date(p.date) : new Date()
    const start = new Date(base.getFullYear(), base.getMonth(), base.getDate()).getTime()
    const end = start + DAY
    const summary = rangeSummary(start, end)
    const expenses = cam(db.prepare(
      `SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS n FROM expenses WHERE spent_at >= ? AND spent_at < ?`
    ).get(start, end))
    const expensesByCat = camAll(db.prepare(
      `SELECT category, COUNT(*) AS n, SUM(amount) AS total FROM expenses
        WHERE spent_at >= ? AND spent_at < ? GROUP BY category ORDER BY total DESC`
    ).all(start, end))
    const byTable = camAll(db.prepare(
      `${RANGE_CTE}
       SELECT COALESCE(t.label, '—') AS label, COUNT(*) AS orders, SUM(ord.total) AS total, SUM(ord.guests) AS guests
         FROM ord LEFT JOIN orders o ON o.id = ord.id
         LEFT JOIN dining_tables t ON t.id = o.table_id
        GROUP BY t.label ORDER BY total DESC`
    ).all({ from: start, to: end }))
    const invoices = camAll(db.prepare(
      'SELECT * FROM invoices WHERE issued_at >= ? AND issued_at < ? ORDER BY issued_at DESC LIMIT 200'
    ).all(start, end))
    return {
      dayKey: `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`,
      start, end, summary, expenses: expenses.total, expensesCount: expenses.n,
      net: summary.revenue - expenses.total,
      byHour: byHour(start, end), byCategory: byCategory(start, end),
      topItems: topItems(start, end, 10), byTable, expensesByCat, invoices
    }
  }

  api['reports.range'] = (p = {}) => {
    const from = Number(p.from)
    const to = Number(p.to)
    const days = camAll(db.prepare(
      `WITH ord AS (
         SELECT total, guests, closed_at FROM orders WHERE status='closed' AND closed_at >= @from AND closed_at < @to
         UNION ALL
         SELECT total, guests, closed_at FROM orders_archive WHERE status='closed' AND closed_at >= @from AND closed_at < @to
       )
       SELECT date(closed_at / 1000, 'unixepoch', 'localtime') AS day, COUNT(*) AS orders,
              COALESCE(SUM(total), 0) AS revenue, COALESCE(SUM(guests), 0) AS guests
         FROM ord GROUP BY day ORDER BY day DESC LIMIT 400`
    ).all({ from, to }))
    const spend = camAll(db.prepare(
      `SELECT date(spent_at / 1000, 'unixepoch', 'localtime') AS day, COALESCE(SUM(amount), 0) AS expenses
         FROM expenses WHERE spent_at >= ? AND spent_at < ? GROUP BY day`
    ).all(from, to))
    const spendMap = new Map(spend.map((s2) => [s2.day, s2.expenses]))
    return days.map((d) => ({ ...d, expenses: spendMap.get(d.day) || 0, net: d.revenue - (spendMap.get(d.day) || 0) }))
  }

  /* ------------------------------------------------------------- customers */
  api['customers.list'] = (p = {}) => {
    const { page, pageSize, offset } = pageArgs(p)
    const where = []
    const args = []
    if (p.q) { where.push("(name LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\')"); args.push(like(p.q), like(p.q)) }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const total = db.prepare(`SELECT COUNT(*) AS n FROM customers ${w}`).get(...args).n
    const rows = db.prepare(
      `SELECT c.*, COALESCE(agg.n, 0) AS order_count, COALESCE(agg.spend, 0) AS spend, agg.last_at AS last_order_at
         FROM customers c
         LEFT JOIN (
           SELECT customer_id, COUNT(*) AS n,
                  SUM(CASE WHEN status = 'closed' THEN total ELSE 0 END) AS spend,
                  MAX(created_at) AS last_at
             FROM (
               SELECT customer_id, status, total, created_at FROM orders WHERE customer_id IS NOT NULL
               UNION ALL
               SELECT customer_id, status, total, created_at FROM orders_archive WHERE customer_id IS NOT NULL
             ) GROUP BY customer_id
         ) agg ON agg.customer_id = c.id ${w}
        ORDER BY (agg.last_at IS NULL), agg.last_at DESC, c.name LIMIT ? OFFSET ?`
    ).all(...args, pageSize, offset)
    return { rows: camAll(rows), total, page, pageSize }
  }

  api['customers.get'] = (p) => {
    const customer = cam(db.prepare('SELECT * FROM customers WHERE id = ?').get(p.id))
    if (!customer) return null
    const orders = camAll(db.prepare(
      `SELECT o.id, o.code, o.status, o.total, o.guests, o.created_at, o.closed_at, t.label AS table_label
         FROM (SELECT * FROM orders WHERE customer_id = @id
               UNION ALL SELECT * FROM orders_archive WHERE customer_id = @id) o
         LEFT JOIN dining_tables t ON t.id = o.table_id
        ORDER BY o.created_at DESC LIMIT 100`
    ).all({ id: p.id }))
    const stats = cam(db.prepare(
      `SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS spend, COALESCE(AVG(total), 0) AS avg_ticket
         FROM (SELECT status, total FROM orders WHERE customer_id = @id
               UNION ALL SELECT status, total FROM orders_archive WHERE customer_id = @id)
        WHERE status = 'closed'`
    ).get({ id: p.id }))
    return { customer, orders, stats }
  }

  api['customers.save'] = (p = {}) => {
    const c = p.customer || {}
    const id = c.id || uid('cus')
    db.prepare(
      `INSERT INTO customers (id, name, phone, notes, created_at) VALUES (@id, @name, @phone, @notes, @createdAt)
       ON CONFLICT(id) DO UPDATE SET name=@name, phone=@phone, notes=@notes`
    ).run({ id, name: c.name || '', phone: c.phone || '', notes: c.notes || '', createdAt: c.createdAt || nowMs() })
    return { id }
  }
  api['customers.delete'] = (p) => { db.prepare('DELETE FROM customers WHERE id = ?').run(p.id); return { ok: true } }

  /* ------------------------------------------------------------- suppliers */
  api['suppliers.list'] = (p = {}) => {
    const { page, pageSize, offset } = pageArgs(p)
    const where = []
    const args = []
    if (p.q) { where.push("(s.name LIKE ? ESCAPE '\\' OR s.phone LIKE ? ESCAPE '\\' OR s.category LIKE ? ESCAPE '\\')"); const l = like(p.q); args.push(l, l, l) }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const total = db.prepare(`SELECT COUNT(*) AS n FROM suppliers s ${w}`).get(...args).n
    const rows = db.prepare(
      `SELECT s.*,
        (SELECT COUNT(*) FROM inventory i WHERE i.supplier_id = s.id) AS item_count,
        (SELECT COALESCE(SUM(amount), 0) FROM expenses e WHERE e.supplier_id = s.id) AS spend
       FROM suppliers s ${w} ORDER BY s.name LIMIT ? OFFSET ?`
    ).all(...args, pageSize, offset)
    return { rows: camAll(rows), total, page, pageSize }
  }
  api['suppliers.save'] = (p = {}) => {
    const s = p.supplier || {}
    const id = s.id || uid('sup')
    db.prepare(
      `INSERT INTO suppliers (id, name, phone, category, notes, created_at) VALUES (@id, @name, @phone, @category, @notes, @createdAt)
       ON CONFLICT(id) DO UPDATE SET name=@name, phone=@phone, category=@category, notes=@notes`
    ).run({ id, name: s.name || '', phone: s.phone || '', category: s.category || '', notes: s.notes || '', createdAt: s.createdAt || nowMs() })
    return { id }
  }
  api['suppliers.delete'] = (p) => { db.prepare('DELETE FROM suppliers WHERE id = ?').run(p.id); return { ok: true } }

  /* ------------------------------------------------------------- inventory */
  api['inventory.list'] = (p = {}) => {
    const { page, pageSize, offset } = pageArgs(p)
    const where = []
    const args = []
    if (p.q) { where.push("(i.name LIKE ? ESCAPE '\\')"); args.push(like(p.q)) }
    if (p.lowOnly) where.push('i.stock <= i.min_stock')
    if (p.supplierId) { where.push('i.supplier_id = ?'); args.push(p.supplierId) }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const total = db.prepare(`SELECT COUNT(*) AS n FROM inventory i ${w}`).get(...args).n
    const rows = db.prepare(
      `SELECT i.*, s.name AS supplier_name, (i.stock * i.cost) AS stock_value
         FROM inventory i LEFT JOIN suppliers s ON s.id = i.supplier_id ${w}
        ORDER BY (i.stock <= i.min_stock) DESC, i.name LIMIT ? OFFSET ?`
    ).all(...args, pageSize, offset)
    const totals = cam(db.prepare(
      `SELECT COUNT(*) AS items, COALESCE(SUM(stock * cost), 0) AS value,
              SUM(CASE WHEN stock <= min_stock THEN 1 ELSE 0 END) AS low FROM inventory`
    ).get())
    return { rows: camAll(rows), total, page, pageSize, totals }
  }
  api['inventory.save'] = (p = {}) => {
    const i = p.item || {}
    const id = i.id || uid('inv')
    db.prepare(
      `INSERT INTO inventory (id, name, unit, stock, min_stock, cost, supplier_id, updated_at)
       VALUES (@id, @name, @unit, @stock, @minStock, @cost, @supplierId, @updatedAt)
       ON CONFLICT(id) DO UPDATE SET name=@name, unit=@unit, stock=@stock, min_stock=@minStock, cost=@cost,
         supplier_id=@supplierId, updated_at=@updatedAt`
    ).run({
      id, name: i.name || '', unit: i.unit || 'كجم', stock: Number(i.stock) || 0,
      minStock: Number(i.minStock) || 0, cost: Number(i.cost) || 0, supplierId: i.supplierId || null, updatedAt: nowMs()
    })
    return { id }
  }
  api['inventory.adjust'] = (p = {}) => {
    const delta = Number(p.delta) || 0
    const run = db.transaction(() => {
      db.prepare('UPDATE inventory SET stock = stock + ?, updated_at = ? WHERE id = ?').run(delta, nowMs(), p.id)
      db.prepare('INSERT INTO stock_moves (item_id, delta, reason, created_at) VALUES (?, ?, ?, ?)')
        .run(p.id, delta, p.reason || '', nowMs())
      return cam(db.prepare('SELECT * FROM inventory WHERE id = ?').get(p.id))
    })
    return run()
  }
  api['inventory.moves'] = (p) => camAll(db.prepare(
    'SELECT * FROM stock_moves WHERE item_id = ? ORDER BY created_at DESC LIMIT 50'
  ).all(p.id))
  api['inventory.delete'] = (p) => { db.prepare('DELETE FROM inventory WHERE id = ?').run(p.id); return { ok: true } }

  /* ----------------------------------------------------------------- staff */
  api['staff.list'] = (p = {}) => {
    const { page, pageSize, offset } = pageArgs(p)
    const where = []
    const args = []
    if (p.q) { where.push("(name LIKE ? ESCAPE '\\' OR role LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\')"); const l = like(p.q); args.push(l, l, l) }
    if (p.activeOnly) where.push('active = 1')
    const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const total = db.prepare(`SELECT COUNT(*) AS n FROM staff ${w}`).get(...args).n
    const rows = db.prepare(`SELECT * FROM staff ${w} ORDER BY active DESC, name LIMIT ? OFFSET ?`).all(...args, pageSize, offset)
    const totals = cam(db.prepare(
      'SELECT COUNT(*) AS people, SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) AS active, COALESCE(SUM(CASE WHEN active = 1 THEN salary ELSE 0 END), 0) AS payroll FROM staff'
    ).get())
    return { rows: camAll(rows), total, page, pageSize, totals }
  }
  api['staff.save'] = (p = {}) => {
    const s = p.staff || {}
    const id = s.id || uid('stf')
    db.prepare(
      `INSERT INTO staff (id, name, role, phone, salary, shift, active) VALUES (@id, @name, @role, @phone, @salary, @shift, @active)
       ON CONFLICT(id) DO UPDATE SET name=@name, role=@role, phone=@phone, salary=@salary, shift=@shift, active=@active`
    ).run({ id, name: s.name || '', role: s.role || '', phone: s.phone || '', salary: Number(s.salary) || 0, shift: s.shift || '', active: s.active ? 1 : 0 })
    return { id }
  }
  api['staff.delete'] = (p) => { db.prepare('DELETE FROM staff WHERE id = ?').run(p.id); return { ok: true } }

  /* -------------------------------------------------------------- invoices */
  api['invoices.list'] = (p = {}) => {
    const { page, pageSize, offset } = pageArgs(p)
    const where = []
    const args = []
    if (p.from) { where.push('issued_at >= ?'); args.push(Number(p.from)) }
    if (p.to) { where.push('issued_at < ?'); args.push(Number(p.to)) }
    if (p.q) { where.push("(number LIKE ? ESCAPE '\\' OR customer_name LIKE ? ESCAPE '\\' OR table_label LIKE ? ESCAPE '\\')"); const l = like(p.q); args.push(l, l, l) }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const total = db.prepare(`SELECT COUNT(*) AS n FROM invoices ${w}`).get(...args).n
    const sum = cam(db.prepare(`SELECT COALESCE(SUM(total), 0) AS total FROM invoices ${w}`).get(...args))
    const rows = db.prepare(`SELECT * FROM invoices ${w} ORDER BY issued_at DESC LIMIT ? OFFSET ?`).all(...args, pageSize, offset)
    return { rows: camAll(rows), total, page, pageSize, sum: sum.total }
  }
  api['invoices.get'] = (p) => {
    const inv = cam(db.prepare('SELECT * FROM invoices WHERE id = ?').get(p.id))
    if (!inv) return null
    const ids = String(inv.orderId || '').split(',').filter(Boolean)
    const lines = ids.length
      ? camAll(db.prepare(
          `SELECT l.*, o.code FROM order_lines l JOIN orders o ON o.id = l.order_id
            WHERE l.order_id IN (${ids.map(() => '?').join(',')})`
        ).all(...ids))
      : []
    return { invoice: inv, lines, settings: getSettings() }
  }

  /* -------------------------------------------------------------- expenses */
  api['expenses.list'] = (p = {}) => {
    const { page, pageSize, offset } = pageArgs(p)
    const where = []
    const args = []
    if (p.from) { where.push('e.spent_at >= ?'); args.push(Number(p.from)) }
    if (p.to) { where.push('e.spent_at < ?'); args.push(Number(p.to)) }
    if (p.category) { where.push('e.category = ?'); args.push(p.category) }
    if (p.q) { where.push("(e.note LIKE ? ESCAPE '\\' OR e.category LIKE ? ESCAPE '\\')"); args.push(like(p.q), like(p.q)) }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const total = db.prepare(`SELECT COUNT(*) AS n FROM expenses e ${w}`).get(...args).n
    const sum = cam(db.prepare(`SELECT COALESCE(SUM(e.amount), 0) AS total FROM expenses e ${w}`).get(...args))
    const rows = db.prepare(
      `SELECT e.*, s.name AS supplier_name FROM expenses e LEFT JOIN suppliers s ON s.id = e.supplier_id
        ${w} ORDER BY e.spent_at DESC LIMIT ? OFFSET ?`
    ).all(...args, pageSize, offset)
    const byCategory = camAll(db.prepare(
      `SELECT category, COUNT(*) AS n, SUM(amount) AS total FROM expenses e ${w} GROUP BY category ORDER BY total DESC`
    ).all(...args))
    return { rows: camAll(rows), total, page, pageSize, sum: sum.total, byCategory }
  }
  api['expenses.save'] = (p = {}) => {
    const e = p.expense || {}
    const id = e.id || uid('exp')
    db.prepare(
      `INSERT INTO expenses (id, category, note, amount, spent_at, supplier_id) VALUES (@id, @category, @note, @amount, @spentAt, @supplierId)
       ON CONFLICT(id) DO UPDATE SET category=@category, note=@note, amount=@amount, spent_at=@spentAt, supplier_id=@supplierId`
    ).run({
      id, category: e.category || '', note: e.note || '', amount: Number(e.amount) || 0,
      spentAt: Number(e.spentAt) || nowMs(), supplierId: e.supplierId || null
    })
    return { id }
  }
  api['expenses.delete'] = (p) => { db.prepare('DELETE FROM expenses WHERE id = ?').run(p.id); return { ok: true } }
  api['expenses.categories'] = () => camAll(db.prepare(
    'SELECT category AS name, COUNT(*) AS n FROM expenses GROUP BY category ORDER BY n DESC'
  ).all())

  /* -------------------------------------------------------------- archive */
  api['maintenance.archive'] = (p = {}) => {
    const settings = getSettings()
    const days = Math.max(1, Number(p.days) || settings.archiveAfterDays || 90)
    const cutoff = nowMs() - days * DAY
    const run = db.transaction(() => {
      db.prepare('CREATE TEMP TABLE IF NOT EXISTS _arch (id TEXT PRIMARY KEY)').run()
      db.prepare('DELETE FROM _arch').run()
      db.prepare(
        "INSERT INTO _arch (id) SELECT id FROM orders WHERE status = 'closed' AND closed_at IS NOT NULL AND closed_at < ?"
      ).run(cutoff)
      const n = db.prepare('SELECT COUNT(*) AS n FROM _arch').get().n
      if (!n) return { moved: 0, cutoff }
      db.prepare(
        `INSERT INTO orders_archive (id, code, table_id, customer_id, status, guests, note, subtotal, tax, service, total, paid_with, created_at, updated_at, closed_at, archived_at)
         SELECT o.id, o.code, o.table_id, o.customer_id, o.status, o.guests, o.note, o.subtotal, o.tax, o.service, o.total, o.paid_with, o.created_at, o.updated_at, o.closed_at, ?
           FROM orders o JOIN _arch a ON a.id = o.id`
      ).run(nowMs())
      db.prepare(
        `INSERT INTO order_lines_archive (order_id, item_id, name_ar, name_en, price, qty, note)
         SELECT l.order_id, l.item_id, l.name_ar, l.name_en, l.price, l.qty, l.note
           FROM order_lines l JOIN _arch a ON a.id = l.order_id`
      ).run()
      db.prepare('DELETE FROM order_lines WHERE order_id IN (SELECT id FROM _arch)').run()
      db.prepare('DELETE FROM orders WHERE id IN (SELECT id FROM _arch)').run()
      return { moved: n, cutoff }
    })
    return run()
  }

  /* ------------------------------------------------------------------ perf */
  api['perf.bench'] = () => {
    const time = (fn) => { const t = performance.now(); const r = fn(); return { ms: Math.round((performance.now() - t) * 10) / 10, r } }
    const out = {}
    out.dashboard = time(() => api['dashboard.today']()).ms
    out.ordersPage1 = time(() => api['orders.list']({ page: 1, pageSize: 50 })).ms
    const total = db.prepare('SELECT COUNT(*) AS n FROM orders').get().n
    const deepPage = Math.max(1, Math.floor(total / 50) - 1)
    out.ordersDeepPage = time(() => api['orders.list']({ page: deepPage, pageSize: 50 })).ms
    out.ordersSearch = time(() => api['orders.list']({ q: 'T-0', page: 1, pageSize: 50 })).ms
    out.reportToday = time(() => api['reports.day']({})).ms
    out.report30 = time(() => api['reports.range']({ from: nowMs() - 30 * DAY, to: nowMs() })).ms
    out.customersPage1 = time(() => api['customers.list']({ page: 1, pageSize: 50 })).ms
    out.invoicesPage1 = time(() => api['invoices.list']({ page: 1, pageSize: 50 })).ms
    out.expensesPage1 = time(() => api['expenses.list']({ page: 1, pageSize: 50 })).ms
    out.inventory = time(() => api['inventory.list']({ page: 1, pageSize: 50 })).ms
    out.counts = api['meta.info']().counts
    return out
  }

  return api
}
