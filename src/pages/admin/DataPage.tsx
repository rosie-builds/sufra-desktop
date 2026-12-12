import { useState } from 'react'
import { useLang } from '../../lib/i18n'
import { MiniStat, Empty } from '../../components/ui'
import { rpc, useQuery, run, toast, bytes, num, refresh } from '../../lib/api'

type ExportRes = { path?: string; bytes?: number; rows?: number; canceled?: boolean; counts?: Record<string, number> }

export default function DataPage() {
  const { t } = useLang()
  const { data: info } = useQuery(() => rpc('app.info'), [])
  const [last, setLast] = useState<{ kind: string; res: ExportRes } | null>(null)
  const [check, setCheck] = useState<any | null>(null)
  const [importRes, setImportRes] = useState<any | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [archiveRes, setArchiveRes] = useState<any | null>(null)
  const [stress, setStress] = useState(50000)
  const [stressRes, setStressRes] = useState<any | null>(null)
  const [bench, setBench] = useState<any | null>(null)

  async function doExport(kind: string) {
    setBusy(kind)
    try {
      const res = await rpc<ExportRes>('backup.export', { kind })
      if (res?.canceled) { toast(t('اتلغى', 'Canceled')); return }
      setLast({ kind, res })
      toast(`${t('اتحفظ', 'Saved')}: ${res.path}`)
    } catch (e: any) {
      toast(e?.message || String(e), 'err')
    } finally { setBusy(null) }
  }

  async function pickImport() {
    setImportRes(null)
    try {
      const pick = await rpc('backup.pickFile')
      if (pick?.canceled) return
      setBusy('inspect')
      const c = await rpc('backup.inspect', { path: pick.path })
      setCheck({ ...c, path: pick.path })
    } catch (e: any) {
      toast(e?.message || String(e), 'err')
    } finally { setBusy(null) }
  }

  async function applyImport() {
    if (!check?.path) return
    setBusy('apply')
    try {
      const res = await rpc('backup.apply', { path: check.path })
      setImportRes(res)
      if (res.ok) { toast(t('تم الاستيراد', 'Import complete')); refresh() } else { toast((res.errors || []).join(' · '), 'err') }
    } catch (e: any) {
      toast(e?.message || String(e), 'err')
    } finally { setBusy(null) }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{t('النظام', 'System')}</div>
          <h1>{t('البيانات والنسخ الاحتياطي', 'Data & backup')}</h1>
          <p>{t('نسخة كاملة، تصدير JSON و CSV، استيراد متحقَّق منه، وأدوات الصيانة', 'Full backup, JSON/CSV export, validated import, maintenance')}</p>
        </div>
        <button className="btn btn-sm" onClick={() => run(rpc('app.revealDb'))}>{t('افتح ملف القاعدة', 'Reveal database')}</button>
      </div>

      <div className="stat-row" style={{ marginBottom: 18 }}>
        <MiniStat k={t('حجم القاعدة', 'Database size')} v={bytes(info?.dbBytes || 0)} />
        <MiniStat k={t('طلبات حيّة', 'Live orders')} v={num(info?.counts?.orders || 0)} />
        <MiniStat k={t('مؤرشفة', 'Archived')} v={num(info?.counts?.archived || 0)} />
        <MiniStat k={t('بنود الطلبات', 'Order lines')} v={num(info?.counts?.orderLines || 0)} />
        <MiniStat k={t('فواتير', 'Invoices')} v={num(info?.counts?.invoices || 0)} />
      </div>

      <div className="grid-2">
        <div className="col" style={{ gap: 16 }}>
          <div className="panel">
            <div className="panel-head"><h2>{t('تصدير', 'Export')}</h2></div>
            <div className="panel-body">
              <p className="sm muted" style={{ marginTop: 0 }}>{t('النسخة الكاملة ملف JSON واحد فيه كل الجداول — ينفع ترجعه على أي جهاز.', 'The full backup is one JSON file with every table, restorable on any machine.')}</p>
              <div className="row wrap" style={{ gap: 8 }}>
                <button className="btn btn-primary" disabled={busy === 'backup'} onClick={() => doExport('backup')}>{t('نسخة كاملة (JSON)', 'Full backup (JSON)')}</button>
                <button className="btn" disabled={busy === 'sqlite'} onClick={() => doExport('sqlite')}>{t('نسخة SQLite', 'SQLite snapshot')}</button>
              </div>
              <div className="rule-dot" style={{ margin: '14px 0' }} />
              <div className="row wrap" style={{ gap: 8 }}>
                <button className="btn btn-sm" onClick={() => doExport('orders-json')}>{t('الطلبات JSON', 'Orders JSON')}</button>
                <button className="btn btn-sm" onClick={() => doExport('orders-csv')}>{t('الطلبات CSV', 'Orders CSV')}</button>
                <button className="btn btn-sm" onClick={() => doExport('menu-json')}>{t('المنيو JSON', 'Menu JSON')}</button>
                <button className="btn btn-sm" onClick={() => doExport('menu-csv')}>{t('المنيو CSV', 'Menu CSV')}</button>
              </div>
              {last ? (
                <div className="card-flat" style={{ marginTop: 14 }}>
                  <div className="tiny muted">{t('آخر تصدير', 'Last export')}: {last.kind}</div>
                  <div className="sm" dir="ltr" style={{ wordBreak: 'break-all' }}>{last.res.path}</div>
                  <div className="tiny muted">
                    {bytes(last.res.bytes || 0)}{last.res.rows ? ` · ${num(last.res.rows)} ${t('صف', 'rows')}` : ''}
                  </div>
                  <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => run(rpc('app.revealPath', { path: last.res.path }))}>{t('افتح المجلد', 'Open folder')}</button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2>{t('استيراد نسخة', 'Import a backup')}</h2></div>
            <div className="panel-body">
              <p className="sm muted" style={{ marginTop: 0 }}>
                {t('الملف بيتفحص الأول (الحقول والمراجع)، وقبل أي كتابة بتتعمل نسخة أمان من القاعدة الحالية. لو أي حاجة فشلت، كل حاجة بترجع زي ما كانت.', 'The file is validated first, a safety snapshot of the current database is taken, and the import runs in one transaction that rolls back on any error.')}
              </p>
              <div className="row" style={{ gap: 8 }}>
                <button className="btn" disabled={busy === 'inspect'} onClick={pickImport}>{t('اختار ملف نسخة', 'Choose backup file')}</button>
                {check?.ok ? (
                  <button className="btn btn-primary" disabled={busy === 'apply'} onClick={applyImport}>{t('استورد فعلاً', 'Import now')}</button>
                ) : null}
              </div>

              {check ? (
                <div className="card-flat" style={{ marginTop: 14 }}>
                  <div className="row-between">
                    <b>{check.ok ? t('الملف سليم', 'File is valid') : t('الملف فيه مشاكل', 'File has problems')}</b>
                    <span className={`tag ${check.ok ? 'tag-ok' : 'tag-bad'}`}>{check.ok ? 'OK' : 'INVALID'}</span>
                  </div>
                  <div className="tiny muted" dir="ltr" style={{ marginTop: 4, wordBreak: 'break-all' }}>{check.path}</div>
                  {check.counts ? (
                    <div className="row wrap" style={{ gap: 10, marginTop: 8, fontSize: 12 }}>
                      {Object.entries(check.counts).map(([k, v]) => (
                        <span key={k} className="tag">{k}: {num(Number(v))}</span>
                      ))}
                    </div>
                  ) : null}
                  {check.errors?.length ? (
                    <ul className="sm" style={{ color: 'var(--danger)', margin: '8px 0 0', paddingInlineStart: 18 }}>
                      {check.errors.map((e: string, i: number) => <li key={i}>{e}</li>)}
                    </ul>
                  ) : null}
                </div>
              ) : null}

              {importRes ? (
                <div className="card-flat" style={{ marginTop: 12 }}>
                  <b>{importRes.ok ? t('تم الاستيراد بنجاح', 'Import succeeded') : t('الاستيراد فشل', 'Import failed')}</b>
                  {importRes.safetyPath ? <div className="tiny muted" dir="ltr" style={{ wordBreak: 'break-all' }}>{t('نسخة الأمان', 'Safety copy')}: {importRes.safetyPath}</div> : null}
                  {importRes.errors?.length ? <div className="sm" style={{ color: 'var(--danger)' }}>{importRes.errors.join(' · ')}</div> : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="panel">
            <div className="panel-head"><h2>{t('الأرشيف والصيانة', 'Archive & maintenance')}</h2></div>
            <div className="panel-body col" style={{ gap: 10 }}>
              <div className="sm muted">
                {t('الطلبات المقفولة الأقدم من', 'Closed tickets older than')} <b>{info?.archiveAfterDays}</b> {t('يوم بتتنقل لجدول الأرشيف، فالجداول الحيّة تفضل سريعة.', 'days move to the archive table so the live tables stay fast.')}
              </div>
              <div className="row" style={{ gap: 8 }}>
                <button className="btn btn-sm" onClick={async () => { const r = await run(rpc('maintenance.archive', {})); setArchiveRes(r) }}>
                  {t('شغّل الأرشفة الآن', 'Run archive now')}
                </button>
                <button className="btn btn-sm" onClick={async () => { setBench(await run(rpc('perf.bench'))) }}>
                  {t('قياس الأداء', 'Benchmark')}
                </button>
              </div>
              {archiveRes ? <div className="tiny muted">{t('اتنقل', 'Moved')} {num(archiveRes.moved)} {t('طلب', 'tickets')}</div> : null}
              {bench ? (
                <table className="tbl" style={{ fontSize: 12 }}>
                  <tbody>
                    {Object.entries(bench).filter(([k]) => k !== 'counts').map(([k, v]) => (
                      <tr key={k}><td dir="ltr">{k}</td><td className="t-right num">{String(v)} ms</td></tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2>{t('اختبار السعة', 'Load test data')}</h2></div>
            <div className="panel-body col" style={{ gap: 10 }}>
              <div className="sm muted">{t('بيولّد طلبات مقفولة موزّعة على ١٨ شهر عشان تشوف النظام مع عشرات الآلاف.', 'Generates closed tickets spread over 18 months to check the app at scale.')}</div>
              <div className="row" style={{ gap: 8 }}>
                <input className="input" type="number" value={stress} onChange={(e) => setStress(Number(e.target.value))} style={{ width: 130 }} />
                <button
                  className="btn btn-sm btn-primary"
                  disabled={busy === 'stress'}
                  onClick={async () => {
                    setBusy('stress')
                    try { setStressRes(await rpc('stress.seed', { orders: stress, months: 18 })); refresh(); toast(t('اتضافت البيانات', 'Data generated')) }
                    catch (e: any) { toast(e?.message || String(e), 'err') }
                    finally { setBusy(null) }
                  }}
                >
                  {t('ولّد', 'Generate')}
                </button>
              </div>
              {stressRes ? (
                <div className="tiny muted">
                  {num(stressRes.inserted)} {t('طلب في', 'orders in')} {stressRes.ms}ms · {t('الإجمالي', 'total')} {num(stressRes.counts.orders)} {t('طلب', 'orders')} · {num(stressRes.counts.lines)} {t('بند', 'lines')}
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h2>{t('منطقة خطر', 'Danger zone')}</h2></div>
            <div className="panel-body">
              <div className="danger-zone">
                <div className="sm">{t('رجّع بيانات العرض التجريبية (بيمسح كل حاجة).', 'Reset to the demo dataset (wipes everything).')}</div>
                <button
                  className="btn btn-sm"
                  style={{ marginTop: 8, color: 'var(--danger)' }}
                  onClick={async () => { await run(rpc('maintenance.resetDemo'), t('رجعت البيانات التجريبية', 'Demo data restored')); refresh() }}
                >
                  {t('إعادة ضبط', 'Reset demo data')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {!info ? <Empty>{t('بيقرأ حالة القاعدة…', 'Reading database…')}</Empty> : null}
    </>
  )
}
