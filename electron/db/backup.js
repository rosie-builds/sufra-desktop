'use strict'
const fs = require('fs')
const path = require('path')
const { camAll } = require('./index')

const FORMAT = 'sufra-backup'
const VERSION = 1

const TABLES = [
  { name: 'settings', pk: 'id', cols: ['id', 'name_ar', 'name_en', 'tagline_ar', 'tagline_en', 'phone', 'address_ar', 'address_en', 'currency', 'symbol', 'tax_rate', 'service_rate', 'open_hour', 'close_hour', 'archive_after_days', 'public_base_url', 'updated_at'] },
  { name: 'categories', pk: 'id', cols: ['id', 'name_ar', 'name_en', 'sort', 'active'] },
  { name: 'items', pk: 'id', cols: ['id', 'category_id', 'name_ar', 'name_en', 'desc_ar', 'desc_en', 'price', 'available', 'popular', 'prep'] },
  { name: 'dining_tables', pk: 'id', cols: ['id', 'label', 'zone_ar', 'zone_en', 'seats', 'token', 'status'] },
  { name: 'customers', pk: 'id', cols: ['id', 'name', 'phone', 'notes', 'created_at'] },
  { name: 'suppliers', pk: 'id', cols: ['id', 'name', 'phone', 'category', 'notes', 'created_at'] },
  { name: 'inventory', pk: 'id', cols: ['id', 'name', 'unit', 'stock', 'min_stock', 'cost', 'supplier_id', 'updated_at'] },
  { name: 'stock_moves', pk: 'id', cols: ['id', 'item_id', 'delta', 'reason', 'created_at'], autoId: true },
  { name: 'staff', pk: 'id', cols: ['id', 'name', 'role', 'phone', 'salary', 'shift', 'active'] },
  { name: 'orders', pk: 'id', cols: ['id', 'code', 'table_id', 'customer_id', 'status', 'guests', 'note', 'subtotal', 'tax', 'service', 'total', 'paid_with', 'created_at', 'updated_at', 'closed_at'] },
  { name: 'order_lines', pk: 'id', cols: ['id', 'order_id', 'item_id', 'name_ar', 'name_en', 'price', 'qty', 'note'], autoId: true },
  { name: 'staff_calls', pk: 'id', cols: ['id', 'table_id', 'type', 'status', 'created_at', 'done_at'] },
  { name: 'invoices', pk: 'id', cols: ['id', 'number', 'order_id', 'table_label', 'customer_name', 'subtotal', 'tax', 'service', 'total', 'status', 'paid_with', 'issued_at'] },
  { name: 'expenses', pk: 'id', cols: ['id', 'category', 'note', 'amount', 'spent_at', 'supplier_id'] },
  { name: 'orders_archive', pk: 'id', cols: ['id', 'code', 'table_id', 'customer_id', 'status', 'guests', 'note', 'subtotal', 'tax', 'service', 'total', 'paid_with', 'created_at', 'updated_at', 'closed_at', 'archived_at'] },
  { name: 'order_lines_archive', pk: 'id', cols: ['id', 'order_id', 'item_id', 'name_ar', 'name_en', 'price', 'qty', 'note'], autoId: true }
]

/* ------------------------------------------------------------------ export */

function csvCell(v) {
  if (v === null || v === undefined) return ''
  const s = String(v)
  return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}
function toCsv(header, rows) {
  const lines = [header.map(csvCell).join(',')]
  for (const r of rows) lines.push(r.map(csvCell).join(','))
  return '\ufeff' + lines.join('\r\n') + '\r\n'
}

function buildBundle(db) {
  const data = {}
  for (const t of TABLES) {
    data[t.name] = db.prepare(`SELECT ${t.cols.join(', ')} FROM ${t.name}`).all()
  }
  return {
    format: FORMAT,
    version: VERSION,
    app: 'sufra-desktop',
    createdAt: new Date().toISOString(),
    counts: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])),
    data
  }
}

function writeBackup(db, targetPath) {
  const bundle = buildBundle(db)
  fs.mkdirSync(path.dirname(targetPath), { recursive: true })
  fs.writeFileSync(targetPath, JSON.stringify(bundle))
  return { path: targetPath, bytes: fs.statSync(targetPath).size, counts: bundle.counts }
}

function writeSqliteSnapshot(db, targetPath) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true })
  try { fs.rmSync(targetPath, { force: true }) } catch {}
  db.prepare('VACUUM INTO ?').run(targetPath)
  return { path: targetPath, bytes: fs.statSync(targetPath).size }
}

function exportOrders(db, { format = 'json', from, to, targetPath }) {
  const where = []
  const args = []
  if (from) { where.push('created_at >= ?'); args.push(Number(from)) }
  if (to) { where.push('created_at < ?'); args.push(Number(to)) }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
  const orders = camAll(db.prepare(
    `SELECT o.*, t.label AS table_label, c.name AS customer_name
       FROM orders o LEFT JOIN dining_tables t ON t.id = o.table_id
       LEFT JOIN customers c ON c.id = o.customer_id ${w}
      ORDER BY o.created_at DESC`
  ).all(...args))
  const lineStmt = db.prepare('SELECT * FROM order_lines WHERE order_id = ?')
  for (const o of orders) o.lines = camAll(lineStmt.all(o.id))

  if (format === 'json') {
    const payload = { format: 'sufra-orders', version: 1, createdAt: new Date().toISOString(), count: orders.length, orders }
    fs.mkdirSync(path.dirname(targetPath), { recursive: true })
    fs.writeFileSync(targetPath, JSON.stringify(payload, null, 2))
    return { path: targetPath, bytes: fs.statSync(targetPath).size, rows: orders.length }
  }
  const rows = orders.map((o) => [
    o.code, o.tableLabel || '', o.status, o.guests, o.subtotal, o.tax, o.service, o.total,
    new Date(o.createdAt).toISOString(), o.closedAt ? new Date(o.closedAt).toISOString() : '',
    o.customerName || '', o.paidWith || '',
    o.lines.map((l) => `${l.nameAr} x${l.qty}`).join(' + ')
  ])
  const csv = toCsv(['code', 'table', 'status', 'guests', 'subtotal', 'tax', 'service', 'total', 'created_at', 'closed_at', 'customer', 'paid_with', 'items'], rows)
  fs.mkdirSync(path.dirname(targetPath), { recursive: true })
  fs.writeFileSync(targetPath, csv, 'utf8')
  return { path: targetPath, bytes: fs.statSync(targetPath).size, rows: rows.length }
}

function exportMenu(db, { format = 'json', targetPath }) {
  const items = camAll(db.prepare(
    `SELECT i.*, c.name_ar AS category_name_ar, c.name_en AS category_name_en
       FROM items i LEFT JOIN categories c ON c.id = i.category_id ORDER BY c.sort, i.name_ar`
  ).all())
  const categories = camAll(db.prepare('SELECT * FROM categories ORDER BY sort').all())
  if (format === 'json') {
    const payload = { format: 'sufra-menu', version: 1, createdAt: new Date().toISOString(), categories, items }
    fs.mkdirSync(path.dirname(targetPath), { recursive: true })
    fs.writeFileSync(targetPath, JSON.stringify(payload, null, 2))
    return { path: targetPath, bytes: fs.statSync(targetPath).size, rows: items.length }
  }
  const rows = items.map((i) => [
    i.id, i.categoryNameAr || '', i.categoryId || '', i.nameAr, i.nameEn, i.descAr, i.descEn,
    i.price, i.available ? 1 : 0, i.popular ? 1 : 0, i.prep
  ])
  const csv = toCsv(['id', 'category', 'category_id', 'name_ar', 'name_en', 'desc_ar', 'desc_en', 'price', 'available', 'popular', 'prep'], rows)
  fs.mkdirSync(path.dirname(targetPath), { recursive: true })
  fs.writeFileSync(targetPath, csv, 'utf8')
  return { path: targetPath, bytes: fs.statSync(targetPath).size, rows: rows.length }
}

/* ------------------------------------------------------------------ import */

const REQUIRED = {
  settings: { string: ['name_ar', 'name_en'], number: ['tax_rate', 'service_rate'] },
  categories: { string: ['id', 'name_ar'], number: ['sort'] },
  items: { string: ['id', 'name_ar'], number: ['price'] },
  dining_tables: { string: ['id', 'label', 'token'], number: ['seats'] },
  customers: { string: ['id', 'name'], number: ['created_at'] },
  suppliers: { string: ['id', 'name'], number: ['created_at'] },
  inventory: { string: ['id', 'name'], number: ['stock'] },
  staff: { string: ['id', 'name'], number: ['salary'] },
  orders: { string: ['id', 'code', 'status'], number: ['total', 'created_at'] },
  order_lines: { string: ['order_id', 'name_ar'], number: ['price', 'qty'] },
  invoices: { string: ['id', 'number'], number: ['total', 'issued_at'] },
  expenses: { string: ['id', 'category'], number: ['amount', 'spent_at'] },
  orders_archive: { string: ['id', 'code'], number: ['total'] },
  order_lines_archive: { string: ['order_id', 'name_ar'], number: ['price', 'qty'] },
  staff_calls: { string: ['id', 'table_id', 'type'], number: ['created_at'] },
  stock_moves: { string: ['item_id'], number: ['delta'] }
}

/** Read + validate a backup file. Never touches the database. */
function inspect(filePath) {
  const errors = []
  let bundle
  try {
    const raw = fs.readFileSync(filePath, 'utf8')
    if (raw.length > 512 * 1024 * 1024) return { ok: false, errors: ['الملف أكبر من ٥١٢ ميجا'] }
    bundle = JSON.parse(raw)
  } catch (e) {
    return { ok: false, errors: [`الملف مش JSON صالح: ${e.message}`] }
  }
  if (!bundle || typeof bundle !== 'object') return { ok: false, errors: ['الملف فاضي أو مش كائن JSON'] }
  if (bundle.format !== FORMAT) errors.push(`صيغة الملف غير معروفة (${bundle.format || 'مفيش'}) — المتوقع ${FORMAT}`)
  if (Number(bundle.version) > VERSION) errors.push(`إصدار الملف (${bundle.version}) أحدث من اللي التطبيق يفهمه (${VERSION})`)
  if (!bundle.data || typeof bundle.data !== 'object') errors.push('الملف مفيهوش قسم data')

  const counts = {}
  if (bundle.data && typeof bundle.data === 'object') {
    for (const t of TABLES) {
      const rows = bundle.data[t.name]
      if (!Array.isArray(rows)) { errors.push(`جدول ${t.name} ناقص أو مش مصفوفة`); continue }
      counts[t.name] = rows.length
      const rule = REQUIRED[t.name] || { string: [], number: [] }
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i]
        if (!r || typeof r !== 'object') { errors.push(`${t.name}[${i}] مش صف`); continue }
        for (const f of rule.string) {
          if (typeof r[f] !== 'string' || !r[f].length) { errors.push(`${t.name}[${i}].${f} ناقص أو مش نص`); break }
        }
        for (const f of rule.number) {
          if (r[f] === null || r[f] === undefined || !Number.isFinite(Number(r[f]))) { errors.push(`${t.name}[${i}].${f} مش رقم`); break }
        }
        for (const c of t.cols) {
          if (!(c in r)) { errors.push(`${t.name}[${i}] مفيهوش العمود ${c}`); break }
        }
        if (errors.length > 40) break
      }
      if (errors.length > 40) { errors.push('… وقفت عند ٤٠ خطأ'); break }
    }
    // referential integrity
    const ids = (t) => new Set((bundle.data[t] || []).map((r) => r.id))
    if (!errors.length) {
      const catIds = ids('categories')
      const tableIds = ids('dining_tables')
      const custIds = ids('customers')
      const supIds = ids('suppliers')
      const orderIds = new Set([...ids('orders'), ...ids('orders_archive')])
      let bad = 0
      for (const it of bundle.data.items || []) if (it.category_id && !catIds.has(it.category_id)) bad++
      for (const o of bundle.data.orders || []) {
        if (o.table_id && !tableIds.has(o.table_id)) bad++
        if (o.customer_id && !custIds.has(o.customer_id)) bad++
      }
      for (const l of [...(bundle.data.order_lines || []), ...(bundle.data.order_lines_archive || [])]) if (!orderIds.has(l.order_id)) bad++
      for (const inv of bundle.data.invoices || []) if (inv.supplier_id && !supIds.has(inv.supplier_id)) bad++
      for (const e of bundle.data.expenses || []) if (e.supplier_id && !supIds.has(e.supplier_id)) bad++
      if (bad) errors.push(`${bad} صف بيشاور على سجل مش موجود (مرجع مكسور)`)
    }
  }
  return {
    ok: errors.length === 0,
    errors: errors.slice(0, 45),
    counts,
    createdAt: bundle && bundle.createdAt,
    version: bundle && bundle.version
  }
}

/** Validate, snapshot, then replace the database contents in one transaction. */
function applyImport(db, filePath, safetyDir) {
  const check = inspect(filePath)
  if (!check.ok) return { ok: false, errors: check.errors, counts: check.counts }
  const bundle = JSON.parse(fs.readFileSync(filePath, 'utf8'))
  fs.mkdirSync(safetyDir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const safetyPath = path.join(safetyDir, `pre-import-${stamp}.db`)
  writeSqliteSnapshot(db, safetyPath)

  const insertStmt = (t) => {
    const cols = t.cols
    const params = cols.map((c) => '@' + c).join(', ')
    const conflict = t.autoId ? '' : ` ON CONFLICT(${t.pk}) DO UPDATE SET ${cols.filter((c) => c !== t.pk).map((c) => `${c}=excluded.${c}`).join(', ')}`
    return db.prepare(`INSERT INTO ${t.name} (${cols.join(', ')}) VALUES (${params})${conflict}`)
  }

  try {
    const run = db.transaction(() => {
      db.pragma('defer_foreign_keys = ON')
      // wipe in reverse dependency order
      for (const t of [...TABLES].reverse()) db.prepare(`DELETE FROM ${t.name}`).run()
      for (const t of TABLES) {
        const rows = bundle.data[t.name] || []
        const stmt = insertStmt(t)
        for (const r of rows) {
          const payload = {}
          for (const c of t.cols) {
            const v = r[c]
            payload[c] = v === undefined ? null : v
          }
          stmt.run(payload)
        }
      }
      // sanity: counts must match the file
      for (const t of TABLES) {
        const n = db.prepare(`SELECT COUNT(*) AS n FROM ${t.name}`).get().n
        const expected = (bundle.data[t.name] || []).length
        if (n !== expected) throw new Error(`عدد صفوف ${t.name} بعد الاستيراد ${n} بدل ${expected}`)
      }
      const settings = db.prepare('SELECT COUNT(*) AS n FROM settings').get().n
      if (settings !== 1) throw new Error('جدول الإعدادات لازم يكون صف واحد')
    })
    run()
    return { ok: true, counts: check.counts, safetyPath }
  } catch (e) {
    // transaction rolled back; put the snapshot back as a second safety net
    return { ok: false, errors: [`فشل الاستيراد واترجع كل حاجة زي ما كانت: ${e.message}`], safetyPath }
  }
}

module.exports = { buildBundle, writeBackup, writeSqliteSnapshot, exportOrders, exportMenu, inspect, applyImport, toCsv, TABLES, FORMAT, VERSION }
