export const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
export const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

export function money(n: number, symbol = 'ج.م') {
  const v = Math.round(n * 100) / 100
  return `${nf2.format(v)} ${symbol}`
}

export function num(n: number) {
  return nf.format(n)
}

export function clock(ts: number) {
  return new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export function dayKey(ts: number | Date) {
  const d = new Date(ts)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function dayLabel(key: string, lang: 'ar' | 'en') {
  const d = new Date(`${key}T12:00:00`)
  return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

export function elapsed(from: number, now = Date.now()) {
  const sec = Math.max(0, Math.floor((now - from) / 1000))
  const m = Math.floor(sec / 60)
  const s = sec % 60
  if (m < 60) return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  const h = Math.floor(m / 60)
  return `${h}:${String(m % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function hourLabel(h: number) {
  return `${String(h).padStart(2, '0')}:00`
}
