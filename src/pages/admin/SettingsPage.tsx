import { useEffect, useState } from 'react'
import { useLang } from '../../lib/i18n'
import { Field } from '../../components/ui'
import { rpc, useQuery, run } from '../../lib/api'

export default function SettingsPage() {
  const { t } = useLang()
  const { data } = useQuery(() => rpc('settings.get'), [])
  const { data: info } = useQuery(() => rpc('app.info'), [])
  const [form, setForm] = useState<any | null>(null)

  useEffect(() => { if (data && !form) setForm(data) }, [data, form])
  if (!form) return <div className="muted">…</div>

  const set = (k: string, v: any) => setForm({ ...form, [k]: v })

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('النظام', 'System')}</div>
          <h1>{t('الإعدادات', 'Settings')}</h1>
          <p>{t('بيانات المطعم، الضريبة، والخدمة، ووين بتحفظ البيانات', 'Restaurant details, tax, service, and where data lives')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => run(rpc('settings.save', { patch: form }), t('اتحفظت الإعدادات', 'Settings saved'))}>
          {t('حفظ', 'Save')}
        </button>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-head"><h2>{t('بيانات المطعم', 'Restaurant')}</h2></div>
          <div className="panel-body">
            <div className="form-grid">
              <Field label={t('الاسم بالعربي', 'Name (AR)')}><input className="input" value={form.nameAr || ''} onChange={(e) => set('nameAr', e.target.value)} /></Field>
              <Field label={t('الاسم بالإنجليزي', 'Name (EN)')}><input className="input" value={form.nameEn || ''} onChange={(e) => set('nameEn', e.target.value)} /></Field>
              <Field label={t('الشعار بالعربي', 'Tagline (AR)')}><input className="input" value={form.taglineAr || ''} onChange={(e) => set('taglineAr', e.target.value)} /></Field>
              <Field label={t('الشعار بالإنجليزي', 'Tagline (EN)')}><input className="input" value={form.taglineEn || ''} onChange={(e) => set('taglineEn', e.target.value)} /></Field>
              <Field label={t('التليفون', 'Phone')}><input className="input" dir="ltr" value={form.phone || ''} onChange={(e) => set('phone', e.target.value)} /></Field>
              <Field label={t('العنوان', 'Address')}><input className="input" value={form.addressAr || ''} onChange={(e) => set('addressAr', e.target.value)} /></Field>
              <Field label={t('العملة', 'Currency symbol')}><input className="input" value={form.symbol || ''} onChange={(e) => set('symbol', e.target.value)} /></Field>
              <Field label={t('كود العملة', 'Currency code')}><input className="input" dir="ltr" value={form.currency || ''} onChange={(e) => set('currency', e.target.value)} /></Field>
            </div>
          </div>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="panel">
            <div className="panel-head"><h2>{t('الفوترة والحسابات', 'Billing')}</h2></div>
            <div className="panel-body">
              <div className="form-grid">
                <Field label={t('الضريبة %', 'Tax %')} hint={`${Math.round((form.taxRate || 0) * 100)}%`}>
                  <input className="input" type="number" step="0.01" value={form.taxRate ?? 0} onChange={(e) => set('taxRate', Number(e.target.value))} />
                </Field>
                <Field label={t('الخدمة %', 'Service %')} hint={`${Math.round((form.serviceRate || 0) * 100)}%`}>
                  <input className="input" type="number" step="0.01" value={form.serviceRate ?? 0} onChange={(e) => set('serviceRate', Number(e.target.value))} />
                </Field>
                <Field label={t('أرشفة بعد (يوم)', 'Archive after (days)')} hint={t('الطلبات المقفولة الأقدم من كده بتتنقل لجدول الأرشيف', 'Older closed tickets move to the archive table')}>
                  <input className="input" type="number" value={form.archiveAfterDays ?? 90} onChange={(e) => set('archiveAfterDays', Number(e.target.value))} />
                </Field>
                <Field label={t('رابط المنيو للـ QR', 'QR menu base URL')} hint={t('الرابط اللي الـ QR بيشاور عليه', 'What the printed QR points at')}>
                  <input className="input" dir="ltr" value={form.publicBaseUrl || ''} onChange={(e) => set('publicBaseUrl', e.target.value)} />
                </Field>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2>{t('مكان البيانات', 'Where the data lives')}</h2></div>
            <div className="panel-body">
              <dl className="dl">
                <dt>{t('ملف القاعدة', 'Database file')}</dt><dd dir="ltr" style={{ fontSize: 12, wordBreak: 'break-all' }}>{info?.dbPath}</dd>
                <dt>{t('مجلد التطبيق', 'App data folder')}</dt><dd dir="ltr" style={{ fontSize: 12, wordBreak: 'break-all' }}>{info?.userData}</dd>
                <dt>{t('النسخ الاحتياطية', 'Backups folder')}</dt><dd dir="ltr" style={{ fontSize: 12, wordBreak: 'break-all' }}>{info?.backups}</dd>
                <dt>Electron / SQLite</dt><dd dir="ltr">{info?.versions?.electron} · {String(info?.journalMode || '').toUpperCase()}</dd>
              </dl>
              <button className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => run(rpc('app.revealDb'))}>{t('افتح مكان الملف', 'Reveal in folder')}</button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
