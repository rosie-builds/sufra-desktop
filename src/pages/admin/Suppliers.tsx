import { useState } from 'react'
import { useLang } from '../../lib/i18n'
import { Modal, Field, Pager, Empty } from '../../components/ui'
import { rpc, useQuery, run, money, num } from '../../lib/api'

export default function Suppliers() {
  const { t } = useLang()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [edit, setEdit] = useState<any | null>(null)
  const { data } = useQuery(() => rpc('suppliers.list', { q, page, pageSize }), [q, page, pageSize])
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const symbol = info?.settings?.symbol || 'ج.م'

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('السجلات', 'Records')}</div>
          <h1>{t('الموردين', 'Suppliers')}</h1>
          <p>{t('مين بيورد إيه، وكام اتصرف عليه', 'Who supplies what, and what they cost')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEdit({ name: '', phone: '', category: '', notes: '' })}>+ {t('مورد', 'Supplier')}</button>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="search">
            <input className="input" placeholder={t('اسم / تليفون / نوع', 'name / phone / type')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          </div>
          <div className="sm muted num">{num(data?.total || 0)} {t('مورد', 'suppliers')}</div>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>{t('الاسم', 'Name')}</th>
              <th>{t('النوع', 'Type')}</th>
              <th>{t('التليفون', 'Phone')}</th>
              <th className="t-center">{t('أصناف مرتبطة', 'Items')}</th>
              <th className="t-right">{t('إجمالي المشتريات', 'Purchases')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(data?.rows || []).map((s: any) => (
              <tr key={s.id}>
                <td className="cell-strong">{s.name}<div className="cell-sub">{s.notes || ''}</div></td>
                <td><span className="tag">{s.category || '—'}</span></td>
                <td className="num" dir="ltr">{s.phone || '—'}</td>
                <td className="t-center num">{s.itemCount}</td>
                <td className="t-right num cell-strong">{money(s.spend, symbol)}</td>
                <td><div className="tbl-actions"><button className="icon-btn" onClick={() => setEdit(s)}>✎</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data?.rows?.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش موردين', 'No suppliers')}</Empty></div> : null}
        <Pager page={page} pageSize={pageSize} total={data?.total || 0} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1) }} />
      </div>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? t('تعديل مورد', 'Edit supplier') : t('مورد جديد', 'New supplier')}
        footer={
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>{edit?.id ? <button className="btn btn-sm" style={{ color: 'var(--danger)' }} onClick={async () => { await run(rpc('suppliers.delete', { id: edit.id }), t('اتشال', 'Deleted')); setEdit(null) }}>{t('حذف', 'Delete')}</button> : null}</div>
            <button className="btn btn-primary" onClick={async () => { await run(rpc('suppliers.save', { supplier: edit }), t('اتحفظ', 'Saved')); setEdit(null) }}>{t('حفظ', 'Save')}</button>
          </div>
        }
      >
        {edit ? (
          <div className="col" style={{ gap: 12 }}>
            <Field label={t('الاسم', 'Name')}><input className="input" value={edit.name || ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label={t('التليفون', 'Phone')}><input className="input" dir="ltr" value={edit.phone || ''} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label={t('النوع', 'Type')}><input className="input" value={edit.category || ''} onChange={(e) => setEdit({ ...edit, category: e.target.value })} placeholder={t('لحوم / خضروات / مشروبات', 'meat / veg / drinks')} /></Field>
            <Field label={t('ملاحظات', 'Notes')}><textarea className="textarea" value={edit.notes || ''} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></Field>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
