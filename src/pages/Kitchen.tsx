import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LangToggle, useLang } from '../lib/i18n'
import { Logo, StatusBadge } from '../components/ui'
import { rpc, useQuery, run, clock } from '../lib/api'
import { elapsed } from '../lib/format'

export default function Kitchen() {
  const { t, lang } = useLang()
  const [tick, setTick] = useState(0)
  const { data: orders } = useQuery(() => rpc('orders.live'), [])
  const { data: calls } = useQuery(() => rpc('calls.open'), [])

  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 1000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 4000)
    return () => clearInterval(id)
  }, [])

  const list = orders || []
  const cols = [
    { key: 'new', ar: 'جديد', en: 'New', next: 'preparing', nextAr: 'ابدأ التحضير', nextEn: 'Start' },
    { key: 'preparing', ar: 'بيتحضّر', en: 'Preparing', next: 'ready', nextAr: 'جاهز', nextEn: 'Ready' },
    { key: 'ready', ar: 'جاهز', en: 'Ready', next: 'served', nextAr: 'اتقدّم', nextEn: 'Served' }
  ]

  return (
    <div className="kds">
      <div className="kds-head">
        <div className="row" style={{ gap: 12 }}>
          <Logo light size={34} />
          <div>
            <h1>{t('شاشة المطبخ', 'Kitchen display')}</h1>
            <div className="kds-clock">{new Date().toLocaleTimeString('en-GB')} · {t('تحديث تلقائي', 'auto refresh')}</div>
          </div>
        </div>
        <div className="row" style={{ gap: 14 }}>
          <div className="kds-kpi">
            <span>{t('تذاكر شغّالة', 'Open tickets')}: <b>{list.length}</b></span>
            <span>{t('نداءات', 'Calls')}: <b>{calls?.length || 0}</b></span>
          </div>
          <Link className="btn btn-sm" to="/admin">{t('لوحة التحكم', 'Admin')}</Link>
          <LangToggle light />
        </div>
      </div>

      {calls && calls.length > 0 ? (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', padding: '12px 20px 0' }}>
          {calls.map((c: any) => (
            <div key={c.id} className="row" style={{ gap: 8, background: '#FBF0D8', color: '#14201A', borderRadius: 10, padding: '7px 12px', fontSize: 13 }}>
              <b>{c.tableLabel}</b>
              <span>{c.type === 'bill' ? t('عايز الحساب', 'wants the bill') : t('بينادي الويتر', 'calling a waiter')}</span>
              <span className="muted" dir="ltr">{clock(c.createdAt)}</span>
              <button className="btn btn-sm" onClick={() => run(rpc('calls.resolve', { id: c.id }), t('تم', 'Done'))}>{t('تم', 'Done')}</button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="kds-cols">
        {cols.map((col) => {
          const items = list.filter((o: any) => o.status === col.key)
          return (
            <div key={col.key} className="kds-col">
              <div className="kds-col-head">
                <h2>{t(col.ar, col.en)}</h2>
                <span className="kds-count">{items.length}</span>
              </div>
              {items.length === 0 ? <div className="kds-empty">{t('مفيش تذاكر هنا', 'No tickets here')}</div> : null}
              {items.map((o: any) => {
                const late = Date.now() - o.createdAt > 15 * 60000
                return (
                  <div key={o.id} className="ticket">
                    <div className="ticket-perf" />
                    <div className="ticket-body">
                      <div className="ticket-top">
                        <span className="ticket-code">{o.code}</span>
                        <span className="ticket-table">{o.tableLabel || '—'}</span>
                        <span className={`ticket-timer ${late ? 'late' : ''}`} dir="ltr">{elapsed(o.createdAt)}</span>
                      </div>
                      <div className="row-between sm muted">
                        <span>{t('ضيوف', 'Guests')}: {o.guests}</span>
                        <StatusBadge status={o.status} />
                      </div>
                      <ul className="ticket-items">
                        {(o.lines || []).map((l: any) => (
                          <li key={l.id}>
                            <span className="q">{l.qty}×</span>
                            <span>{lang === 'ar' ? l.nameAr : l.nameEn}</span>
                            {l.note ? <span className="muted">· {l.note}</span> : null}
                          </li>
                        ))}
                      </ul>
                      {o.note ? <div className="ticket-note">{o.note}</div> : null}
                      <div className="ticket-actions">
                        <button className="btn btn-sm btn-primary" onClick={() => run(rpc('orders.setStatus', { id: o.id, status: col.next }), t('اتحدّثت', 'Updated'))}>
                          {t(col.nextAr, col.nextEn)}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
