import { useMemo, useState } from 'react'
import { useLang } from '../../lib/i18n'
import { Modal, Pager, StatusBadge, Empty, useVirtualRows, Spacer } from '../../components/ui'
import { rpc, useQuery, run, money, clock, dateTime, startOfDay, refresh } from '../../lib/api'

const STATUSES: { v: string; ar: string; en: string }[] = [
  { v: 'all', ar: 'الكل', en: 'All' },
  { v: 'open', ar: 'شغّالة', en: 'Open' },
  { v: 'new', ar: 'جديد', en: 'New' },
  { v: 'preparing', ar: 'بيتحضّر', en: 'Preparing' },
  { v: 'ready', ar: 'جاهز', en: 'Ready' },
  { v: 'closed', ar: 'مقفول', en: 'Closed' }
]

export default function Orders() {
  const { t, lang } = useLang()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'all'>('all')
  const [openId, setOpenId] = useState<string | null>(null)

  const bounds = useMemo(() => {
    const now = Date.now()
    if (range === 'today') return { from: startOfDay(now), to: startOfDay(now) + 86400000 }
    if (range === '7d') return { from: startOfDay(now) - 6 * 86400000, to: now + 60000 }
    if (range === '30d') return { from: startOfDay(now) - 29 * 86400000, to: now + 60000 }
    return {}
  }, [range])

  const payload = { page, pageSize, status, q, open: status === 'open', ...bounds }
  const { data } = useQuery(() => rpc('orders.list', payload), [page, pageSize, status, q, range])
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const symbol = info?.settings?.symbol || 'ج.م'
  const rows = data?.rows || []
  const virt = useVirtualRows(rows.length, 49, rows.length > 60)

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('التشغيل', 'Service')}</div>
          <h1>{t('الطلبات', 'Orders')}</h1>
          <p>{t('قائمة بصفحات من قاعدة البيانات — مفيش تحميل كامل للجدول', 'Paged straight from SQLite — no full-table load')}</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm" onClick={() => { refresh() }}>{t('تحديث', 'Refresh')}</button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="toolbar">
            <div className="search">
              <input className="input" placeholder={t('كود / طاولة / عميل', 'code / table / customer')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
            </div>
            <div className="seg">
              {STATUSES.map((s) => (
                <button key={s.v} aria-pressed={status === s.v} onClick={() => { setStatus(s.v); setPage(1) }}>{t(s.ar, s.en)}</button>
              ))}
            </div>
            <select className="select-sm" value={range} onChange={(e) => { setRange(e.target.value as any); setPage(1) }}>
              <option value="all">{t('كل الفترات', 'All time')}</option>
              <option value="today">{t('النهاردة', 'Today')}</option>
              <option value="7d">{t('٧ أيام', '7 days')}</option>
              <option value="30d">{t('٣٠ يوم', '30 days')}</option>
            </select>
          </div>
          <div className="sm muted num">{(data?.total || 0).toLocaleString('en-US')} {t('طلب', 'orders')}</div>
        </div>

        <div className="vwrap" ref={virt.ref}>
          <table className="tbl">
            <thead style={{ position: 'sticky', top: 0, background: 'var(--paper)', zIndex: 2 }}>
              <tr>
                <th>{t('الكود', 'Code')}</th>
                <th>{t('الطاولة', 'Table')}</th>
                <th>{t('العميل', 'Customer')}</th>
                <th>{t('الأصناف', 'Items')}</th>
                <th>{t('الحالة', 'Status')}</th>
                <th>{t('الوقت', 'Time')}</th>
                <th className="t-right">{t('الإجمالي', 'Total')}</th>
              </tr>
            </thead>
            <tbody>
              <Spacer height={virt.topPad} />
              {rows.slice(virt.start, virt.end).map((o: any) => (
                <tr key={o.id} style={{ cursor: 'pointer', height: 49 }} onClick={() => setOpenId(o.id)}>
                  <td className="cell-strong">{o.code}</td>
                  <td>{o.tableLabel || '—'}</td>
                  <td>{o.customerName || <span className="muted">—</span>}</td>
                  <td className="num">{o.itemCount || 0}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="num cell-sub" dir="ltr">{dateTime(o.createdAt)}</td>
                  <td className="t-right num cell-strong">{money(o.total, symbol)}</td>
                </tr>
              ))}
              <Spacer height={virt.bottomPad} />
            </tbody>
          </table>
          {!rows.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش طلبات بالفلتر ده', 'No orders match this filter')}</Empty></div> : null}
        </div>

        <Pager
          page={page}
          pageSize={pageSize}
          total={data?.total || 0}
          onPage={setPage}
          onPageSize={(n) => { setPageSize(n); setPage(1) }}
        />
      </div>

      <OrderDetail id={openId} onClose={() => setOpenId(null)} symbol={symbol} />
    </>
  )
}

function OrderDetail({ id, onClose, symbol }: { id: string | null; onClose: () => void; symbol: string }) {
  const { t, lang } = useLang()
  const { data } = useQuery(() => (id ? rpc('orders.get', { id }) : Promise.resolve(null)), [id])
  if (!id) return null
  return (
    <Modal open={!!id} onClose={onClose} title={data ? `${t('طلب', 'Order')} ${data.code}` : '…'} wide>
      {!data ? <div className="muted">…</div> : (
        <>
          <div className="row wrap" style={{ gap: 18, marginBottom: 12 }}>
            <div><div className="tiny muted">{t('الطاولة', 'Table')}</div><b>{data.tableLabel || '—'}</b></div>
            <div><div className="tiny muted">{t('الضيوف', 'Guests')}</div><b>{data.guests}</b></div>
            <div><div className="tiny muted">{t('الحالة', 'Status')}</div><StatusBadge status={data.status} /></div>
            <div><div className="tiny muted">{t('الوقت', 'Time')}</div><b className="num" dir="ltr">{dateTime(data.createdAt)}</b></div>
            <div><div className="tiny muted">{t('العميل', 'Customer')}</div><b>{data.customerName || '—'}</b></div>
          </div>
          <table className="tbl">
            <thead><tr><th>{t('الصنف', 'Item')}</th><th className="t-center">{t('الكمية', 'Qty')}</th><th className="t-right">{t('السعر', 'Price')}</th><th className="t-right">{t('الإجمالي', 'Total')}</th></tr></thead>
            <tbody>
              {data.lines.map((l: any) => (
                <tr key={l.id}>
                  <td>{lang === 'ar' ? l.nameAr : l.nameEn}{l.note ? <span className="cell-sub"> · {l.note}</span> : null}</td>
                  <td className="t-center num">{l.qty}</td>
                  <td className="t-right num">{money(l.price, symbol)}</td>
                  <td className="t-right num">{money(l.price * l.qty, symbol)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 12 }}>
            <div className="cart-total-row"><span>{t('المجموع', 'Subtotal')}</span><span className="num">{money(data.subtotal, symbol)}</span></div>
            <div className="cart-total-row"><span>{t('ضريبة', 'Tax')}</span><span className="num">{money(data.tax, symbol)}</span></div>
            <div className="cart-total-row"><span>{t('خدمة', 'Service')}</span><span className="num">{money(data.service, symbol)}</span></div>
            <div className="cart-total-row grand"><span>{t('الإجمالي', 'Total')}</span><span className="num">{money(data.total, symbol)}</span></div>
          </div>
          {data.status !== 'closed' ? (
            <div className="row wrap" style={{ marginTop: 14, gap: 8 }}>
              {['preparing', 'ready', 'served'].map((s) => (
                <button key={s} className="btn btn-sm" onClick={() => run(rpc('orders.setStatus', { id: data.id, status: s }), t('اتحدّثت', 'Updated'))}>
                  {t(s === 'preparing' ? 'بيتحضّر' : s === 'ready' ? 'جاهز' : 'اتقدّم', s)}
                </button>
              ))}
              <button
                className="btn btn-sm btn-primary"
                onClick={async () => { await run(rpc('orders.closeTable', { tableId: data.tableId, paidWith: 'cash' }), t('اتقفلت الطاولة واتعملت فاتورة', 'Table closed and invoice issued')); onClose() }}
              >
                {t('اقفل الطاولة واعمل فاتورة', 'Close table & invoice')}
              </button>
            </div>
          ) : (
            <div className="sm muted" style={{ marginTop: 12 }}>{t('مقفول في', 'Closed at')} {dateTime(data.closedAt)}</div>
          )}
        </>
      )}
    </Modal>
  )
}
