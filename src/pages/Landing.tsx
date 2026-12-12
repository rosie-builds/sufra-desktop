import { Link } from 'react-router-dom'
import { LangToggle, useLang } from '../lib/i18n'
import { Logo } from '../components/ui'
import { rpc, useQuery, bytes, num, money } from '../lib/api'

export default function Landing() {
  const { t, lang } = useLang()
  const { data: info } = useQuery(() => rpc('app.info'), [])
  const { data: tables } = useQuery(() => rpc('tables.list'), [])
  const { data: live } = useQuery(() => rpc('orders.list', { open: true, page: 1, pageSize: 1 }), [])
  const { data: dash } = useQuery(() => rpc('dashboard.today'), [])
  const firstTable = tables?.[0]
  const guestHref = firstTable ? `/t/${firstTable.token}` : '/t/sufra-t01'

  return (
    <div className="landing">
      <div className="land-top">
        <div className="brand">
          <Logo />
          <div>
            <div className="brand-name">{t('سُفرة', 'Sufra')}</div>
            <div className="brand-sub">{t('نظام مطعم · نسخة سطح المكتب', 'Restaurant OS · Desktop')}</div>
          </div>
        </div>
        <div className="row">
          <span className="stamp" style={{ color: 'var(--clay)' }}>
            {t('نسخة تجريبية', 'Demo build')}
          </span>
          <LangToggle />
        </div>
      </div>

      <div className="land-hero">
        <div className="eyebrow">{t('من الطاولة للمطبخ للفاتورة', 'Table → kitchen → bill')}</div>
        <h1 className="land-title" style={{ maxWidth: '26ch', lineHeight: 1.08 }}>
          {t('نظام مطعم ', 'A restaurant system ')}
          <em>{t('بيشتغل من أول طاولة', 'that works from the first table')}</em>
        </h1>
        <p className="land-lede">
          {t(
            'كل طاولة ليها QR خاص، العميل يطلب من موبايله، الأوردر يوصل شاشة المطبخ في نفس اللحظة، والكاشير يقفل الفاتورة ويطلع تقرير اليوم. النسخة دي برنامج ويندوز بقاعدة بيانات SQLite على الجهاز.',
            'Every table gets its own QR, guests order from their phone, the ticket lands on the kitchen screen instantly, and the cashier closes the bill and pulls the day report. This build is a Windows app with a local SQLite database.'
          )}
        </p>
        <div className="row wrap" style={{ marginTop: 18, gap: 10 }}>
          <Link className="btn btn-primary btn-lg" to={guestHref}>{t('جرّب كعميل', 'Try as a guest')}</Link>
          <Link className="btn btn-lg" to="/kitchen">{t('شاشة المطبخ', 'Kitchen screen')}</Link>
          <Link className="btn btn-ink btn-lg" to="/admin">{t('لوحة التحكم', 'Admin dashboard')}</Link>
        </div>
        <div className="row wrap sm muted" style={{ marginTop: 14, gap: 16 }}>
          <span>{t('طاولات مسجّلة', 'Tables')}: <b>{tables?.length ?? 0}</b></span>
          <span>{t('طلبات شغّالة دلوقتي', 'Live orders')}: <b>{live?.total ?? 0}</b></span>
          <span>{t('إيراد النهاردة', "Today's revenue")}: <b>{dash ? money(dash.summary.revenue, info?.settings?.symbol) : '—'}</b></span>
          <span>{t('قاعدة البيانات', 'Database')}: <b className="iso">{info ? bytes(info.dbBytes) : '—'}</b></span>
        </div>
      </div>

      <div className="land-grid">
        <div className="role-card">
          <div className="role-num">01 · {t('العميل', 'Guest')}</div>
          <h3>{t('يطلب من موبايله', 'Orders from the phone')}</h3>
          <ul className="role-list">
            <li>{t('يفتح الطاولة بمسح الـ QR', 'Opens the table by scanning the QR')}</li>
            <li>{t('يتصفح المنيو ويضيف للطلب', 'Browses the menu and builds an order')}</li>
            <li>{t('يتبع حالة الطلب لحظة بلحظة', 'Follows the ticket status live')}</li>
            <li>{t('ينادي الويتر أو يطلب الحساب', 'Calls the waiter or asks for the bill')}</li>
          </ul>
          <Link className="btn btn-sm" to={guestHref} style={{ alignSelf: 'flex-start', marginTop: 4 }}>{t('افتح طاولة', 'Open a table')}</Link>
        </div>

        <div className="role-card">
          <div className="role-num">02 · {t('المطبخ', 'Kitchen')}</div>
          <h3>{t('شاشة حيّة', 'Live display')}</h3>
          <ul className="role-list">
            <li>{t('التذاكر تظهر لحظة الإرسال', 'Tickets appear the moment they are sent')}</li>
            <li>{t('جديد ← بيتحضّر ← جاهز', 'New → preparing → ready')}</li>
            <li>{t('مؤقت لكل تذكرة', 'A timer on every ticket')}</li>
            <li>{t('نداءات الويتر في شريط منفصل', 'Staff calls in their own strip')}</li>
          </ul>
          <Link className="btn btn-sm" to="/kitchen" style={{ alignSelf: 'flex-start', marginTop: 4 }}>{t('افتح الشاشة', 'Open display')}</Link>
        </div>

        <div className="role-card">
          <div className="role-num">03 · {t('الإدارة', 'Admin')}</div>
          <h3>{t('كل حاجة في مكان', 'Everything in place')}</h3>
          <ul className="role-list">
            <li>{t('منيو وأقسام وأسعار وتوفّر', 'Menu, categories, prices, availability')}</li>
            <li>{t('طلبات وفواتير ومصاريف', 'Orders, invoices, expenses')}</li>
            <li>{t('عملاء وموردين ومخزون وموظفين', 'Customers, suppliers, stock, staff')}</li>
            <li>{t('نسخ احتياطي واستيراد وتصدير', 'Backup, import and export')}</li>
          </ul>
          <Link className="btn btn-sm" to="/admin" style={{ alignSelf: 'flex-start', marginTop: 4 }}>{t('افتح اللوحة', 'Open dashboard')}</Link>
        </div>
      </div>

      <div className="land-foot">
        <span dir="ltr">{info?.dbPath}</span>
        <span dir="ltr">
          {t('إلكترون', 'Electron')} {info?.versions?.electron || ''} · SQLite ({String(info?.journalMode || '').toUpperCase()}) · v{info?.version || '1.0.0'} · {lang === 'ar' ? 'عربي / English' : 'Arabic / English'}
        </span>
      </div>
    </div>
  )
}
