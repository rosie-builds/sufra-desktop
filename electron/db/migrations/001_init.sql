-- سُفرة desktop — schema v1
-- Every list in the app reads through an index; nothing loads a whole table
-- except the small reference tables (menu, tables, settings).

CREATE TABLE settings (
  id                INTEGER PRIMARY KEY CHECK (id = 1),
  name_ar           TEXT NOT NULL,
  name_en           TEXT NOT NULL,
  tagline_ar        TEXT NOT NULL DEFAULT '',
  tagline_en        TEXT NOT NULL DEFAULT '',
  phone             TEXT NOT NULL DEFAULT '',
  address_ar        TEXT NOT NULL DEFAULT '',
  address_en        TEXT NOT NULL DEFAULT '',
  currency          TEXT NOT NULL DEFAULT 'EGP',
  symbol            TEXT NOT NULL DEFAULT 'ج.م',
  tax_rate          REAL NOT NULL DEFAULT 0.14,
  service_rate      REAL NOT NULL DEFAULT 0.10,
  open_hour         INTEGER NOT NULL DEFAULT 11,
  close_hour        INTEGER NOT NULL DEFAULT 23,
  archive_after_days INTEGER NOT NULL DEFAULT 90,
  public_base_url   TEXT NOT NULL DEFAULT 'http://localhost:8080',
  updated_at        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE categories (
  id       TEXT PRIMARY KEY,
  name_ar  TEXT NOT NULL,
  name_en  TEXT NOT NULL,
  sort     INTEGER NOT NULL DEFAULT 0,
  active   INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX idx_categories_sort ON categories(sort, id);

CREATE TABLE items (
  id          TEXT PRIMARY KEY,
  category_id TEXT REFERENCES categories(id) ON DELETE CASCADE,
  name_ar     TEXT NOT NULL,
  name_en     TEXT NOT NULL,
  desc_ar     TEXT NOT NULL DEFAULT '',
  desc_en     TEXT NOT NULL DEFAULT '',
  price       REAL NOT NULL DEFAULT 0,
  available   INTEGER NOT NULL DEFAULT 1,
  popular     INTEGER NOT NULL DEFAULT 0,
  prep        INTEGER NOT NULL DEFAULT 5
);
CREATE INDEX idx_items_category ON items(category_id, name_ar);
CREATE INDEX idx_items_available ON items(available, category_id);

CREATE TABLE dining_tables (
  id      TEXT PRIMARY KEY,
  label   TEXT NOT NULL,
  zone_ar TEXT NOT NULL DEFAULT '',
  zone_en TEXT NOT NULL DEFAULT '',
  seats   INTEGER NOT NULL DEFAULT 2,
  token   TEXT NOT NULL UNIQUE,
  status  TEXT NOT NULL DEFAULT 'free'
);
CREATE UNIQUE INDEX idx_tables_token ON dining_tables(token);
CREATE INDEX idx_tables_label ON dining_tables(label);
CREATE INDEX idx_tables_status ON dining_tables(status);

CREATE TABLE customers (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL DEFAULT '',
  notes      TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_name ON customers(name);
CREATE INDEX idx_customers_created ON customers(created_at DESC);

CREATE TABLE suppliers (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL DEFAULT '',
  category   TEXT NOT NULL DEFAULT '',
  notes      TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_suppliers_name ON suppliers(name);
CREATE INDEX idx_suppliers_category ON suppliers(category);

CREATE TABLE inventory (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  unit        TEXT NOT NULL DEFAULT 'كجم',
  stock       REAL NOT NULL DEFAULT 0,
  min_stock   REAL NOT NULL DEFAULT 0,
  cost        REAL NOT NULL DEFAULT 0,
  supplier_id TEXT REFERENCES suppliers(id) ON DELETE SET NULL,
  updated_at  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_inventory_supplier ON inventory(supplier_id);
CREATE INDEX idx_inventory_name ON inventory(name);
CREATE INDEX idx_inventory_low ON inventory(name, stock);

CREATE TABLE stock_moves (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id    TEXT NOT NULL REFERENCES inventory(id) ON DELETE CASCADE,
  delta      REAL NOT NULL,
  reason     TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_stock_moves_item ON stock_moves(item_id, created_at DESC);

CREATE TABLE staff (
  id      TEXT PRIMARY KEY,
  name    TEXT NOT NULL,
  role    TEXT NOT NULL DEFAULT '',
  phone   TEXT NOT NULL DEFAULT '',
  salary  REAL NOT NULL DEFAULT 0,
  shift   TEXT NOT NULL DEFAULT '',
  active  INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX idx_staff_name ON staff(name);
CREATE INDEX idx_staff_active ON staff(active, name);

CREATE TABLE orders (
  id          TEXT PRIMARY KEY,
  code        TEXT NOT NULL,
  table_id    TEXT REFERENCES dining_tables(id) ON DELETE SET NULL,
  customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
  status      TEXT NOT NULL,
  guests      INTEGER NOT NULL DEFAULT 2,
  note        TEXT NOT NULL DEFAULT '',
  subtotal    REAL NOT NULL DEFAULT 0,
  tax         REAL NOT NULL DEFAULT 0,
  service     REAL NOT NULL DEFAULT 0,
  total       REAL NOT NULL DEFAULT 0,
  paid_with   TEXT,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  closed_at   INTEGER
);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_orders_status_created ON orders(status, created_at DESC);
CREATE INDEX idx_orders_closed ON orders(closed_at DESC);
CREATE INDEX idx_orders_table_status ON orders(table_id, status);
CREATE INDEX idx_orders_customer ON orders(customer_id, created_at DESC);
CREATE INDEX idx_orders_code ON orders(code);

CREATE TABLE order_lines (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id  TEXT,
  name_ar  TEXT NOT NULL,
  name_en  TEXT NOT NULL,
  price    REAL NOT NULL,
  qty      INTEGER NOT NULL,
  note     TEXT NOT NULL DEFAULT ''
);
CREATE INDEX idx_lines_order ON order_lines(order_id);

CREATE TABLE staff_calls (
  id         TEXT PRIMARY KEY,
  table_id   TEXT NOT NULL,
  type       TEXT NOT NULL,
  status     TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  done_at    INTEGER
);
CREATE INDEX idx_calls_status ON staff_calls(status, created_at DESC);
CREATE INDEX idx_calls_table ON staff_calls(table_id, status);

CREATE TABLE invoices (
  id            TEXT PRIMARY KEY,
  number        TEXT NOT NULL,
  order_id      TEXT,
  table_label   TEXT NOT NULL DEFAULT '',
  customer_name TEXT NOT NULL DEFAULT '',
  subtotal      REAL NOT NULL DEFAULT 0,
  tax           REAL NOT NULL DEFAULT 0,
  service       REAL NOT NULL DEFAULT 0,
  total         REAL NOT NULL DEFAULT 0,
  status        TEXT NOT NULL DEFAULT 'paid',
  paid_with     TEXT NOT NULL DEFAULT '',
  issued_at     INTEGER NOT NULL
);
CREATE UNIQUE INDEX idx_invoices_number ON invoices(number);
CREATE INDEX idx_invoices_issued ON invoices(issued_at DESC);
CREATE INDEX idx_invoices_order ON invoices(order_id);

CREATE TABLE expenses (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL DEFAULT '',
  note        TEXT NOT NULL DEFAULT '',
  amount      REAL NOT NULL DEFAULT 0,
  spent_at    INTEGER NOT NULL,
  supplier_id TEXT REFERENCES suppliers(id) ON DELETE SET NULL
);
CREATE INDEX idx_expenses_spent ON expenses(spent_at DESC);
CREATE INDEX idx_expenses_category ON expenses(category, spent_at DESC);

-- archive: closed tickets older than settings.archive_after_days are moved here
CREATE TABLE orders_archive (
  id          TEXT PRIMARY KEY,
  code        TEXT NOT NULL,
  table_id    TEXT,
  customer_id TEXT,
  status      TEXT NOT NULL,
  guests      INTEGER NOT NULL DEFAULT 2,
  note        TEXT NOT NULL DEFAULT '',
  subtotal    REAL NOT NULL DEFAULT 0,
  tax         REAL NOT NULL DEFAULT 0,
  service     REAL NOT NULL DEFAULT 0,
  total       REAL NOT NULL DEFAULT 0,
  paid_with   TEXT,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  closed_at   INTEGER,
  archived_at INTEGER NOT NULL
);
CREATE INDEX idx_orders_archive_closed ON orders_archive(closed_at DESC);
CREATE INDEX idx_orders_archive_created ON orders_archive(created_at DESC);
CREATE INDEX idx_orders_archive_customer ON orders_archive(customer_id, created_at DESC);

CREATE TABLE order_lines_archive (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL,
  item_id  TEXT,
  name_ar  TEXT NOT NULL,
  name_en  TEXT NOT NULL,
  price    REAL NOT NULL,
  qty      INTEGER NOT NULL,
  note     TEXT NOT NULL DEFAULT ''
);
CREATE INDEX idx_lines_archive_order ON order_lines_archive(order_id);

-- reports read live + archive through these views
CREATE VIEW v_orders AS
  SELECT id, code, table_id, customer_id, status, guests, note, subtotal, tax, service, total,
         paid_with, created_at, updated_at, closed_at
    FROM orders
  UNION ALL
  SELECT id, code, table_id, customer_id, status, guests, note, subtotal, tax, service, total,
         paid_with, created_at, updated_at, closed_at
    FROM orders_archive;

CREATE VIEW v_order_lines AS
  SELECT id, order_id, item_id, name_ar, name_en, price, qty, note FROM order_lines
  UNION ALL
  SELECT id, order_id, item_id, name_ar, name_en, price, qty, note FROM order_lines_archive;
