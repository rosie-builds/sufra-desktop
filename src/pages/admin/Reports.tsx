import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../../lib/i18n'
import { Stat, Empty, MiniStat } from '../../components/ui'
import { rpc, useQuery, money, num, dayKey, startOfDay, run, toast } from '../../lib/api'
import { hourLabel } from '../../lib/format'

export default function Reports() {
  const { t, lang } = useLang()
  const nav = useNavigate()
  const [date, setDate] = useState(dayKey(Date.now()))
  const { data } = useQuery(() => rpc('reports.day', { date: `${date}T12:00:00` }), [date])
  const { data: series } = useQuery(
    () => rpc('reports.range', { from: startOfDay(Date.now()) - 29 * 86400000, to: Date.now() + 60000 }),
    []
  )
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const symbol = info?.settings?.symbol || 'ج.م'
  const maxHour = Math.max(1, ...(data?.byHour || []).map((h: any) => h.total))
  const maxCat = Math.max(1, ...(data?.byCategory || []).map((c: any) => c.total))
  const maxDay = Math.max(1, ...(series || []).map((d: any) => d.revenue))

  const dayStart = useMemo(() => new Date(`${date}T00:00:00`).getTime(), [date])

  async function exportAs(kind: 'orders-json' | 'orders-csv') {
    const res = await run(rpc('backup.export', { kind, from: dayStart, to: dayStart + 86400000 }))
    if (res && !res.canceled) toast(`${t('اتحفظ', 'Saved')}: ${res.path}`)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('الأموال', 'Money')}</div>
          <h1>{t('التقارير', 'Reports')}</h1>
          <p>{t('تقرير اليوم محسوب بـ SQL — المبيعات والمصاريف والصافي', 'The day report is computed in SQL: sales, expenses, net')}</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: 160 }} />
          <button className="btn btn-sm" onClick={() => nav(`/print/report?date=${date}`)}>{t('طباعة / PDF', 'Print / PDF')}</button>
          <button className="btn btn-sm" onClick={() => exportAs('orders-json')}>JSON</button>
          <button className="btn btn-sm" onClick={() => exportAs('orders-csv')}>CSV</button>
        </div>
      </div>

      {!data ? <div className="muted">…</div> : (
        <>
          <div className="stats">
            <Stat k={t('إيراد اليوم', 'Revenue')} v={money(data.summary.revenue, symbol)} s={`${data.summary.orders} ${t('طلب', 'orders')}`} accent />
            <Stat k={t('المصاريف', 'Expenses')} v={money(data.expenses, symbol)} s={`${data.expensesCount} ${t('بند', 'entries')}`} />
            <Stat k={t('الصافي', 'Net')} v={money(data.net, symbol)} s={data.net >= 0 ? t('ربح', 'profit') : t('خسارة', 'loss')} />
            <Stat k={t('متوسط الفاتورة', 'Avg ticket')} v={money(data.summary.orders ? data.summary.revenue / data.summary.orders : 0, symbol)} s={`${num(data.summary.guests)} ${t('ضيف', 'guests')}`} />
          </div>

          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div className="panel">
              <div className="panel-head"><h2>{t('المبيعات بالساعة', 'Sales by hour')}</h2></div>
              <div className="panel-body">
                {!data.byHour.length ? <Empty>{t('مفيش مبيعات في اليوم ده', 'No sales this day')}</Empty> : null}
                {data.byHour.map((h: any) => (
                  <div className="bar-row" key={h.hour}>
                    <span className="lab" dir="ltr">{hourLabel(h.hour)}</span>
                    <span className="track"><span className="fill" style={{ width: `${(h.total / maxHour) * 100}%` }} /></span>
                    <span className="val num">{money(h.total, symbol)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="panel">
              <div className="panel-head"><h2>{t('المصاريف بالأقسام', 'Expenses by category')}</h2></div>
              <div className="panel-body">
                {!data.expensesByCat.length ? <Empty>{t('مفيش مصاريف مسجلة', 'No expenses logged')}</Empty> : null}
                {data.expensesByCat.map((c: any) => (
                  <div className="bar-row" key={c.category}>
                    <span className="lab">{c.category}</span>
                    <span className="track"><span className="fill alt" style={{ width: `${(c.total / Math.max(1, data.expensesByCat[0].total)) * 100}%` }} /></span>
                    <span className="val num">{money(c.total, symbol)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="col" style={{ gap: 16 }}>
              <div className="panel">
                <div className="panel-head"><h2>{t('أفضل الأصناف', 'Top items')}</h2></div>
                <div className="panel-body" style={{ padding: 0 }}>
                  <table className="tbl">
                    <thead><tr><th>{t('الصنف', 'Item')}</th><th className="t-center">{t('الكمية', 'Qty')}</th><th className="t-right">{t('القيمة', 'Value')}</th></tr></thead>
                    <tbody>
                      {data.topItems.map((it: any) => (
                        <tr key={it.nameAr}>
                          <td className="cell-strong">{lang === 'ar' ? it.nameAr : it.nameEn}</td>
                          <td className="t-center num">{it.qty}</td>
                          <td className="t-right num">{money(it.total, symbol)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!data.topItems.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش بيانات', 'No data')}</Empty></div> : null}
                </div>
              </div>

              <div className="panel">
                <div className="panel-head"><h2>{t('آخر ٣٠ يوم', 'Last 30 days')}</h2></div>
                <div className="panel-body" style={{ padding: 0 }}>
                  <table className="tbl">
                    <thead><tr><th>{t('اليوم', 'Day')}</th><th className="t-center">{t('طلبات', 'Orders')}</th><th className="t-right">{t('إيراد', 'Revenue')}</th><th className="t-right">{t('مصاريف', 'Expenses')}</th><th className="t-right">{t('صافي', 'Net')}</th></tr></thead>
                    <tbody>
                      {(series || []).slice(0, 12).map((d: any) => (
                        <tr key={d.day}>
                          <td className="num" dir="ltr">{d.day}</td>
                          <td className="t-center num">{d.orders}</td>
                          <td className="t-right num">{money(d.revenue, symbol)}</td>
                          <td className="t-right num">{money(d.expenses, symbol)}</td>
                          <td className="t-right num cell-strong" style={{ color: d.net >= 0 ? 'var(--ok)' : 'var(--danger)' }}>{money(d.net, symbol)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="col" style={{ gap: 16 }}>
              <div className="panel">
                <div className="panel-head"><h2>{t('حسب الطاولة', 'By table')}</h2></div>
                <div className="panel-body" style={{ padding: 0 }}>
                  <table className="tbl">
                    <thead><tr><th>{t('الطاولة', 'Table')}</th><th className="t-center">{t('طلبات', 'Orders')}</th><th className="t-right">{t('الإيراد', 'Revenue')}</th></tr></thead>
                    <tbody>
                      {data.byTable.map((r: any) => (
                        <tr key={r.label}><td className="cell-strong">{r.label}</td><td className="t-center num">{r.orders}</td><td className="t-right num">{money(r.total, symbol)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                  {!data.byTable.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش', 'None')}</Empty></div> : null}
                </div>
              </div>

              <div className="panel">
                <div className="panel-head"><h2>{t('فواتير اليوم', "Today's invoices")}</h2></div>
                <div className="panel-body" style={{ padding: 0, maxHeight: 320, overflow: 'auto' }}>
                  <table className="tbl">
                    <thead><tr><th>{t('الرقم', 'No.')}</th><th>{t('الطاولة', 'Table')}</th><th className="t-right">{t('الإجمالي', 'Total')}</th></tr></thead>
                    <tbody>
                      {data.invoices.map((inv: any) => (
                        <tr key={inv.id}><td dir="ltr">{inv.number}</td><td>{inv.tableLabel || '—'}</td><td className="t-right num">{money(inv.total, symbol)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                  {!data.invoices.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش فواتير', 'No invoices')}</Empty></div> : null}
                </div>
              </div>

              <div className="panel">
                <div className="panel-head"><h2>{t('حسب القسم', 'By category')}</h2></div>
                <div className="panel-body">
                  {data.byCategory.map((c: any) => (
                    <div className="bar-row" key={c.nameAr}>
                      <span className="lab">{lang === 'ar' ? c.nameAr : c.nameEn}</span>
                      <span className="track"><span className="fill" style={{ width: `${(c.total / maxCat) * 100}%` }} /></span>
                      <span className="val num">{money(c.total, symbol)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )
}
