import { useState } from 'react'
import { useLang } from '../../lib/i18n'
import { Modal, Field, Pager, Empty, useVirtualRows, Spacer, StatusBadge, MiniStat } from '../../components/ui'
import { rpc, useQuery, run, money, dateTime, num } from '../../lib/api'

export default function Customers() {
  const { t } = useLang()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [edit, setEdit] = useState<any | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const { data } = useQuery(() => rpc('customers.list', { q, page, pageSize }), [q, page, pageSize])
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const symbol = info?.settings?.symbol || 'ج.م'
  const rows = data?.rows || []
  const virt = useVirtualRows(rows.length, 49, rows.length > 60)

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('السجلات', 'Records')}</div>
          <h1>{t('العملاء', 'Customers')}</h1>
          <p>{t('كل عميل وتاريخ طلباته وإجمالي اللي دفعه', 'Every customer with their order history and spend')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEdit({ name: '', phone: '', notes: '' })}>+ {t('عميل', 'Customer')}</button>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="search">
            <input className="input" placeholder={t('اسم أو تليفون', 'name or phone')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          </div>
          <div className="sm muted num">{num(data?.total || 0)} {t('عميل', 'customers')}</div>
        </div>
        <div className="vwrap" ref={virt.ref}>
          <table className="tbl">
            <thead style={{ position: 'sticky', top: 0, background: 'var(--paper)', zIndex: 2 }}>
              <tr>
                <th>{t('الاسم', 'Name')}</th>
                <th>{t('التليفون', 'Phone')}</th>
                <th className="t-center">{t('طلبات', 'Orders')}</th>
                <th className="t-right">{t('إجمالي', 'Spend')}</th>
                <th>{t('آخر طلب', 'Last order')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <Spacer height={virt.topPad} />
              {rows.slice(virt.start, virt.end).map((c: any) => (
                <tr key={c.id} style={{ height: 49, cursor: 'pointer' }} onClick={() => setDetailId(c.id)}>
                  <td className="cell-strong">{c.name}<div className="cell-sub">{c.notes || ''}</div></td>
                  <td className="num" dir="ltr">{c.phone || '—'}</td>
                  <td className="t-center num">{c.orderCount}</td>
                  <td className="t-right num cell-strong">{money(c.spend, symbol)}</td>
                  <td className="cell-sub" dir="ltr">{c.lastOrderAt ? dateTime(c.lastOrderAt) : '—'}</td>
                  <td><div className="tbl-actions"><button className="icon-btn" onClick={(e) => { e.stopPropagation(); setEdit(c) }}>✎</button></div></td>
                </tr>
              ))}
              <Spacer height={virt.bottomPad} />
            </tbody>
          </table>
          {!rows.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش عملاء', 'No customers')}</Empty></div> : null}
        </div>
        <Pager page={page} pageSize={pageSize} total={data?.total || 0} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1) }} />
      </div>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? t('تعديل عميل', 'Edit customer') : t('عميل جديد', 'New customer')}
        footer={
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>{edit?.id ? <button className="btn btn-sm" style={{ color: 'var(--danger)' }} onClick={async () => { await run(rpc('customers.delete', { id: edit.id }), t('اتشال', 'Deleted')); setEdit(null) }}>{t('حذف', 'Delete')}</button> : null}</div>
            <button className="btn btn-primary" onClick={async () => { await run(rpc('customers.save', { customer: edit }), t('اتحفظ', 'Saved')); setEdit(null) }}>{t('حفظ', 'Save')}</button>
          </div>
        }
      >
        {edit ? (
          <div className="col" style={{ gap: 12 }}>
            <Field label={t('الاسم', 'Name')}><input className="input" value={edit.name || ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label={t('التليفون', 'Phone')}><input className="input" dir="ltr" value={edit.phone || ''} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label={t('ملاحظات', 'Notes')}><textarea className="textarea" value={edit.notes || ''} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></Field>
          </div>
        ) : null}
      </Modal>

      <CustomerDetail id={detailId} onClose={() => setDetailId(null)} symbol={symbol} />
    </>
  )
}

function CustomerDetail({ id, onClose, symbol }: { id: string | null; onClose: () => void; symbol: string }) {
  const { t } = useLang()
  const { data } = useQuery(() => (id ? rpc('customers.get', { id }) : Promise.resolve(null)), [id])
  if (!id) return null
  return (
    <Modal open={!!id} onClose={onClose} title={data ? data.customer.name : '…'} wide>
      {data ? (
        <>
          <div className="stat-row" style={{ marginBottom: 14 }}>
            <MiniStat k={t('طلبات مقفولة', 'Closed orders')} v={num(data.stats.orders)} />
            <MiniStat k={t('إجمالي الصرف', 'Total spend')} v={money(data.stats.spend, symbol)} />
            <MiniStat k={t('متوسط الفاتورة', 'Avg ticket')} v={money(data.stats.avgTicket, symbol)} />
          </div>
          {data.customer.notes ? <div className="card-flat sm" style={{ marginBottom: 12 }}>{data.customer.notes}</div> : null}
          <table className="tbl">
            <thead><tr><th>{t('الكود', 'Code')}</th><th>{t('الطاولة', 'Table')}</th><th>{t('التاريخ', 'Date')}</th><th>{t('الحالة', 'Status')}</th><th className="t-right">{t('الإجمالي', 'Total')}</th></tr></thead>
            <tbody>
              {data.orders.map((o: any) => (
                <tr key={o.id}>
                  <td className="cell-strong">{o.code}</td>
                  <td>{o.tableLabel || '—'}</td>
                  <td className="cell-sub" dir="ltr">{dateTime(o.createdAt)}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="t-right num">{money(o.total, symbol)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.orders.length ? <Empty>{t('مفيش طلبات لسه', 'No orders yet')}</Empty> : null}
        </>
      ) : <div className="muted">…</div>}
    </Modal>
  )
}
