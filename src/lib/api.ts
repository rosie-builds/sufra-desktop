import { useEffect, useRef, useState } from 'react'

type Bridge = { call: (method: string, payload?: any) => Promise<any>; platform: string; versions: Record<string, string> }

declare global {
  interface Window { sufra?: Bridge }
}

const bridge = (): Bridge => {
  if (!window.sufra) throw new Error('جسر قاعدة البيانات مش متاح — شغّل التطبيق من Electron')
  return window.sufra
}

export function rpc<T = any>(method: string, payload?: any): Promise<T> {
  return bridge().call(method, payload) as Promise<T>
}

export const platform = () => (window.sufra ? window.sufra.platform : 'web')

/* ------------------------------------------------------------------ refresh */
let listeners = new Set<() => void>()
let timer: any = null

export function refresh() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    listeners.forEach((l) => l())
  }, 40)
}

/** Runs an async query against the database and re-runs it after any mutation. */
export function useQuery<T>(fn: () => Promise<T>, deps: any[] = []): { data?: T; loading: boolean; error?: string; reload: () => void } {
  const [data, setData] = useState<T | undefined>(undefined)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | undefined>(undefined)
  const fnRef = useRef(fn)
  fnRef.current = fn
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let alive = true
    const runQuery = () => {
      fnRef.current()
        .then((d) => { if (alive) { setData(d); setError(undefined) } })
        .catch((e) => { if (alive) setError(e?.message || String(e)) })
        .finally(() => { if (alive) setLoading(false) })
    }
    runQuery()
    const l = () => runQuery()
    listeners.add(l)
    return () => { alive = false; listeners.delete(l) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce])

  return { data, loading, error, reload: () => setNonce((n) => n + 1) }
}

/* ------------------------------------------------------------------- toasts */
type ToastMsg = { id: number; text: string; kind: 'ok' | 'err' }
let toastListeners = new Set<(t: ToastMsg[]) => void>()
let toasts: ToastMsg[] = []
let toastId = 1

export function toast(text: string, kind: 'ok' | 'err' = 'ok') {
  const t = { id: toastId++, text, kind }
  toasts = [...toasts, t]
  toastListeners.forEach((l) => l(toasts))
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id)
    toastListeners.forEach((l) => l(toasts))
  }, kind === 'err' ? 6000 : 3200)
}

export function useToasts() {
  const [list, setList] = useState<ToastMsg[]>(toasts)
  useEffect(() => {
    toastListeners.add(setList)
    return () => { toastListeners.delete(setList) }
  }, [])
  return list
}

export async function run<T>(p: Promise<T>, okMsg?: string): Promise<T | undefined> {
  try {
    const res = await p
    if (okMsg) toast(okMsg)
    refresh()
    return res
  } catch (e: any) {
    toast(e?.message || String(e), 'err')
    return undefined
  }
}

/* ------------------------------------------------------------------ helpers */
export const money = (n: number, symbol = 'ج.م') => {
  const v = Math.round((Number(n) || 0) * 100) / 100
  return `${new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(v)} ${symbol}`
}
export const num = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Number(n) || 0)
export const clock = (ts?: number | null) => (ts ? new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—')
export const dateTime = (ts?: number | null) =>
  ts ? `${new Date(ts).toLocaleDateString('en-GB')} · ${clock(ts)}` : '—'
export const dayKey = (ts: number | Date) => {
  const d = new Date(ts)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
export const startOfDay = (ms: number) => {
  const d = new Date(ms)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}
export const bytes = (n: number) => {
  if (!n) return '0'
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let v = n
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++ }
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${units[i]}`
}
