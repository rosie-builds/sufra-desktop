import { NavLink, Outlet, Link } from 'react-router-dom'
import { useLang } from '../../lib/i18n'
import { Logo } from '../../components/ui'
import { rpc, useQuery, bytes, num } from '../../lib/api'

type Item = { to: string; ar: string; en: string; end?: boolean; badge?: 'calls' | 'low' }
const GROUPS: { label: [string, string]; items: Item[] }[] = [
  {
    label: ['التشغيل', 'Service'],
    items: [
      { to: '/admin', ar: 'لوحة اليوم', en: 'Today', end: true },
      { to: '/admin/orders', ar: 'الطلبات', en: 'Orders', badge: 'calls' },
      { to: '/admin/tables', ar: 'الطاولات', en: 'Tables' }
    ]
  },
  { label: ['المنيو', 'Menu'], items: [{ to: '/admin/menu', ar: 'المنيو', en: 'Menu' }] },
  {
    label: ['الأموال', 'Money'],
    items: [
      { to: '/admin/reports', ar: 'التقارير', en: 'Reports' },
      { to: '/admin/invoices', ar: 'الفواتير', en: 'Invoices' },
      { to: '/admin/expenses', ar: 'المصاريف', en: 'Expenses' }
    ]
  },
  {
    label: ['السجلات', 'Records'],
    items: [
      { to: '/admin/customers', ar: 'العملاء', en: 'Customers' },
      { to: '/admin/suppliers', ar: 'الموردين', en: 'Suppliers' },
      { to: '/admin/inventory', ar: 'المخزون', en: 'Inventory', badge: 'low' },
      { to: '/admin/staff', ar: 'الموظفين', en: 'Staff' }
    ]
  },
  {
    label: ['النظام', 'System'],
    items: [
      { to: '/admin/settings', ar: 'الإعدادات', en: 'Settings' },
      { to: '/admin/data', ar: 'البيانات والنسخ', en: 'Data & backup' }
    ]
  }
]

export default function AdminLayout() {
  const { t } = useLang()
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const { data: calls } = useQuery(() => rpc('calls.open'), [])
  const { data: inv } = useQuery(() => rpc('inventory.list', { lowOnly: true, page: 1, pageSize: 1 }), [])
  const low = inv?.totals?.low || 0
  let n = 0

  return (
    <div className="admin">
      <aside className="side">
        <div className="brand">
          <Logo light size={34} />
          <div>
            <div className="brand-name">سُفرة</div>
            <div className="brand-sub">Restaurant OS · Desktop</div>
          </div>
        </div>
        <nav className="side-nav">
          {GROUPS.map((g) => (
            <div key={g.label[1]}>
              <div className="nav-group">{t(g.label[0], g.label[1])}</div>
              {g.items.map((it) => {
                n += 1
                const badgeValue = it.badge === 'calls' ? (calls?.length || 0) : it.badge === 'low' ? low : 0
                return (
                  <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
                    <span className="n">{String(n).padStart(2, '0')}</span>
                    {t(it.ar, it.en)}
                    {badgeValue > 0 ? <span className="nav-badge">{badgeValue}</span> : null}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <Link to="/kitchen" style={{ color: 'rgba(246,239,227,.8)' }}>→ {t('شاشة المطبخ', 'Kitchen display')}</Link>
          <div style={{ marginTop: 8 }}>
            <Link to="/" style={{ color: 'rgba(246,239,227,.55)' }}>← {t('صفحة العرض', 'Showcase page')}</Link>
          </div>
          {info ? (
            <div style={{ marginTop: 10, lineHeight: 1.5 }}>
              <div>{t('قاعدة البيانات', 'Database')}: <span className="iso">{bytes(info.dbBytes)}</span></div>
              <div>{t('طلبات', 'Orders')}: <span className="iso">{num(info.counts.orders)}</span></div>
              <div>{t('مؤرشفة', 'Archived')}: <span className="iso">{num(info.counts.archived)}</span></div>
              <div style={{ opacity: 0.7 }}><span className="iso">{String(info.journalMode).toUpperCase()}</span> · <span className="iso">v{info.version}</span></div>
            </div>
          ) : null}
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
