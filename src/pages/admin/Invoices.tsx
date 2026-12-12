import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../../lib/i18n'
import { Pager, Empty, Modal, MiniStat, useVirtualRows, Spacer } from '../../components/ui'
import { rpc, useQuery, money, dateTime, num, startOfDay } from '../../lib/api'

export default function Invoices() {
  const { t } = useLang()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'all'>('30d')
  const [openId, setOpenId] = useState<string | null>(null)

  const bounds = useMemo(() => {
    const now = Date.now()
    if (range === 'today') return { from: startOfDay(now), to: startOfDay(now) + 86400000 }
    if (range === '7d') return { from: startOfDay(now) - 6 * 86400000, to: now + 60000 }
    if (range === '30d') return { from: startOfDay(now) - 29 * 86400000, to: now + 60000 }
    return {}
  }, [range])

  const { data } = useQuery(() => rpc('invoices.list', { q, page, pageSize, ...bounds }), [q, page, pageSize, range])
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const symbol = info?.settings?.symbol || 'ج.م'
  const rows = data?.rows || []
  const virt = useVirtualRows(rows.length, 49, rows.length > 60)

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('الأموال', 'Money')}</div>
          <h1>{t('الفواتير', 'Invoices')}</h1>
          <p>{t('كل فاتورة مربوطة بتذاكر مقفولة — قابلة للطباعة', 'Every invoice is tied to the closed tickets and can be printed')}</p>
        </div>
        <select className="select-sm" value={range} onChange={(e) => { setRange(e.target.value as any); setPage(1) }}>
          <option value="today">{t('النهاردة', 'Today')}</option>
          <option value="7d">{t('٧ أيام', '7 days')}</option>
          <option value="30d">{t('٣٠ يوم', '30 days')}</option>
          <option value="all">{t('كل الفترات', 'All time')}</option>
        </select>
      </div>

      <div className="stat-row" style={{ marginBottom: 16 }}>
        <MiniStat k={t('عدد الفواتير', 'Invoices')} v={num(data?.total || 0)} />
        <MiniStat k={t('إجمالي الفترة', 'Period total')} v={money(data?.sum || 0, symbol)} />
        <MiniStat k={t('متوسط الفاتورة', 'Average')} v={money((data?.sum || 0) / Math.max(1, data?.total || 1), symbol)} />
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="search">
            <input className="input" placeholder={t('رقم الفاتورة / عميل / طاولة', 'number / customer / table')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          </div>
          <div className="sm muted num">{num(data?.total || 0)}</div>
        </div>
        <div className="vwrap" ref={virt.ref}>
          <table className="tbl">
            <thead style={{ position: 'sticky', top: 0, background: 'var(--paper)', zIndex: 2 }}>
              <tr>
                <th>{t('الرقم', 'Number')}</th>
                <th>{t('الطاولة', 'Table')}</th>
                <th>{t('العميل', 'Customer')}</th>
                <th>{t('التاريخ', 'Issued')}</th>
                <th>{t('الدفع', 'Paid with')}</th>
                <th className="t-right">{t('الإجمالي', 'Total')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <Spacer height={virt.topPad} />
              {rows.slice(virt.start, virt.end).map((inv: any) => (
                <tr key={inv.id} style={{ height: 49, cursor: 'pointer' }} onClick={() => setOpenId(inv.id)}>
                  <td className="cell-strong" dir="ltr">{inv.number}</td>
                  <td>{inv.tableLabel || '—'}</td>
                  <td>{inv.customerName || '—'}</td>
                  <td className="cell-sub" dir="ltr">{dateTime(inv.issuedAt)}</td>
                  <td><span className="tag">{inv.paidWith === 'card' ? t('فيزا', 'Card') : t('كاش', 'Cash')}</span></td>
                  <td className="t-right num cell-strong">{money(inv.total, symbol)}</td>
                  <td><div className="tbl-actions"><Link className="icon-btn" to={`/print/invoice/${inv.id}`} onClick={(e) => e.stopPropagation()}>🖨</Link></div></td>
                </tr>
              ))}
              <Spacer height={virt.bottomPad} />
            </tbody>
          </table>
          {!rows.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش فواتير في الفترة دي', 'No invoices in this period')}</Empty></div> : null}
        </div>
        <Pager page={page} pageSize={pageSize} total={data?.total || 0} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1) }} />
      </div>

      <InvoiceDetail id={openId} onClose={() => setOpenId(null)} symbol={symbol} />
    </>
  )
}

function InvoiceDetail({ id, onClose, symbol }: { id: string | null; onClose: () => void; symbol: string }) {
  const { t, lang } = useLang()
  const { data } = useQuery(() => (id ? rpc('invoices.get', { id }) : Promise.resolve(null)), [id])
  if (!id) return null
  return (
    <Modal open={!!id} onClose={onClose} title={data ? `${t('فاتورة', 'Invoice')} ${data.invoice.number}` : '…'} wide>
      {data ? (
        <>
          <div className="row wrap" style={{ gap: 18, marginBottom: 12 }}>
            <div><div className="tiny muted">{t('الطاولة', 'Table')}</div><b>{data.invoice.tableLabel || '—'}</b></div>
            <div><div className="tiny muted">{t('العميل', 'Customer')}</div><b>{data.invoice.customerName}</b></div>
            <div><div className="tiny muted">{t('التاريخ', 'Issued')}</div><b dir="ltr">{dateTime(data.invoice.issuedAt)}</b></div>
            <div><div className="tiny muted">{t('الدفع', 'Paid with')}</div><b>{data.invoice.paidWith}</b></div>
          </div>
          <table className="tbl">
            <thead><tr><th>{t('الصنف', 'Item')}</th><th className="t-center">{t('الكمية', 'Qty')}</th><th className="t-right">{t('السعر', 'Price')}</th><th className="t-right">{t('الإجمالي', 'Total')}</th></tr></thead>
            <tbody>
              {data.lines.map((l: any) => (
                <tr key={l.id}>
                  <td>{lang === 'ar' ? l.nameAr : l.nameEn} <span className="cell-sub" dir="ltr">{l.code}</span></td>
                  <td className="t-center num">{l.qty}</td>
                  <td className="t-right num">{money(l.price, symbol)}</td>
                  <td className="t-right num">{money(l.price * l.qty, symbol)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 12 }}>
            <div className="cart-total-row"><span>{t('المجموع', 'Subtotal')}</span><span className="num">{money(data.invoice.subtotal, symbol)}</span></div>
            <div className="cart-total-row"><span>{t('ضريبة', 'Tax')}</span><span className="num">{money(data.invoice.tax, symbol)}</span></div>
            <div className="cart-total-row"><span>{t('خدمة', 'Service')}</span><span className="num">{money(data.invoice.service, symbol)}</span></div>
            <div className="cart-total-row grand"><span>{t('الإجمالي', 'Total')}</span><span className="num">{money(data.invoice.total, symbol)}</span></div>
          </div>
          <div className="row" style={{ marginTop: 14, gap: 8 }}>
            <Link className="btn btn-sm" to={`/print/invoice/${data.invoice.id}`} onClick={onClose}>{t('نسخة للطباعة', 'Printable copy')}</Link>
          </div>
        </>
      ) : <div className="muted">…</div>}
    </Modal>
  )
}
