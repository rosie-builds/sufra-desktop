import { useParams } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { rpc, useQuery, money, dateTime } from '../lib/api'

export default function PrintInvoice() {
  const { id = '' } = useParams()
  const { t, lang } = useLang()
  const { data } = useQuery(() => rpc('invoices.get', { id }), [id])
  const symbol = data?.settings?.symbol || 'ج.م'

  return (
    <div style={{ background: '#f1f1f1', minHeight: '100vh' }}>
      <div className="print-bar no-print">
        <span>{t('فاتورة', 'Invoice')} {data?.invoice?.number || ''}</span>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm" onClick={() => window.print()}>{t('طباعة / PDF', 'Print / PDF')}</button>
          <button className="btn btn-sm" onClick={() => window.close()}>{t('إغلاق', 'Close')}</button>
        </div>
      </div>
      {data ? (
        <div className="invoice-sheet">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #111', paddingBottom: 10 }}>
            <div>
              <h1>{lang === 'ar' ? data.settings.nameAr : data.settings.nameEn}</h1>
              <div style={{ fontSize: 12, color: '#555' }}>{lang === 'ar' ? data.settings.addressAr : data.settings.addressEn} · {data.settings.phone}</div>
            </div>
            <div style={{ textAlign: 'end' }}>
              <div style={{ fontWeight: 700 }}>{t('فاتورة', 'Invoice')}</div>
              <div style={{ fontSize: 13 }} dir="ltr">{data.invoice.number}</div>
              <div style={{ fontSize: 12, color: '#555' }} dir="ltr">{dateTime(data.invoice.issuedAt)}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 30, marginTop: 12, fontSize: 13 }}>
            <div><span style={{ color: '#777' }}>{t('الطاولة', 'Table')}: </span><b>{data.invoice.tableLabel || '—'}</b></div>
            <div><span style={{ color: '#777' }}>{t('العميل', 'Customer')}: </span><b>{data.invoice.customerName}</b></div>
            <div><span style={{ color: '#777' }}>{t('الدفع', 'Paid with')}: </span><b>{data.invoice.paidWith}</b></div>
          </div>
          <table>
            <thead><tr><th>{t('الصنف', 'Item')}</th><th>{t('الكمية', 'Qty')}</th><th>{t('السعر', 'Price')}</th><th>{t('الإجمالي', 'Total')}</th></tr></thead>
            <tbody>
              {data.lines.map((l: any) => (
                <tr key={l.id}>
                  <td>{lang === 'ar' ? l.nameAr : l.nameEn}</td>
                  <td>{l.qty}</td>
                  <td>{money(l.price, symbol)}</td>
                  <td>{money(l.price * l.qty, symbol)}</td>
                </tr>
              ))}
              <tr><td colSpan={3} style={{ textAlign: 'end' }}>{t('المجموع', 'Subtotal')}</td><td>{money(data.invoice.subtotal, symbol)}</td></tr>
              <tr><td colSpan={3} style={{ textAlign: 'end' }}>{t('ضريبة', 'Tax')}</td><td>{money(data.invoice.tax, symbol)}</td></tr>
              <tr><td colSpan={3} style={{ textAlign: 'end' }}>{t('خدمة', 'Service')}</td><td>{money(data.invoice.service, symbol)}</td></tr>
              <tr className="total-row"><td colSpan={3} style={{ textAlign: 'end' }}>{t('الإجمالي', 'Total')}</td><td>{money(data.invoice.total, symbol)}</td></tr>
            </tbody>
          </table>
          <div style={{ marginTop: 22, textAlign: 'center', fontSize: 12, color: '#666' }}>
            {t('شكرًا لزيارتكم — سُفرة', 'Thank you for visiting — Sufra')}
          </div>
        </div>
      ) : <div style={{ padding: 30 }}>…</div>}
    </div>
  )
}
