'use strict'
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron')
const path = require('path')
const fs = require('fs')

const { openDatabase } = require('./db/index')
const { seedIfEmpty, seedDemo } = require('./db/seed')
const buildApi = require('./db/queries')
const backup = require('./db/backup')
const { seedStress } = require('./db/stress')

const isDev = !!process.env.SUFRA_DEV_URL
app.setName('Sufra')
if (process.env.SUFRA_USER_DATA) app.setPath('userData', process.env.SUFRA_USER_DATA)

let win = null
let db = null
let api = null

const dbPath = () => process.env.SUFRA_DB_PATH || path.join(app.getPath('userData'), 'data', 'sufra.db')
const backupDir = () => path.join(app.getPath('userData'), 'backups')

function stamp() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`
}

async function saveDialog(defaultName, filters) {
  const res = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), defaultName), filters })
  return res.canceled ? null : res.filePath
}

function registerIpc() {
  const handlers = { ...api }

  handlers['backup.export'] = async (p = {}) => {
    const kind = p.kind || 'backup'
    let target = p.path
    if (!target) {
      const map = {
        backup: [`sufra-backup-${stamp()}.json`, [{ name: 'Sufra backup', extensions: ['json'] }]],
        sqlite: [`sufra-db-${stamp()}.db`, [{ name: 'SQLite', extensions: ['db'] }]],
        'orders-json': [`sufra-orders-${stamp()}.json`, [{ name: 'JSON', extensions: ['json'] }]],
        'orders-csv': [`sufra-orders-${stamp()}.csv`, [{ name: 'CSV', extensions: ['csv'] }]],
        'menu-json': [`sufra-menu-${stamp()}.json`, [{ name: 'JSON', extensions: ['json'] }]],
        'menu-csv': [`sufra-menu-${stamp()}.csv`, [{ name: 'CSV', extensions: ['csv'] }]]
      }
      const [name, filters] = map[kind] || map.backup
      target = await saveDialog(name, filters)
      if (!target) return { canceled: true }
    }
    if (kind === 'backup') return backup.writeBackup(db, target)
    if (kind === 'sqlite') return backup.writeSqliteSnapshot(db, target)
    if (kind.startsWith('orders')) return backup.exportOrders(db, { format: kind.endsWith('csv') ? 'csv' : 'json', from: p.from, to: p.to, targetPath: target })
    if (kind.startsWith('menu')) return backup.exportMenu(db, { format: kind.endsWith('csv') ? 'csv' : 'json', targetPath: target })
    throw new Error('نوع تصدير غير معروف: ' + kind)
  }

  handlers['backup.pickFile'] = async () => {
    const res = await dialog.showOpenDialog(win, {
      title: 'اختار ملف النسخة الاحتياطية',
      properties: ['openFile'],
      filters: [{ name: 'Sufra backup', extensions: ['json', 'db'] }]
    })
    return res.canceled ? { canceled: true } : { path: res.filePaths[0] }
  }

  handlers['backup.inspect'] = (p = {}) => backup.inspect(p.path)
  handlers['backup.apply'] = (p = {}) => backup.applyImport(db, p.path, backupDir())

  handlers['app.info'] = () => ({ ...api['meta.info'](), userData: app.getPath('userData'), backups: backupDir(), versions: { electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node } })
  handlers['app.revealDb'] = () => { shell.showItemInFolder(db.name); return { ok: true } }
  handlers['app.revealPath'] = (p = {}) => { shell.showItemInFolder(p.path); return { ok: true } }
  handlers['app.openPath'] = async (p = {}) => { await shell.openPath(p.path); return { ok: true } }
  handlers['app.openExternal'] = async (p = {}) => { await shell.openExternal(p.url); return { ok: true } }

  handlers['maintenance.resetDemo'] = () => {
    const run = db.transaction(() => {
      for (const t of ['order_lines', 'orders', 'order_lines_archive', 'orders_archive', 'staff_calls', 'invoices', 'expenses', 'stock_moves', 'inventory', 'staff', 'suppliers', 'customers', 'dining_tables', 'items', 'categories', 'settings']) {
        db.prepare(`DELETE FROM ${t}`).run()
      }
    })
    run()
    seedDemo(db)
    return { ok: true }
  }
  handlers['stress.seed'] = (p = {}) => seedStress(db, { orders: Number(p.orders) || 50000, months: Number(p.months) || 18 })

  ipcMain.handle('sufra:call', async (_e, method, payload) => {
    const fn = handlers[method]
    if (!fn) throw new Error('طريقة غير معروفة: ' + method)
    try {
      return await fn(payload || {})
    } catch (err) {
      // surface a clean message to the renderer
      throw new Error(err && err.message ? err.message : String(err))
    }
  })
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#F6EFE3',
    show: false,
    title: 'سُفرة — نظام مطعم',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false
    }
  })
  win.once('ready-to-show', () => win.show())
  if (isDev) {
    win.loadURL(process.env.SUFRA_DEV_URL)
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.on('closed', () => { win = null })
}

function buildMenu() {
  const template = [
    {
      label: 'سُفرة',
      submenu: [
        { label: 'إعادة تحميل', accelerator: 'CmdOrCtrl+R', click: () => win && win.reload() },
        { label: 'أدوات المطوّر', accelerator: 'CmdOrCtrl+Shift+I', visible: isDev, click: () => win && win.webContents.toggleDevTools() },
        { type: 'separator' },
        { label: 'مكان قاعدة البيانات', click: () => shell.showItemInFolder(db.name) },
        { type: 'separator' },
        { label: 'خروج', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
      ]
    },
    { label: 'تعديل', submenu: [{ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] }
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus() }
  })

  app.whenReady().then(() => {
    const file = dbPath()
    fs.mkdirSync(path.dirname(file), { recursive: true })
    db = openDatabase(file)
    seedIfEmpty(db)
    api = buildApi(db)
    registerIpc()
    buildMenu()
    createWindow()

    // keep the live tables small: move old closed tickets to the archive
    setTimeout(() => {
      try {
        const res = api['maintenance.archive']({})
        if (res.moved) console.log(`[archive] moved ${res.moved} closed tickets`)
      } catch (e) { console.error('[archive] failed', e) }
    }, 1200)
  })

  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
  app.on('before-quit', () => { try { if (db && db.open) db.close() } catch {} })
}
