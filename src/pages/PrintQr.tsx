import { useLang } from '../lib/i18n'
import { QrImage } from '../components/Qr'
import { rpc, useQuery } from '../lib/api'

export default function PrintQr() {
  const { t, lang } = useLang()
  const { data: tables } = useQuery(() => rpc('tables.list'), [])
  const { data: settings } = useQuery(() => rpc('settings.get'), [])
  const base = (settings?.publicBaseUrl || 'http://localhost:8080').replace(/\/$/, '')

  return (
    <div style={{ background: '#f1f1f1', minHeight: '100vh' }}>
      <div className="print-bar no-print">
        <span>{t('كروت QR للطاولات — اطبعها وقصّها', 'Table QR cards — print and cut')}</span>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm" onClick={() => window.print()}>{t('طباعة', 'Print')}</button>
          <button className="btn btn-sm" onClick={() => window.close()}>{t('إغلاق', 'Close')}</button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, padding: 20, maxWidth: 900, margin: '0 auto' }}>
        {(tables || []).map((tb: any) => (
          <div key={tb.id} style={{ background: '#fff', border: '1.5px solid #14201A', borderRadius: 10, padding: 14, textAlign: 'center', pageBreakInside: 'avoid' }}>
            <div style={{ fontFamily: 'var(--ff-display)', fontSize: 22, fontWeight: 700 }}>{tb.label}</div>
            <div style={{ fontSize: 11, color: '#666', marginBottom: 6 }}>{lang === 'ar' ? tb.zoneAr : tb.zoneEn}</div>
            <QrImage value={`${base}/t/${tb.token}`} size={150} />
            <div style={{ fontSize: 10, marginTop: 6, color: '#444' }}>
              {t('امسح الكود واطلب من موبايلك', 'Scan to order from your phone')}
            </div>
            <div style={{ fontSize: 9, color: '#888', direction: 'ltr' }}>{`${base}/t/${tb.token}`}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
