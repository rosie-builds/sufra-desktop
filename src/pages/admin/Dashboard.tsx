import { Link } from 'react-router-dom'
import { useLang } from '../../lib/i18n'
import { Stat, StatusBadge, MiniStat, Empty } from '../../components/ui'
import { rpc, useQuery, money, num, clock, dateTime } from '../../lib/api'
import { hourLabel } from '../../lib/format'

export default function Dashboard() {
  const { t, lang } = useLang()
  const { data: dash, error } = useQuery(() => rpc('dashboard.today'), [])
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const symbol = info?.settings?.symbol || 'ج.م'

  if (error) return <Empty>{error}</Empty>
  if (!dash) return <div className="muted">…</div>

  const maxHour = Math.max(1, ...dash.byHour.map((h: any) => h.total))
  const maxCat = Math.max(1, ...dash.byCategory.map((c: any) => c.total))

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1>{t('لوحة اليوم', 'Today')}</h1>
          <p>{t('أرقام النهاردة محسوبة في SQL مباشرة من قاعدة البيانات', 'Today’s numbers, computed in SQL straight from the database')} · {dash.queryMs}ms</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link className="btn btn-sm" to="/kitchen">{t('شاشة المطبخ', 'Kitchen')}</Link>
          <Link className="btn btn-sm" to="/admin/reports">{t('تقرير اليوم', 'Day report')}</Link>
          <Link className="btn btn-sm btn-primary" to="/admin/orders">{t('الطلبات', 'Orders')}</Link>
        </div>
      </div>

      <div className="stats">
        <Stat k={t('إيراد اليوم', 'Revenue today')} v={money(dash.summary.revenue, symbol)} s={`${dash.summary.orders} ${t('طلب مقفول', 'closed orders')}`} accent />
        <Stat k={t('صافي بعد المصاريف', 'Net after expenses')} v={money(dash.net, symbol)} s={`${t('مصاريف', 'expenses')} ${money(dash.expenses, symbol)}`} />
        <Stat k={t('متوسط الفاتورة', 'Average ticket')} v={money(dash.summary.avgTicket, symbol)} s={`${num(dash.summary.guests)} ${t('ضيف', 'guests')}`} />
        <Stat k={t('طلبات شغّالة', 'Live orders')} v={num(dash.live.orders)} s={money(dash.live.value, symbol)} />
      </div>

      <div className="stat-row" style={{ marginBottom: 20 }}>
        <MiniStat k={t('طاولات مشغولة', 'Tables busy')} v={`${dash.tables.occupied || 0} / ${dash.tables.total}`} />
        <MiniStat k={t('نداءات مفتوحة', 'Open calls')} v={num(dash.calls)} />
        <MiniStat k={t('أصناف تحت الحد', 'Low stock items')} v={num(dash.lowStock)} />
        <MiniStat k={t('طلبات مؤرشفة', 'Archived tickets')} v={num(info?.counts.archived || 0)} />
        <MiniStat k={t('حجم القاعدة', 'Database')} v={`${((info?.dbBytes || 0) / 1048576).toFixed(1)} MB`} />
      </div>

      <div className="grid-2">
        <div className="col" style={{ gap: 16 }}>
          <div className="panel">
            <div className="panel-head">
              <h2>{t('الطلبات الأخيرة', 'Recent orders')}</h2>
              <Link className="sm muted" to="/admin/orders">{t('الكل', 'All')} →</Link>
            </div>
            <div className="panel-body" style={{ padding: 0 }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{t('الكود', 'Code')}</th>
                    <th>{t('الطاولة', 'Table')}</th>
                    <th>{t('الوقت', 'Time')}</th>
                    <th>{t('الحالة', 'Status')}</th>
                    <th className="t-right">{t('الإجمالي', 'Total')}</th>
                  </tr>
                </thead>
                <tbody>
                  {dash.recent.map((o: any) => (
                    <tr key={o.id}>
                      <td className="cell-strong">{o.code}</td>
                      <td>{o.tableLabel || '—'}</td>
                      <td className="num" dir="ltr">{clock(o.createdAt)}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td className="t-right num cell-strong">{money(o.total, symbol)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2>{t('المبيعات بالساعة', 'Sales by hour')}</h2></div>
            <div className="panel-body">
              {dash.byHour.length === 0 ? <Empty>{t('لسه مفيش مبيعات النهاردة', 'No sales yet today')}</Empty> : null}
              {dash.byHour.map((h: any) => (
                <div className="bar-row" key={h.hour}>
                  <span className="lab" dir="ltr">{hourLabel(h.hour)}</span>
                  <span className="track"><span className="fill" style={{ width: `${(h.total / maxHour) * 100}%` }} /></span>
                  <span className="val num">{money(h.total, symbol)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="panel">
            <div className="panel-head"><h2>{t('الأكثر مبيعًا', 'Top sellers')}</h2></div>
            <div className="panel-body">
              {dash.topItems.length === 0 ? <Empty>{t('مفيش بيانات', 'No data yet')}</Empty> : null}
              {dash.topItems.map((it: any, i: number) => (
                <div className="bar-row" key={it.nameAr}>
                  <span className="lab">{lang === 'ar' ? it.nameAr : it.nameEn}</span>
                  <span className="track"><span className="fill alt" style={{ width: `${(it.qty / Math.max(1, dash.topItems[0].qty)) * 100}%` }} /></span>
                  <span className="val num">{it.qty}×</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2>{t('حسب القسم', 'By category')}</h2></div>
            <div className="panel-body">
              {dash.byCategory.map((c: any) => (
                <div className="bar-row" key={c.nameAr}>
                  <span className="lab">{lang === 'ar' ? c.nameAr : c.nameEn}</span>
                  <span className="track"><span className="fill" style={{ width: `${(c.total / maxCat) * 100}%` }} /></span>
                  <span className="val num">{money(c.total, symbol)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2>{t('آخر نسخة احتياطية', 'Housekeeping')}</h2></div>
            <div className="panel-body col" style={{ gap: 8 }}>
              <div className="row-between sm"><span className="muted">{t('أرشفة تلقائية بعد', 'Auto-archive after')}</span><b>{info?.archiveAfterDays} {t('يوم', 'days')}</b></div>
              <div className="row-between sm"><span className="muted">{t('طلبات في الجداول الحيّة', 'Rows in live tables')}</span><b className="num">{num(info?.counts.orders || 0)}</b></div>
              <div className="row-between sm"><span className="muted">{t('مؤرشفة', 'Archived')}</span><b className="num">{num(info?.counts.archived || 0)}</b></div>
              <Link className="btn btn-sm" to="/admin/data" style={{ marginTop: 4 }}>{t('نسخ / استيراد / تصدير', 'Backup / import / export')}</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
