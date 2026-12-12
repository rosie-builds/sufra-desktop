import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useT } from '../lib/i18n'
import { useToasts } from '../lib/api'

export function Logo({ light = false, size = 38 }: { light?: boolean; size?: number }) {
  return (
    <div
      className="brand-mark"
      style={{ width: size, height: size, background: light ? 'var(--ivory)' : 'var(--ink)', borderRadius: Math.round(size * 0.29) }}
    >
      <svg width={size * 0.66} height={size * 0.66} viewBox="0 0 64 64" aria-hidden>
        <circle cx="32" cy="34" r="17" fill="none" stroke={light ? '#14201A' : '#F6EFE3'} strokeWidth="3" />
        <circle cx="32" cy="34" r="6" fill="#C0562F" />
        <path d="M22 15c4-5 16-5 20 0" fill="none" stroke="#E3A03C" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  )
}

export const STATUS_KEY: Record<string, [string, string]> = {
  new: ['جديد', 'New'],
  preparing: ['بيتحضّر', 'Preparing'],
  ready: ['جاهز', 'Ready'],
  served: ['اتقدّم', 'Served'],
  closed: ['مقفول', 'Closed']
}

export function StatusBadge({ status }: { status: string }) {
  const t = useT()
  const cls =
    status === 'new' ? 'badge-new' : status === 'preparing' ? 'badge-prep' : status === 'ready' ? 'badge-ready' : status === 'served' ? 'badge-served' : 'badge-closed'
  const [ar, en] = STATUS_KEY[status] || [status, status]
  return <span className={`badge ${cls}`}>{t(ar, en)}</span>
}

export function Modal({
  open, onClose, title, children, footer, wide
}: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="qr-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card" style={{ maxWidth: wide ? 720 : 440, width: '100%', maxHeight: '90vh', overflow: 'auto' }}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h3 style={{ fontSize: 21 }}>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="close">✕</button>
        </div>
        {children}
        {footer ? <div style={{ marginTop: 16 }}>{footer}</div> : null}
      </div>
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div style={{ border: '1.5px dashed var(--line-2)', borderRadius: 12, padding: '26px 16px', textAlign: 'center', color: 'var(--muted)', fontSize: 13.5 }}>
      {children}
    </div>
  )
}

export function Stat({ k, v, s, accent }: { k: string; v: ReactNode; s?: ReactNode; accent?: boolean }) {
  return (
    <div className={`stat${accent ? ' accent' : ''}`}>
      <div className="k">{k}</div>
      <div className="v">{v}</div>
      {s ? <div className="s">{s}</div> : null}
    </div>
  )
}

export function MiniStat({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="mini-stat">
      <div className="k">{k}</div>
      <div className="v">{v}</div>
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {hint ? <div className="hint">{hint}</div> : null}
    </div>
  )
}

export function Toaster() {
  const list = useToasts()
  if (!list.length) return null
  return (
    <div className="toaster">
      {list.map((t) => (
        <div key={t.id} className={`toast ${t.kind === 'err' ? 'err' : ''}`}>{t.text}</div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ pager */
export function Pager({
  page, pageSize, total, onPage, onPageSize, sizes = [25, 50, 100, 250]
}: { page: number; pageSize: number; total: number; onPage: (p: number) => void; onPageSize?: (n: number) => void; sizes?: number[] }) {
  const t = useT()
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const window_ = useMemo(() => {
    const out: number[] = []
    const start = Math.max(1, Math.min(page - 2, pages - 4))
    for (let i = start; i < start + 5 && i <= pages; i++) out.push(i)
    return out
  }, [page, pages])
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  return (
    <div className="pager">
      <div className="info">
        {t(`من ${from} لـ ${to} من ${total.toLocaleString('en-US')}`, `${from}–${to} of ${total.toLocaleString('en-US')}`)}
      </div>
      <div className="row" style={{ gap: 10 }}>
        {onPageSize ? (
          <select className="select-sm" value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} aria-label="page size">
            {sizes.map((s) => <option key={s} value={s}>{s} / {t('صفحة', 'page')}</option>)}
          </select>
        ) : null}
        <div className="pages">
          <button onClick={() => onPage(1)} disabled={page <= 1} title="first">«</button>
          <button onClick={() => onPage(page - 1)} disabled={page <= 1}>‹</button>
          {window_.map((p) => (
            <button key={p} onClick={() => onPage(p)} aria-current={p === page}>{p}</button>
          ))}
          <button onClick={() => onPage(page + 1)} disabled={page >= pages}>›</button>
          <button onClick={() => onPage(pages)} disabled={page >= pages} title="last">»</button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------- virtual rows hook */
export function useVirtualRows(count: number, rowHeight: number, enabled: boolean) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [height, setHeight] = useState(600)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onScroll = () => setScrollTop(el.scrollTop)
    el.addEventListener('scroll', onScroll, { passive: true })
    const ro = new ResizeObserver(() => setHeight(el.clientHeight))
    ro.observe(el)
    setHeight(el.clientHeight)
    return () => { el.removeEventListener('scroll', onScroll); ro.disconnect() }
  }, [enabled])

  if (!enabled) return { ref, start: 0, end: count, topPad: 0, bottomPad: 0 }
  const overscan = 8
  const visible = Math.ceil(height / rowHeight) + overscan * 2
  const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan)
  const end = Math.min(count, start + visible)
  return { ref, start, end, topPad: start * rowHeight, bottomPad: Math.max(0, (count - end) * rowHeight) }
}

export function Spacer({ height }: { height: number }) {
  if (height <= 0) return null
  return <tr aria-hidden style={{ height }}><td colSpan={99} style={{ padding: 0, border: 0 }} /></tr>
}
