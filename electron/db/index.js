'use strict'
const fs = require('fs')
const path = require('path')
const Database = require('better-sqlite3')

const MIGRATIONS_DIR = path.join(__dirname, 'migrations')

/** snake_case row -> camelCase object */
function cam(row) {
  if (!row) return row
  const out = {}
  for (const k of Object.keys(row)) {
    const key = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
    out[key] = row[k]
  }
  return out
}
const camAll = (rows) => rows.map(cam)

function openDatabase(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  const db = new Database(dbPath)
  // WAL keeps readers from blocking the writer; NORMAL is the right durability
  // trade for a local POS (a power cut can lose the last second, not the file).
  db.pragma('journal_mode = WAL')
  db.pragma('synchronous = NORMAL')
  db.pragma('foreign_keys = ON')
  db.pragma('temp_store = MEMORY')
  db.pragma('cache_size = -16000') // 16 MB page cache
  db.pragma('busy_timeout = 5000')
  migrate(db)
  return db
}

function migrate(db) {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d+_.*\.sql$/.test(f))
    .sort()
  let current = db.pragma('user_version', { simple: true })
  for (const file of files) {
    const version = parseInt(file.split('_')[0], 10)
    if (version <= current) continue
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
    const run = db.transaction(() => {
      db.exec(sql)
      db.pragma(`user_version = ${version}`)
    })
    run()
    current = version
  }
}

module.exports = { openDatabase, cam, camAll, MIGRATIONS_DIR }
