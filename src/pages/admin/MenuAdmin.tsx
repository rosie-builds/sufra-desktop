import { useState } from 'react'
import { useLang } from '../../lib/i18n'
import { Modal, Field, Pager, Empty, useVirtualRows, Spacer } from '../../components/ui'
import { rpc, useQuery, run, money } from '../../lib/api'

export default function MenuAdmin() {
  const { t, lang } = useLang()
  const [cat, setCat] = useState<string>('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [editItem, setEditItem] = useState<any | null>(null)
  const [editCat, setEditCat] = useState<any | null>(null)

  const { data: cats } = useQuery(() => rpc('menu.categories'), [])
  const { data: items } = useQuery(() => rpc('menu.items', { categoryId: cat || undefined, q, page, pageSize }), [cat, q, page, pageSize])
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const symbol = info?.settings?.symbol || 'ج.م'
  const rows = items?.rows || []
  const virt = useVirtualRows(rows.length, 49, rows.length > 60)

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('المنيو', 'Menu')}</div>
          <h1>{t('المنيو والأسعار', 'Menu & prices')}</h1>
          <p>{t('أقسام وأصناف وأسعار وتوفّر — التغيير بيظهر للعميل على طول', 'Categories, items, prices and availability')}</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm" onClick={() => setEditCat({ sort: (cats?.length || 0) + 1, active: 1 })}>+ {t('قسم', 'Category')}</button>
          <button className="btn btn-sm btn-primary" onClick={() => setEditItem({ categoryId: cats?.[0]?.id, available: 1, prep: 5 })}>+ {t('صنف', 'Item')}</button>
        </div>
      </div>

      <div className="row wrap" style={{ gap: 8, marginBottom: 14 }}>
        <button className="chip" aria-pressed={cat === ''} onClick={() => { setCat(''); setPage(1) }}>{t('كل الأقسام', 'All')}</button>
        {(cats || []).map((c: any) => (
          <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => { setCat(c.id); setPage(1) }}>
            {lang === 'ar' ? c.nameAr : c.nameEn}
          </button>
        ))}
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="search">
            <input className="input" placeholder={t('دوّر على صنف', 'search items')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          </div>
          <div className="sm muted num">{(items?.total || 0).toLocaleString('en-US')} {t('صنف', 'items')}</div>
        </div>
        <div className="vwrap" ref={virt.ref}>
          <table className="tbl">
            <thead style={{ position: 'sticky', top: 0, background: 'var(--paper)', zIndex: 2 }}>
              <tr>
                <th>{t('الصنف', 'Item')}</th>
                <th>{t('القسم', 'Category')}</th>
                <th className="t-right">{t('السعر', 'Price')}</th>
                <th className="t-center">{t('تحضير', 'Prep')}</th>
                <th className="t-center">{t('متاح', 'Available')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <Spacer height={virt.topPad} />
              {rows.slice(virt.start, virt.end).map((it: any) => (
                <tr key={it.id} style={{ height: 49 }}>
                  <td>
                    <div className="cell-strong">{lang === 'ar' ? it.nameAr : it.nameEn}</div>
                    <div className="cell-sub">{lang === 'ar' ? it.nameEn : it.nameAr}</div>
                  </td>
                  <td>{lang === 'ar' ? it.categoryNameAr : it.categoryNameEn}</td>
                  <td className="t-right num cell-strong">{money(it.price, symbol)}</td>
                  <td className="t-center num">{it.prep}′</td>
                  <td className="t-center">
                    <button className="switch" aria-checked={!!it.available} onClick={() => run(rpc('menu.toggleAvailable', { id: it.id, available: it.available ? 0 : 1 }))}><i /></button>
                  </td>
                  <td>
                    <div className="tbl-actions">
                      <button className="icon-btn" onClick={() => setEditItem(it)}>✎</button>
                      <button className="icon-btn danger" onClick={() => run(rpc('menu.deleteItem', { id: it.id }), t('اتشال', 'Deleted'))}>✕</button>
                    </div>
                  </td>
                </tr>
              ))}
              <Spacer height={virt.bottomPad} />
            </tbody>
          </table>
          {!rows.length ? <div style={{ padding: 20 }}><Empty>{t('مفيش أصناف', 'No items')}</Empty></div> : null}
        </div>
        <Pager page={page} pageSize={pageSize} total={items?.total || 0} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1) }} />
      </div>

      <Modal
        open={!!editItem}
        onClose={() => setEditItem(null)}
        title={editItem?.id ? t('تعديل صنف', 'Edit item') : t('صنف جديد', 'New item')}
        wide
        footer={<button className="btn btn-primary" onClick={async () => { await run(rpc('menu.saveItem', { item: editItem }), t('اتحفظ', 'Saved')); setEditItem(null) }}>{t('حفظ', 'Save')}</button>}
      >
        {editItem ? (
          <div className="form-grid">
            <Field label={t('الاسم بالعربي', 'Name (AR)')}><input className="input" value={editItem.nameAr || ''} onChange={(e) => setEditItem({ ...editItem, nameAr: e.target.value })} /></Field>
            <Field label={t('الاسم بالإنجليزي', 'Name (EN)')}><input className="input" value={editItem.nameEn || ''} onChange={(e) => setEditItem({ ...editItem, nameEn: e.target.value })} /></Field>
            <Field label={t('الوصف بالعربي', 'Description (AR)')}><input className="input" value={editItem.descAr || ''} onChange={(e) => setEditItem({ ...editItem, descAr: e.target.value })} /></Field>
            <Field label={t('الوصف بالإنجليزي', 'Description (EN)')}><input className="input" value={editItem.descEn || ''} onChange={(e) => setEditItem({ ...editItem, descEn: e.target.value })} /></Field>
            <Field label={t('القسم', 'Category')}>
              <select className="select" value={editItem.categoryId || ''} onChange={(e) => setEditItem({ ...editItem, categoryId: e.target.value })}>
                {(cats || []).map((c: any) => <option key={c.id} value={c.id}>{lang === 'ar' ? c.nameAr : c.nameEn}</option>)}
              </select>
            </Field>
            <Field label={t('السعر', 'Price')}><input className="input" type="number" value={editItem.price ?? ''} onChange={(e) => setEditItem({ ...editItem, price: Number(e.target.value) })} /></Field>
            <Field label={t('دقايق التحضير', 'Prep minutes')}><input className="input" type="number" value={editItem.prep ?? 5} onChange={(e) => setEditItem({ ...editItem, prep: Number(e.target.value) })} /></Field>
            <Field label={t('متاح للبيع', 'Available')}>
              <div className="row"><button className="switch" aria-checked={!!editItem.available} onClick={() => setEditItem({ ...editItem, available: editItem.available ? 0 : 1 })}><i /></button></div>
            </Field>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={!!editCat}
        onClose={() => setEditCat(null)}
        title={editCat?.id ? t('تعديل قسم', 'Edit category') : t('قسم جديد', 'New category')}
        footer={
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>{editCat?.id ? <button className="btn btn-sm" style={{ color: 'var(--danger)' }} onClick={async () => { await run(rpc('menu.deleteCategory', { id: editCat.id }), t('اتشال', 'Deleted')); setEditCat(null) }}>{t('حذف', 'Delete')}</button> : null}</div>
            <button className="btn btn-primary" onClick={async () => { await run(rpc('menu.saveCategory', { category: editCat }), t('اتحفظ', 'Saved')); setEditCat(null) }}>{t('حفظ', 'Save')}</button>
          </div>
        }
      >
        {editCat ? (
          <div className="form-grid">
            <Field label={t('الاسم بالعربي', 'Name (AR)')}><input className="input" value={editCat.nameAr || ''} onChange={(e) => setEditCat({ ...editCat, nameAr: e.target.value })} /></Field>
            <Field label={t('الاسم بالإنجليزي', 'Name (EN)')}><input className="input" value={editCat.nameEn || ''} onChange={(e) => setEditCat({ ...editCat, nameEn: e.target.value })} /></Field>
            <Field label={t('الترتيب', 'Sort')}><input className="input" type="number" value={editCat.sort ?? 0} onChange={(e) => setEditCat({ ...editCat, sort: Number(e.target.value) })} /></Field>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
