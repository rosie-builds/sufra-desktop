import { useMemo, useState } from 'react'
import { useLang } from '../../lib/i18n'
import { Modal, Field, Pager, Empty, MiniStat } from '../../components/ui'
import { rpc, useQuery, run, money, num, dateTime, startOfDay, dayKey } from '../../lib/api'

const DEFAULT_CATS = ['لحوم', 'خضروات', 'بقالة', 'مشروبات', 'رواتب', 'كهرباء ومياه', 'صيانة', 'غاز', 'أخرى']

export default function Expenses() {
  const { t } = useLang()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'all'>('30d')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [edit, setEdit] = useState<any | null>(null)

  const bounds = useMemo(() => {
    const now = Date.now()
    if (range === 'today') return { from: startOfDay(now), to: startOfDay(now) + 86400000 }
    if (range === '7d') return { from: startOfDay(now) - 6 * 86400000, to: now + 60000 }
    if (range === '30d') return { from: startOfDay(now) - 29 * 86400000, to: now + 60000 }
    return {}
  }, [range])

  const { data } = useQuery(() => rpc('expenses.list', { q, category: category || undefined, page, pageSize, ...bounds }), [q, category, page, pageSize, range])
  const { data: suppliers } = useQuery(() => rpc('suppliers.list', { page: 1, pageSize: 200 }), [])
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const symbol = info?.settings?.symbol || 'ج.م'

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('الأموال', 'Money')}</div>
          <h1>{t('المصاريف', 'Expenses')}</h1>
          <p>{t('كل مصروف بيتخصم من تقرير اليوم — بالأقسام', 'Every expense feeds the day report, by category')}</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <select className="select-sm" value={range} onChange={(e) => { setRange(e.target.value as any); setPage(1) }}>
            <option value="today">{t('النهاردة', 'Today')}</option>
            <option value="7d">{t('٧ أيام', '7 days')}</option>
            <option value="30d">{t('٣٠ يوم', '30 days')}</option>
            <option value="all">{t('كل الفترات', 'All time')}</option>
          </select>
          <button className="btn btn-sm btn-primary" onClick={() => setEdit({ category: DEFAULT_CATS[0], amount: 0, note: '', spentAt: Date.now() })}>+ {t('مصروف', 'Expense')}</button>
        </div>
      </div>

      <div className="stat-row" style={{ marginBottom: 16 }}>
        <MiniStat k={t('عدد المصاريف', 'Entries')} v={num(data?.total || 0)} />
        <MiniStat k={t('إجمالي الفترة', 'Period total')} v={money(data?.sum || 0, symbol)} />
        {(data?.byCategory || []).slice(0, 3).map((c: any) => (
          <MiniStat key={c.category} k={c.category} v={money(c.total, symbol)} />
        ))}
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="toolbar">
            <div className="search">
              <input className="input" placeholder={t('دوّر في البيان', 'search notes')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
            </div>
            <select className="select-sm" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }}>
              <option value="">{t('كل الأقسام', 'All categories')}</option>
              {[...new Set([...DEFAULT_CATS, ...(data?.byCategory || []).map((c: any) => c.category)])].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="sm muted num">{num(data?.total || 0)}</div>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>{t('التاريخ', 'Date')}</th>
              <th>{t('القسم', 'Category')}</th>
              <th>{t('البيان', 'Note')}</th>
              <th>{t('المورد', 'Supplier')}</th>
              <th className="t-right">{t('المبلغ', 'Amount')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(data?.rows || []).map((e: any) => (
              <tr key={e.id}>
                <td className="cell-sub" dir="ltr">{dateTime(e.spentAt)}</td>
                <td><span className="tag tag-clay">{e.category}</span></td>
                <td>{e.note}</td>
                <td className="cell-sub">{e.supplierName || '—'}</td>
                <td className="t-right num cell-strong">{money(e.amount, symbol)}</td>
                <td><div className="tbl-actions"><button className="icon-btn" onClick={() => setEdit(e)}>✎</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data?.rows?.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش مصاريف في الفترة دي', 'No expenses in this period')}</Empty></div> : null}
        <Pager page={page} pageSize={pageSize} total={data?.total || 0} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1) }} />
      </div>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? t('تعديل مصروف', 'Edit expense') : t('مصروف جديد', 'New expense')}
        footer={
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>{edit?.id ? <button className="btn btn-sm" style={{ color: 'var(--danger)' }} onClick={async () => { await run(rpc('expenses.delete', { id: edit.id }), t('اتشال', 'Deleted')); setEdit(null) }}>{t('حذف', 'Delete')}</button> : null}</div>
            <button className="btn btn-primary" onClick={async () => { await run(rpc('expenses.save', { expense: edit }), t('اتحفظ', 'Saved')); setEdit(null) }}>{t('حفظ', 'Save')}</button>
          </div>
        }
      >
        {edit ? (
          <div className="form-grid">
            <Field label={t('القسم', 'Category')}>
              <select className="select" value={edit.category || ''} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>
                {DEFAULT_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label={t('المبلغ', 'Amount')}><input className="input" type="number" value={edit.amount ?? 0} onChange={(e) => setEdit({ ...edit, amount: Number(e.target.value) })} /></Field>
            <Field label={t('التاريخ', 'Date')}>
              <input className="input" type="date" value={dayKey(edit.spentAt || Date.now())} onChange={(e) => setEdit({ ...edit, spentAt: new Date(`${e.target.value}T12:00:00`).getTime() })} />
            </Field>
            <Field label={t('المورد', 'Supplier')}>
              <select className="select" value={edit.supplierId || ''} onChange={(e) => setEdit({ ...edit, supplierId: e.target.value || null })}>
                <option value="">—</option>
                {(suppliers?.rows || []).map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <div className="full">
              <Field label={t('البيان', 'Note')}><input className="input" value={edit.note || ''} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
