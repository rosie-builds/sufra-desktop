'use strict'
const { cam } = require('./index')

const CATEGORIES = [
  { id: 'cat-mezze', nameAr: 'مقبلات', nameEn: 'Mezze', sort: 1, active: 1 },
  { id: 'cat-grill', nameAr: 'مشويات', nameEn: 'Grills', sort: 2, active: 1 },
  { id: 'cat-main', nameAr: 'أطباق رئيسية', nameEn: 'Mains', sort: 3, active: 1 },
  { id: 'cat-sweet', nameAr: 'حلويات', nameEn: 'Desserts', sort: 4, active: 1 },
  { id: 'cat-drink', nameAr: 'مشروبات', nameEn: 'Drinks', sort: 5, active: 1 },
  { id: 'cat-coffee', nameAr: 'قهوة وشاي', nameEn: 'Coffee & Tea', sort: 6, active: 1 }
]

const RAW_ITEMS = [
  ['it-tahini', 'cat-mezze', 'طحينة', 'Tahini', 'طحينة سمسم بلدي مع زيت زيتون', 'Stone-ground sesame with olive oil', 35, 1, 0, 5],
  ['it-baba', 'cat-mezze', 'بابا غنوج', 'Baba Ghanoush', 'باذنجان مشوي على الفحم', 'Charcoal-roasted aubergine', 40, 1, 1, 7],
  ['it-hummus', 'cat-mezze', 'حمص باللحمة', 'Hummus & Beef', 'حمص ناعم مع لحمة مفرومة وصنوبر', 'Smooth hummus, minced beef, pine nuts', 75, 1, 1, 10],
  ['it-waraq', 'cat-mezze', 'ورق عنب', 'Stuffed Vine Leaves', '٨ قطع، زيت وليمون', '8 pieces, oil and lemon', 65, 1, 0, 12],
  ['it-salata', 'cat-mezze', 'سلطة بلدي', 'Baladi Salad', 'طماطم، خيار، بصل، نعناع', 'Tomato, cucumber, onion, mint', 30, 1, 0, 4],
  ['it-mokhalel', 'cat-mezze', 'مخللات', 'Pickles', 'تشكيلة مخللات البيت', 'House pickle selection', 20, 1, 0, 2],
  ['it-kebab', 'cat-grill', 'كباب', 'Kebab', 'ربع كيلو كباب ضاني على الفحم', '250g charcoal lamb kebab', 220, 1, 1, 18],
  ['it-kofta', 'cat-grill', 'كفتة', 'Kofta', 'كفتة مشوية مع طحينة', 'Grilled kofta with tahini', 180, 1, 1, 16],
  ['it-shish', 'cat-grill', 'شيش طاووق', 'Shish Tawook', 'صدور دجاج متبلة بالزبادي', 'Yoghurt-marinated chicken', 190, 1, 0, 16],
  ['it-riyash', 'cat-grill', 'ريش ضاني', 'Lamb Chops', '٤ قطع ريش مع خضار مشوي', '4 chops with grilled veg', 320, 1, 0, 22],
  ['it-hamam', 'cat-grill', 'حمام مشوي', 'Roast Pigeon', 'حمام محشي فريك', 'Stuffed with freekeh', 240, 1, 0, 25],
  ['it-mix', 'cat-grill', 'مشاوي مشكلة', 'Mixed Grill', 'كباب، كفتة، شيش طاووق', 'Kebab, kofta, shish tawook', 420, 1, 1, 24],
  ['it-molokhia', 'cat-main', 'ملوخية بالدجاج', 'Molokhia & Chicken', 'ملوخية بالمرق مع رز', 'Molokhia broth with rice', 150, 1, 1, 15],
  ['it-koshary', 'cat-main', 'كشري', 'Koshary', 'طبق كشري كامل بالتقلية', 'Full koshary with fried onion', 85, 1, 0, 8],
  ['it-fatta', 'cat-main', 'فتة لحمة', 'Beef Fatta', 'رز، خبز محمص، لحمة ومرق', 'Rice, crisp bread, beef, broth', 175, 0, 0, 18],
  ['it-mahshi', 'cat-main', 'محشي', 'Mahshi', 'كوسة وورق عنب، ٦ قطع', 'Courgette and vine leaves, 6 pieces', 120, 1, 0, 20],
  ['it-rozz', 'cat-main', 'رز معمر', 'Roz Moammar', 'رز باللبن في الطاجن', 'Baked rice with milk', 95, 1, 0, 14],
  ['it-ommali', 'cat-sweet', 'أم علي', 'Om Ali', 'بالمكسرات والقشطة', 'With nuts and cream', 85, 1, 1, 10],
  ['it-rozb', 'cat-sweet', 'رز بلبن', 'Rice Pudding', 'بالقرفة', 'With cinnamon', 45, 1, 0, 5],
  ['it-basbousa', 'cat-sweet', 'بسبوسة', 'Basbousa', 'بالسمن البلدي', 'With ghee', 50, 1, 0, 6],
  ['it-konafa', 'cat-sweet', 'كنافة', 'Konafa', 'كنافة بالكريمة', 'Cream konafa', 75, 1, 0, 9],
  ['it-mango', 'cat-drink', 'عصير مانجو', 'Mango Juice', 'مانجو طازة', 'Fresh mango', 55, 1, 1, 4],
  ['it-lemon', 'cat-drink', 'ليمون بالنعناع', 'Lemon & Mint', 'طازج', 'Fresh', 35, 1, 0, 3],
  ['it-tamar', 'cat-drink', 'تمر هندي', 'Tamarind', 'بارد', 'Chilled', 30, 1, 0, 3],
  ['it-water', 'cat-drink', 'مياه معدنية', 'Water', '٦٠٠ مل', '600ml', 15, 1, 0, 1],
  ['it-soda', 'cat-drink', 'بيبسي', 'Pepsi', 'علبة', 'Can', 25, 1, 0, 1],
  ['it-turkish', 'cat-coffee', 'قهوة تركي', 'Turkish Coffee', 'مظبوط أو سادة', 'Sweet or plain', 30, 1, 0, 4],
  ['it-espresso', 'cat-coffee', 'إسبريسو', 'Espresso', 'دبل شوت', 'Double shot', 40, 1, 0, 3],
  ['it-tea', 'cat-coffee', 'شاي', 'Tea', 'بالنعناع', 'With mint', 20, 1, 0, 3],
  ['it-french', 'cat-coffee', 'قهوة فرنساوي', 'French Coffee', 'بالحليب', 'With milk', 35, 1, 0, 5]
]

const ITEMS = RAW_ITEMS.map((r) => ({
  id: r[0], categoryId: r[1], nameAr: r[2], nameEn: r[3], descAr: r[4], descEn: r[5],
  price: r[6], available: r[7], popular: r[8], prep: r[9]
}))

const ZONES = [
  { zoneAr: 'الصالة', zoneEn: 'Main hall' },
  { zoneAr: 'التراس', zoneEn: 'Terrace' },
  { zoneAr: 'الركن الهادئ', zoneEn: 'Quiet corner' }
]

function makeTables() {
  const out = []
  for (let i = 1; i <= 12; i++) {
    const n = String(i).padStart(2, '0')
    const zone = i <= 6 ? ZONES[0] : i <= 10 ? ZONES[1] : ZONES[2]
    out.push({
      id: `tbl-${n}`, label: `T-${n}`, zoneAr: zone.zoneAr, zoneEn: zone.zoneEn,
      seats: i % 3 === 0 ? 6 : i % 2 === 0 ? 4 : 2, token: `sufra-t${n}`, status: 'free'
    })
  }
  return out
}

const DEFAULT_SETTINGS = {
  nameAr: 'سُفرة', nameEn: 'Sufra',
  taglineAr: 'مطبخ مصري معاصر · طلبات بالـ QR', taglineEn: 'Modern Egyptian kitchen · QR ordering',
  phone: '+20 100 000 0000', addressAr: '٧ شارع البحر، المنصورة', addressEn: '7 El Bahr St, Mansoura',
  currency: 'EGP', symbol: 'ج.م', taxRate: 0.14, serviceRate: 0.1,
  openHour: 11, closeHour: 23, archiveAfterDays: 90, publicBaseUrl: 'http://localhost:8080'
}

function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick(rand, arr, n) {
  const pool = [...arr]
  const out = []
  for (let i = 0; i < n && pool.length; i++) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0])
  return out
}

const CUSTOMERS = [
  ['cus-ahmed', 'أحمد فتحي', '01001234567', 'يفضل الطاولة اللي جنب الشباك'],
  ['cus-mona', 'منى عبد الله', '01112223344', 'حساسية من المكسرات'],
  ['cus-karim', 'كريم السيد', '01223334455', ''],
  ['cus-hala', 'هالة محمود', '01098765432', 'عميلة دائمة — يوم الجمعة'],
  ['cus-tarek', 'طارق حسن', '01555667788', ''],
  ['cus-nour', 'نور إبراهيم', '01199887766', 'تفضل التراس'],
  ['cus-sherif', 'شريف عادل', '01033445566', ''],
  ['cus-yasmin', 'ياسمين صبري', '01288776655', 'تحب الحلويات'],
  ['cus-omar', 'عمر خالد', '01122334455', ''],
  ['cus-dina', 'دينا مصطفى', '01066554433', 'تورتة عيد ميلاد أحيانًا'],
  ['cus-hossam', 'حسام الدين', '01277889900', ''],
  ['cus-rana', 'رنا سمير', '01144556677', '']
]

const SUPPLIERS = [
  ['sup-meat', 'جزارة الحاج سيد', '01001112223', 'لحوم', 'توريد لحمة وكباب يوميًا'],
  ['sup-veg', 'سوق الخضار — شارع الجيش', '01102223334', 'خضروات', 'طلبات صباحية'],
  ['sup-dairy', 'ألبان النيل', '01203334445', 'ألبان', 'قشطة وزبدة'],
  ['sup-dry', 'شركة الأرز والمكرونة', '01504445556', 'بقالة جافة', ''],
  ['sup-drink', 'موزع المشروبات', '01005556667', 'مشروبات', 'بيبسي ومياه'],
  ['sup-gas', 'غاز المصري', '01106667778', 'تشغيل', 'أنابيب الغاز']
]

const INVENTORY = [
  ['inv-lamb', 'لحمة ضاني', 'كجم', 42, 15, 380, 'sup-meat'],
  ['inv-beef', 'لحمة مفرومة', 'كجم', 28, 12, 320, 'sup-meat'],
  ['inv-chicken', 'صدور دجاج', 'كجم', 9.5, 10, 180, 'sup-meat'],
  ['inv-pigeon', 'حمام', 'قطعة', 18, 8, 95, 'sup-meat'],
  ['inv-tomato', 'طماطم', 'كجم', 22, 8, 18, 'sup-veg'],
  ['inv-cucumber', 'خيار', 'كجم', 6, 5, 15, 'sup-veg'],
  ['inv-aubergine', 'باذنجان', 'كجم', 11, 5, 14, 'sup-veg'],
  ['inv-mint', 'نعناع', 'حزمة', 3, 6, 5, 'sup-veg'],
  ['inv-sesame', 'طحينة سمسم', 'كجم', 7, 4, 90, 'sup-dry'],
  ['inv-rice', 'أرز', 'كجم', 55, 20, 32, 'sup-dry'],
  ['inv-pasta', 'مكرونة', 'كجم', 30, 15, 26, 'sup-dry'],
  ['inv-oil', 'زيت زيتون', 'لتر', 12, 6, 240, 'sup-dry'],
  ['inv-cream', 'قشطة', 'كجم', 4.2, 5, 140, 'sup-dairy'],
  ['inv-butter', 'زبدة بلدي', 'كجم', 6.5, 4, 220, 'sup-dairy'],
  ['inv-milk', 'لبن', 'لتر', 25, 12, 28, 'sup-dairy'],
  ['inv-pepsi', 'بيبسي', 'علبة', 96, 48, 11, 'sup-drink'],
  ['inv-water', 'مياه ٦٠٠ مل', 'زجاجة', 140, 60, 6, 'sup-drink'],
  ['inv-coffee', 'بن تركي', 'كجم', 3.5, 3, 420, 'sup-dry'],
  ['inv-tea', 'شاي', 'كجم', 5, 2, 130, 'sup-dry'],
  ['inv-gas', 'أنبوبة غاز', 'أنبوبة', 2, 3, 150, 'sup-gas']
]

const STAFF = [
  ['stf-1', 'محمد سعيد', 'مدير', '01001110001', 9500, 'صباحي 10:00 — 18:00', 1],
  ['stf-2', 'أحمد جمال', 'شيف تنفيذي', '01001110002', 8200, 'صباحي 10:00 — 18:00', 1],
  ['stf-3', 'سمير عبد الرحمن', 'شيف مشويات', '01001110003', 6400, 'مسائي 16:00 — 00:00', 1],
  ['stf-4', 'يوسف كامل', 'ويتر', '01001110004', 4200, 'مسائي 16:00 — 00:00', 1],
  ['stf-5', 'عمرو زكي', 'ويتر', '01001110005', 4200, 'صباحي 10:00 — 18:00', 1],
  ['stf-6', 'هدى مصطفى', 'كاشير', '01001110006', 4800, 'صباحي 11:00 — 19:00', 1],
  ['stf-7', 'بسمة علي', 'مساعد مطبخ', '01001110007', 3600, 'مسائي 16:00 — 00:00', 1],
  ['stf-8', 'كريم فؤاد', 'عامل نظافة', '01001110008', 3200, 'مسائي 17:00 — 01:00', 1],
  ['stf-9', 'أيمن رشاد', 'ويتر', '01001110009', 4200, 'مسائي 16:00 — 00:00', 0]
]

const EXPENSE_CATEGORIES = ['لحوم', 'خضروات', 'بقالة', 'مشروبات', 'رواتب', 'كهرباء ومياه', 'صيانة', 'غاز', 'أخرى']

function buildOrder(rand, seq, at, tableId, status, closed, taxRate, serviceRate) {
  const mains = ITEMS.filter((i) => i.categoryId === 'cat-grill' || i.categoryId === 'cat-main')
  const sides = ITEMS.filter((i) => i.categoryId === 'cat-mezze')
  const drinks = ITEMS.filter((i) => i.categoryId === 'cat-drink' || i.categoryId === 'cat-coffee')
  const sweets = ITEMS.filter((i) => i.categoryId === 'cat-sweet')
  const chosen = [...pick(rand, sides, 1 + Math.floor(rand() * 2)), ...pick(rand, mains, 1 + Math.floor(rand() * 2))]
  if (rand() > 0.6) chosen.push(...pick(rand, sweets, 1))
  chosen.push(...pick(rand, drinks, 1 + Math.floor(rand() * 2)))
  const lines = chosen.map((it) => ({
    itemId: it.id, nameAr: it.nameAr, nameEn: it.nameEn, price: it.price,
    qty: 1 + Math.floor(rand() * 2), note: ''
  }))
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0)
  const tax = Math.round(subtotal * taxRate * 100) / 100
  const service = Math.round(subtotal * serviceRate * 100) / 100
  return {
    id: `ord-seed-${seq}`, code: `#${1000 + seq}`, tableId, guests: 2 + Math.floor(rand() * 4),
    lines, status, note: '', subtotal, tax, service,
    total: Math.round((subtotal + tax + service) * 100) / 100,
    createdAt: at, updatedAt: at + 1000 * 60 * 25,
    // a ticket can never close in the future
    closedAt: closed ? Math.min(at + 1000 * 60 * (35 + Math.floor(rand() * 40)), Date.now() - 60000) : null
  }
}

/** Insert one order + its lines. Shared by the demo seed and the stress seeder. */
function insertOrder(db, o, customerId = null) {
  db.prepare(
    `INSERT INTO orders (id, code, table_id, customer_id, status, guests, note, subtotal, tax, service, total, paid_with, created_at, updated_at, closed_at)
     VALUES (@id, @code, @tableId, @customerId, @status, @guests, @note, @subtotal, @tax, @service, @total, @paidWith, @createdAt, @updatedAt, @closedAt)`
  ).run({
    id: o.id, code: o.code, tableId: o.tableId, customerId, status: o.status, guests: o.guests,
    note: o.note || '', subtotal: o.subtotal, tax: o.tax, service: o.service, total: o.total,
    paidWith: o.paidWith || null, createdAt: o.createdAt, updatedAt: o.updatedAt, closedAt: o.closedAt || null
  })
  const ins = db.prepare(
    `INSERT INTO order_lines (order_id, item_id, name_ar, name_en, price, qty, note) VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
  for (const l of o.lines) ins.run(o.id, l.itemId, l.nameAr, l.nameEn, l.price, l.qty, l.note || '')
}

function seedIfEmpty(db) {
  const has = db.prepare('SELECT COUNT(*) AS n FROM settings').get().n
  if (has > 0) return false
  seedDemo(db)
  return true
}

function seedDemo(db) {
  const rand = mulberry32(20261212)
  const tables = makeTables()
  const now = Date.now()
  const todayStart = new Date().setHours(0, 0, 0, 0)
  const yesterdayStart = todayStart - 86400000

  const orders = []
  let seq = 1
  for (let i = 0; i < 18; i++) {
    const at = yesterdayStart + (13 * 60 + Math.floor(rand() * 570)) * 60000
    orders.push(buildOrder(rand, seq++, at, tables[Math.floor(rand() * tables.length)].id, 'closed', true,
      DEFAULT_SETTINGS.taxRate, DEFAULT_SETTINGS.serviceRate))
  }
  const openAt = Math.max(todayStart + DEFAULT_SETTINGS.openHour * 3600000, now - 5 * 3600000)
  const span = Math.max(now - 15 * 60000 - openAt, 30 * 60000)
  const todayCount = 9
  for (let i = 0; i < todayCount; i++) {
    const at = openAt + Math.floor((span * (i + 0.5)) / todayCount)
    orders.push(buildOrder(rand, seq++, at, tables[Math.floor(rand() * tables.length)].id, 'closed', true,
      DEFAULT_SETTINGS.taxRate, DEFAULT_SETTINGS.serviceRate))
  }
  const live = [
    buildOrder(rand, seq++, now - 9 * 60000, 'tbl-03', 'preparing', false, DEFAULT_SETTINGS.taxRate, DEFAULT_SETTINGS.serviceRate),
    buildOrder(rand, seq++, now - 3 * 60000, 'tbl-07', 'new', false, DEFAULT_SETTINGS.taxRate, DEFAULT_SETTINGS.serviceRate),
    buildOrder(rand, seq++, now - 16 * 60000, 'tbl-05', 'ready', false, DEFAULT_SETTINGS.taxRate, DEFAULT_SETTINGS.serviceRate)
  ]
  orders.push(...live)

  const run = db.transaction(() => {
    db.prepare(
      `INSERT INTO settings (id, name_ar, name_en, tagline_ar, tagline_en, phone, address_ar, address_en, currency, symbol,
        tax_rate, service_rate, open_hour, close_hour, archive_after_days, public_base_url, updated_at)
       VALUES (1, @nameAr, @nameEn, @taglineAr, @taglineEn, @phone, @addressAr, @addressEn, @currency, @symbol,
        @taxRate, @serviceRate, @openHour, @closeHour, @archiveAfterDays, @publicBaseUrl, @now)`
    ).run({ ...DEFAULT_SETTINGS, now })

    const insCat = db.prepare('INSERT INTO categories (id, name_ar, name_en, sort, active) VALUES (@id, @nameAr, @nameEn, @sort, @active)')
    for (const c of CATEGORIES) insCat.run(c)
    const insItem = db.prepare(
      `INSERT INTO items (id, category_id, name_ar, name_en, desc_ar, desc_en, price, available, popular, prep)
       VALUES (@id, @categoryId, @nameAr, @nameEn, @descAr, @descEn, @price, @available, @popular, @prep)`
    )
    for (const it of ITEMS) insItem.run(it)
    const insTable = db.prepare(
      'INSERT INTO dining_tables (id, label, zone_ar, zone_en, seats, token, status) VALUES (@id, @label, @zoneAr, @zoneEn, @seats, @token, @status)'
    )
    for (const t of tables) insTable.run(t)
    db.prepare("UPDATE dining_tables SET status='occupied' WHERE id IN ('tbl-03','tbl-05','tbl-07')").run()

    const insCus = db.prepare('INSERT INTO customers (id, name, phone, notes, created_at) VALUES (?, ?, ?, ?, ?)')
    CUSTOMERS.forEach((c, i) => insCus.run(c[0], c[1], c[2], c[3], now - (120 - i * 9) * 86400000))

    const insSup = db.prepare('INSERT INTO suppliers (id, name, phone, category, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    SUPPLIERS.forEach((s, i) => insSup.run(s[0], s[1], s[2], s[3], s[4], now - (90 - i * 5) * 86400000))

    const insInv = db.prepare(
      'INSERT INTO inventory (id, name, unit, stock, min_stock, cost, supplier_id, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    INVENTORY.forEach((r) => insInv.run(r[0], r[1], r[2], r[3], r[4], r[5], r[6], now))

    const insStaff = db.prepare('INSERT INTO staff (id, name, role, phone, salary, shift, active) VALUES (?, ?, ?, ?, ?, ?, ?)')
    STAFF.forEach((s) => insStaff.run(...s))

    // closed orders get a customer + an invoice, so invoices/customers have history
    let invSeq = 1
    const insInvoice = db.prepare(
      `INSERT INTO invoices (id, number, order_id, table_label, customer_name, subtotal, tax, service, total, status, paid_with, issued_at)
       VALUES (@id, @number, @orderId, @tableLabel, @customerName, @subtotal, @tax, @service, @total, @status, @paidWith, @issuedAt)`
    )
    orders.forEach((o, idx) => {
      const cus = idx % 3 === 0 ? CUSTOMERS[idx % CUSTOMERS.length] : null
      insertOrder(db, o, cus ? cus[0] : null)
      if (o.status === 'closed') {
        const tbl = tables.find((t) => t.id === o.tableId)
        insInvoice.run({
          id: `inv-seed-${invSeq}`, number: `INV-${String(1000 + invSeq)}`, orderId: o.id,
          tableLabel: tbl ? tbl.label : '', customerName: cus ? cus[1] : 'عميل نقدي',
          subtotal: o.subtotal, tax: o.tax, service: o.service, total: o.total,
          status: 'paid', paidWith: idx % 4 === 0 ? 'card' : 'cash', issuedAt: o.closedAt || o.createdAt
        })
        invSeq++
      }
    })

    db.prepare(
      "INSERT INTO staff_calls (id, table_id, type, status, created_at) VALUES ('call-seed-1', 'tbl-05', 'bill', 'open', ?)"
    ).run(now - 2 * 60000)

    // expenses for today and yesterday, feeding the daily report
    const insExp = db.prepare('INSERT INTO expenses (id, category, note, amount, spent_at, supplier_id) VALUES (?, ?, ?, ?, ?, ?)')
    const expRows = [
      ['exp-seed-1', 'لحوم', 'توريد لحمة ضاني — جزارة الحاج سيد', 2850, todayStart + 9 * 3600000, 'sup-meat'],
      ['exp-seed-2', 'خضروات', 'خضار الصبح', 640, todayStart + 8 * 3600000, 'sup-veg'],
      ['exp-seed-3', 'مشروبات', 'بيبسي ومياه', 780, todayStart + 10 * 3600000, 'sup-drink'],
      ['exp-seed-4', 'غاز', 'أنبوبة غاز', 150, todayStart + 12 * 3600000, 'sup-gas'],
      ['exp-seed-5', 'لحوم', 'توريد لحمة مفرومة', 1920, yesterdayStart + 9 * 3600000, 'sup-meat'],
      ['exp-seed-6', 'بقالة', 'أرز ومكرونة وزيت', 1450, yesterdayStart + 11 * 3600000, 'sup-dry'],
      ['exp-seed-7', 'صيانة', 'صيانة شواية', 400, yesterdayStart + 16 * 3600000, null]
    ]
    for (const r of expRows) insExp.run(...r)
  })
  run()
}

module.exports = { seedIfEmpty, seedDemo, insertOrder, ITEMS, CATEGORIES, makeTables, CUSTOMERS, SUPPLIERS, INVENTORY, STAFF, EXPENSE_CATEGORIES, DEFAULT_SETTINGS, mulberry32, pick }
