import { useSearchParams } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { rpc, useQuery, money, num } from '../lib/api'
import { dayLabel } from '../lib/format'

export default function PrintReport() {
  const [params] = useSearchParams()
  const { t, lang } = useLang()
  const date = params.get('date') || new Date().toISOString().slice(0, 10)
  const { data } = useQuery(() => rpc('reports.day', { date: `${date}T12:00:00` }), [date])
  const { data: settings } = useQuery(() => rpc('settings.get'), [])
  const symbol = settings?.symbol || 'ج.م'

  return (
    <div style={{ background: '#f1f1f1', minHeight: '100vh' }}>
      <div className="print-bar no-print">
        <span>{t('تقرير اليوم — اطبع أو احفظ PDF من المتصفح', 'Day report — print or save as PDF')}</span>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm" onClick={() => window.print()}>{t('طباعة / PDF', 'Print / PDF')}</button>
          <button className="btn btn-sm" onClick={() => window.close()}>{t('إغلاق', 'Close')}</button>
        </div>
      </div>

      {data ? (
        <div className="print-sheet">
          <div className="ph">
            <div>
              <h1>{lang === 'ar' ? settings?.nameAr : settings?.nameEn}</h1>
              <div className="sm">{lang === 'ar' ? settings?.addressAr : settings?.addressEn} · {settings?.phone}</div>
            </div>
            <div style={{ textAlign: 'end' }}>
              <div style={{ fontWeight: 700 }}>{t('تقرير يومي', 'Daily report')}</div>
              <div className="sm">{dayLabel(data.dayKey, lang)}</div>
            </div>
          </div>

          <table>
            <tbody>
              <tr><th>{t('عدد الطلبات المقفولة', 'Closed orders')}</th><td>{num(data.summary.orders)}</td><th>{t('عدد الضيوف', 'Guests')}</th><td>{num(data.summary.guests)}</td></tr>
              <tr><th>{t('إجمالي المبيعات', 'Gross sales')}</th><td>{money(data.summary.revenue, symbol)}</td><th>{t('المصاريف', 'Expenses')}</th><td>{money(data.expenses, symbol)}</td></tr>
              <tr><th>{t('الضريبة', 'Tax')}</th><td>{money(data.summary.tax, symbol)}</td><th>{t('الخدمة', 'Service')}</th><td>{money(data.summary.service, symbol)}</td></tr>
              <tr><th>{t('الصافي', 'Net')}</th><td colSpan={3}><b>{money(data.net, symbol)}</b></td></tr>
            </tbody>
          </table>

          <h2 style={{ fontSize: 16, marginTop: 20 }}>{t('الأكثر مبيعًا', 'Top items')}</h2>
          <table>
            <thead><tr><th>{t('الصنف', 'Item')}</th><th>{t('الكمية', 'Qty')}</th><th>{t('القيمة', 'Value')}</th></tr></thead>
            <tbody>
              {data.topItems.map((it: any) => (
                <tr key={it.nameAr}><td>{lang === 'ar' ? it.nameAr : it.nameEn}</td><td>{it.qty}</td><td>{money(it.total, symbol)}</td></tr>
              ))}
            </tbody>
          </table>

          <h2 style={{ fontSize: 16, marginTop: 20 }}>{t('المصاريف', 'Expenses')}</h2>
          <table>
            <thead><tr><th>{t('القسم', 'Category')}</th><th>{t('عدد', 'Entries')}</th><th>{t('القيمة', 'Amount')}</th></tr></thead>
            <tbody>
              {data.expensesByCat.map((c: any) => (
                <tr key={c.category}><td>{c.category}</td><td>{c.n}</td><td>{money(c.total, symbol)}</td></tr>
              ))}
              {!data.expensesByCat.length ? <tr><td colSpan={3}>{t('مفيش مصاريف', 'No expenses')}</td></tr> : null}
            </tbody>
          </table>

          <h2 style={{ fontSize: 16, marginTop: 20 }}>{t('حسب الطاولة', 'By table')}</h2>
          <table>
            <thead><tr><th>{t('الطاولة', 'Table')}</th><th>{t('طلبات', 'Orders')}</th><th>{t('الإيراد', 'Revenue')}</th></tr></thead>
            <tbody>
              {data.byTable.map((r: any) => (
                <tr key={r.label}><td>{r.label}</td><td>{r.orders}</td><td>{money(r.total, symbol)}</td></tr>
              ))}
            </tbody>
          </table>

          <div className="sm" style={{ marginTop: 24, color: '#666' }}>
            {t('اتطبع من سُفرة', 'Printed from Sufra')} · {new Date().toLocaleString('en-GB')}
          </div>
        </div>
      ) : <div style={{ padding: 30 }}>…</div>}
    </div>
  )
}
