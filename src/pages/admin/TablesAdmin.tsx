import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../../lib/i18n'
import { Modal, Field, Empty } from '../../components/ui'
import { QrImage } from '../../components/Qr'
import { rpc, useQuery, run, money } from '../../lib/api'

export default function TablesAdmin() {
  const { t } = useLang()
  const { data: tables } = useQuery(() => rpc('tables.list'), [])
  const { data: live } = useQuery(() => rpc('orders.live'), [])
  const { data: info } = useQuery(() => rpc('meta.info'), [])
  const [edit, setEdit] = useState<any | null>(null)
  const [qr, setQr] = useState<any | null>(null)
  const symbol = info?.settings?.symbol || 'ج.م'
  const base = (info?.settings?.publicBaseUrl || 'http://localhost:8080').replace(/\/$/, '')
  const openByTable = new Map<string, any[]>()
  for (const o of live || []) {
    const arr = openByTable.get(o.tableId) || []
    arr.push(o)
    openByTable.set(o.tableId, arr)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('التشغيل', 'Service')}</div>
          <h1>{t('الطاولات', 'Tables')}</h1>
          <p>{t('كل طاولة ليها QR وكود خاص — افتح الطاولة، اطبع الكود، أو اقفل الحساب', 'Every table has its own QR and token')}</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link className="btn btn-sm" to="/print/qr">{t('طباعة كل الـ QR', 'Print all QRs')}</Link>
          <button className="btn btn-sm btn-primary" onClick={() => setEdit({ seats: 2, status: 'free' })}>+ {t('طاولة', 'Table')}</button>
        </div>
      </div>

      <div className="tables-grid">
        {(tables || []).map((tb: any) => {
          const open = openByTable.get(tb.id) || []
          const total = open.reduce((s, o) => s + o.total, 0)
          const busy = open.length > 0
          return (
            <div key={tb.id} className={`table-tile ${busy ? '' : 'free'}`}>
              <div className="row-between">
                <span className="lbl">{tb.label}</span>
                <span className={`tag ${busy ? 'tag-clay' : 'tag-ok'}`}>{busy ? t('مشغولة', 'Busy') : t('فاضية', 'Free')}</span>
              </div>
              <div className="meta">{tb.zoneAr} · {tb.seats} {t('كرسي', 'seats')}</div>
              {busy ? (
                <div className="meta">{open.length} {t('طلب', 'orders')} · <b className="num">{money(total, symbol)}</b></div>
              ) : null}
              <div className="row" style={{ gap: 6, marginTop: 4 }}>
                <button className="btn btn-sm" onClick={() => setQr(tb)}>QR</button>
                <Link className="btn btn-sm" to={`/t/${tb.token}`}>{t('افتح', 'Open')}</Link>
                <button className="icon-btn" onClick={() => setEdit(tb)} title="edit">✎</button>
                {busy ? (
                  <button className="btn btn-sm btn-primary" onClick={() => run(rpc('orders.closeTable', { tableId: tb.id, paidWith: 'cash' }), t('اتقفلت واتعملت فاتورة', 'Closed + invoice issued'))}>
                    {t('اقفل', 'Close')}
                  </button>
                ) : null}
              </div>
            </div>
          )
        })}
        {!tables?.length ? <Empty>{t('مفيش طاولات', 'No tables yet')}</Empty> : null}
      </div>

      <Modal open={!!qr} onClose={() => setQr(null)} title={qr ? `${t('كود الطاولة', 'Table QR')} ${qr.label}` : ''}>
        {qr ? (
          <div style={{ textAlign: 'center' }}>
            <QrImage value={`${base}/t/${qr.token}`} size={240} className="qr-img" />
            <div className="tiny muted" dir="ltr" style={{ marginTop: 8 }}>{`${base}/t/${qr.token}`}</div>
            <div className="row" style={{ gap: 8, justifyContent: 'center', marginTop: 12 }}>
              <button className="btn btn-sm" onClick={() => run(rpc('tables.rotateToken', { id: qr.id }), t('اتغير الكود', 'Token rotated')).then(() => setQr(null))}>
                {t('غيّر الكود', 'Rotate token')}
              </button>
              <Link className="btn btn-sm" to="/print/qr">{t('طباعة', 'Print')}</Link>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? t('تعديل طاولة', 'Edit table') : t('طاولة جديدة', 'New table')}
        footer={
          <div className="row" style={{ gap: 8, justifyContent: 'space-between' }}>
            <div>
              {edit?.id ? (
                <button className="btn btn-sm" style={{ color: 'var(--danger)' }} onClick={async () => { await run(rpc('tables.delete', { id: edit.id }), t('اتشالت', 'Deleted')); setEdit(null) }}>
                  {t('حذف', 'Delete')}
                </button>
              ) : null}
            </div>
            <button className="btn btn-primary" onClick={async () => { await run(rpc('tables.save', { table: edit }), t('اتحفظت', 'Saved')); setEdit(null) }}>
              {t('حفظ', 'Save')}
            </button>
          </div>
        }
      >
        {edit ? (
          <div className="form-grid">
            <Field label={t('الاسم', 'Label')}><input className="input" value={edit.label || ''} onChange={(e) => setEdit({ ...edit, label: e.target.value })} /></Field>
            <Field label={t('عدد الكراسي', 'Seats')}><input className="input" type="number" value={edit.seats || 2} onChange={(e) => setEdit({ ...edit, seats: Number(e.target.value) })} /></Field>
            <Field label={t('المنطقة (عربي)', 'Zone (AR)')}><input className="input" value={edit.zoneAr || ''} onChange={(e) => setEdit({ ...edit, zoneAr: e.target.value })} /></Field>
            <Field label={t('المنطقة (إنجليزي)', 'Zone (EN)')}><input className="input" value={edit.zoneEn || ''} onChange={(e) => setEdit({ ...edit, zoneEn: e.target.value })} /></Field>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
