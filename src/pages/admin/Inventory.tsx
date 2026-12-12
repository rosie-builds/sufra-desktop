import { useState } from 'react'
import { useLang } from '../../lib/i18n'
import { Modal, Field, Pager, Empty, MiniStat } from '../../components/ui'
import { rpc, useQuery, run, money, num } from '../../lib/api'

export default function Inventory() {
  const { t } = useLang()
  const [q, setQ] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [edit, setEdit] = useState<any | null>(null)
  const [adjust, setAdjust] = useState<any | null>(null)

  const { data } = useQuery(() => rpc('inventory.list', { q, lowOnly, page, pageSize }), [q, lowOnly, page, pageSize])
  const { data: suppliers } = useQuery(() => rpc('suppliers.list', { page: 1, pageSize: 200 }), [])
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const symbol = info?.settings?.symbol || 'ج.م'

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('السجلات', 'Records')}</div>
          <h1>{t('المخزون', 'Inventory')}</h1>
          <p>{t('الكميات، الحد الأدنى، وقيمة المخزون — الأصناف تحت الحد بتظهر فوق', 'Stock levels, minimums and value — low items first')}</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm" aria-pressed={lowOnly} onClick={() => { setLowOnly((v) => !v); setPage(1) }}>
            {lowOnly ? t('كل الأصناف', 'All items') : t('اللي تحت الحد', 'Low only')}
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => setEdit({ unit: 'كجم', stock: 0, minStock: 0, cost: 0 })}>+ {t('صنف مخزون', 'Stock item')}</button>
        </div>
      </div>

      <div className="stat-row" style={{ marginBottom: 16 }}>
        <MiniStat k={t('أصناف', 'Items')} v={num(data?.totals?.items || 0)} />
        <MiniStat k={t('قيمة المخزون', 'Stock value')} v={money(data?.totals?.value || 0, symbol)} />
        <MiniStat k={t('تحت الحد الأدنى', 'Below minimum')} v={num(data?.totals?.low || 0)} />
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="search">
            <input className="input" placeholder={t('دوّر على صنف', 'search stock')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          </div>
          <div className="sm muted num">{num(data?.total || 0)}</div>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>{t('الصنف', 'Item')}</th>
              <th>{t('المورد', 'Supplier')}</th>
              <th className="t-center">{t('الكمية', 'Stock')}</th>
              <th className="t-center">{t('الحد الأدنى', 'Min')}</th>
              <th className="t-right">{t('تكلفة الوحدة', 'Unit cost')}</th>
              <th className="t-right">{t('القيمة', 'Value')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(data?.rows || []).map((i: any) => {
              const low = i.stock <= i.minStock
              return (
                <tr key={i.id}>
                  <td className="cell-strong">{i.name}<div className="cell-sub">{i.unit}</div></td>
                  <td className="cell-sub">{i.supplierName || '—'}</td>
                  <td className="t-center num">
                    <b style={{ color: low ? 'var(--danger)' : undefined }}>{i.stock}</b>
                    {low ? <span className="tag tag-bad" style={{ marginInlineStart: 6 }}>{t('تحت الحد', 'Low')}</span> : null}
                  </td>
                  <td className="t-center num">{i.minStock}</td>
                  <td className="t-right num">{money(i.cost, symbol)}</td>
                  <td className="t-right num cell-strong">{money(i.stockValue, symbol)}</td>
                  <td>
                    <div className="tbl-actions">
                      <button className="btn btn-sm" onClick={() => setAdjust(i)}>{t('توريد/صرف', 'Adjust')}</button>
                      <button className="icon-btn" onClick={() => setEdit(i)}>✎</button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!data?.rows?.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش أصناف', 'No stock items')}</Empty></div> : null}
        <Pager page={page} pageSize={pageSize} total={data?.total || 0} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1) }} />
      </div>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? t('تعديل صنف', 'Edit stock item') : t('صنف مخزون جديد', 'New stock item')}
        footer={
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>{edit?.id ? <button className="btn btn-sm" style={{ color: 'var(--danger)' }} onClick={async () => { await run(rpc('inventory.delete', { id: edit.id }), t('اتشال', 'Deleted')); setEdit(null) }}>{t('حذف', 'Delete')}</button> : null}</div>
            <button className="btn btn-primary" onClick={async () => { await run(rpc('inventory.save', { item: edit }), t('اتحفظ', 'Saved')); setEdit(null) }}>{t('حفظ', 'Save')}</button>
          </div>
        }
      >
        {edit ? (
          <div className="form-grid">
            <Field label={t('الاسم', 'Name')}><input className="input" value={edit.name || ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label={t('الوحدة', 'Unit')}><input className="input" value={edit.unit || ''} onChange={(e) => setEdit({ ...edit, unit: e.target.value })} /></Field>
            <Field label={t('الكمية', 'Stock')}><input className="input" type="number" value={edit.stock ?? 0} onChange={(e) => setEdit({ ...edit, stock: Number(e.target.value) })} /></Field>
            <Field label={t('الحد الأدنى', 'Min stock')}><input className="input" type="number" value={edit.minStock ?? 0} onChange={(e) => setEdit({ ...edit, minStock: Number(e.target.value) })} /></Field>
            <Field label={t('تكلفة الوحدة', 'Unit cost')}><input className="input" type="number" value={edit.cost ?? 0} onChange={(e) => setEdit({ ...edit, cost: Number(e.target.value) })} /></Field>
            <Field label={t('المورد', 'Supplier')}>
              <select className="select" value={edit.supplierId || ''} onChange={(e) => setEdit({ ...edit, supplierId: e.target.value || null })}>
                <option value="">—</option>
                {(suppliers?.rows || []).map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
          </div>
        ) : null}
      </Modal>

      <AdjustModal item={adjust} onClose={() => setAdjust(null)} />
    </>
  )
}

function AdjustModal({ item, onClose }: { item: any | null; onClose: () => void }) {
  const { t } = useLang()
  const [delta, setDelta] = useState(0)
  const [reason, setReason] = useState('')
  if (!item) return null
  return (
    <Modal
      open={!!item}
      onClose={onClose}
      title={`${t('حركة مخزون', 'Stock move')} — ${item.name}`}
      footer={
        <button
          className="btn btn-primary"
          onClick={async () => {
            if (!delta) return
            await run(rpc('inventory.adjust', { id: item.id, delta, reason }), t('اتسجلت الحركة', 'Move recorded'))
            setDelta(0); setReason(''); onClose()
          }}
        >
          {t('تسجيل', 'Record')}
        </button>
      }
    >
      <div className="col" style={{ gap: 12 }}>
        <div className="sm muted">{t('الكمية الحالية', 'Current stock')}: <b>{item.stock} {item.unit}</b></div>
        <Field label={t('الكمية (موجب توريد، سالب صرف)', 'Quantity (+ in, − out)')}>
          <input className="input" type="number" value={delta} onChange={(e) => setDelta(Number(e.target.value))} />
        </Field>
        <Field label={t('السبب', 'Reason')}>
          <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('توريد من المورد / هالك', 'delivery / waste')} />
        </Field>
      </div>
    </Modal>
  )
}
