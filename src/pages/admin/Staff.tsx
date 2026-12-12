import { useState } from 'react'
import { useLang } from '../../lib/i18n'
import { Modal, Field, Pager, Empty, MiniStat } from '../../components/ui'
import { rpc, useQuery, run, money, num } from '../../lib/api'

export default function Staff() {
  const { t } = useLang()
  const [q, setQ] = useState('')
  const [activeOnly, setActiveOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [edit, setEdit] = useState<any | null>(null)
  const { data } = useQuery(() => rpc('staff.list', { q, activeOnly, page, pageSize }), [q, activeOnly, page, pageSize])
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const symbol = info?.settings?.symbol || 'ج.م'

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('السجلات', 'Records')}</div>
          <h1>{t('الموظفين', 'Staff')}</h1>
          <p>{t('الدور والوردية والراتب — مين شغّال ومين لأ', 'Roles, shifts and payroll')}</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm" aria-pressed={activeOnly} onClick={() => { setActiveOnly((v) => !v); setPage(1) }}>
            {activeOnly ? t('الكل', 'All') : t('الشغّالين بس', 'Active only')}
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => setEdit({ active: 1, salary: 0 })}>+ {t('موظف', 'Staff')}</button>
        </div>
      </div>

      <div className="stat-row" style={{ marginBottom: 16 }}>
        <MiniStat k={t('عدد الموظفين', 'People')} v={num(data?.totals?.people || 0)} />
        <MiniStat k={t('شغّالين', 'Active')} v={num(data?.totals?.active || 0)} />
        <MiniStat k={t('الرواتب الشهرية', 'Monthly payroll')} v={money(data?.totals?.payroll || 0, symbol)} />
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="search">
            <input className="input" placeholder={t('اسم / دور / تليفون', 'name / role / phone')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          </div>
          <div className="sm muted num">{num(data?.total || 0)}</div>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>{t('الاسم', 'Name')}</th>
              <th>{t('الدور', 'Role')}</th>
              <th>{t('الوردية', 'Shift')}</th>
              <th>{t('التليفون', 'Phone')}</th>
              <th className="t-right">{t('الراتب', 'Salary')}</th>
              <th className="t-center">{t('شغّال', 'Active')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(data?.rows || []).map((s: any) => (
              <tr key={s.id}>
                <td className="cell-strong">{s.name}</td>
                <td><span className="tag">{s.role || '—'}</span></td>
                <td className="cell-sub">{s.shift || '—'}</td>
                <td className="num" dir="ltr">{s.phone || '—'}</td>
                <td className="t-right num">{money(s.salary, symbol)}</td>
                <td className="t-center">
                  <button className="switch" aria-checked={!!s.active} onClick={() => run(rpc('staff.save', { staff: { ...s, active: s.active ? 0 : 1 } }))}><i /></button>
                </td>
                <td><div className="tbl-actions"><button className="icon-btn" onClick={() => setEdit(s)}>✎</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data?.rows?.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش موظفين', 'No staff')}</Empty></div> : null}
        <Pager page={page} pageSize={pageSize} total={data?.total || 0} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1) }} />
      </div>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? t('تعديل موظف', 'Edit staff') : t('موظف جديد', 'New staff')}
        footer={
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>{edit?.id ? <button className="btn btn-sm" style={{ color: 'var(--danger)' }} onClick={async () => { await run(rpc('staff.delete', { id: edit.id }), t('اتشال', 'Deleted')); setEdit(null) }}>{t('حذف', 'Delete')}</button> : null}</div>
            <button className="btn btn-primary" onClick={async () => { await run(rpc('staff.save', { staff: edit }), t('اتحفظ', 'Saved')); setEdit(null) }}>{t('حفظ', 'Save')}</button>
          </div>
        }
      >
        {edit ? (
          <div className="form-grid">
            <Field label={t('الاسم', 'Name')}><input className="input" value={edit.name || ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label={t('الدور', 'Role')}><input className="input" value={edit.role || ''} onChange={(e) => setEdit({ ...edit, role: e.target.value })} /></Field>
            <Field label={t('التليفون', 'Phone')}><input className="input" dir="ltr" value={edit.phone || ''} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label={t('الراتب', 'Salary')}><input className="input" type="number" value={edit.salary ?? 0} onChange={(e) => setEdit({ ...edit, salary: Number(e.target.value) })} /></Field>
            <Field label={t('الوردية', 'Shift')}><input className="input" value={edit.shift || ''} onChange={(e) => setEdit({ ...edit, shift: e.target.value })} placeholder="10:00 — 18:00" /></Field>
            <Field label={t('شغّال', 'Active')}>
              <div className="row"><button className="switch" aria-checked={!!edit.active} onClick={() => setEdit({ ...edit, active: edit.active ? 0 : 1 })}><i /></button></div>
            </Field>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
