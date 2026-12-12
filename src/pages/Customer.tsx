import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LangToggle, useLang } from '../lib/i18n'
import { Logo, StatusBadge } from '../components/ui'
import { rpc, useQuery, run, money, refresh } from '../lib/api'

const STEPS: [string, string][] = [
  ['جديد', 'New'],
  ['بيتحضّر', 'Preparing'],
  ['جاهز', 'Ready'],
  ['اتقدّم', 'Served']
]

export default function Customer() {
  const { token = '' } = useParams()
  const { t, lang } = useLang()
  const [cart, setCart] = useState<Record<string, number>>({})
  const [note, setNote] = useState('')
  const [guests, setGuests] = useState(2)
  const [sheet, setSheet] = useState<'cart' | 'bill' | null>(null)
  const [activeCat, setActiveCat] = useState<string | null>(null)

  const { data: table } = useQuery(() => rpc('tables.byToken', { token }), [token])
  const { data: menu } = useQuery(() => rpc('menu.all'), [])
  const { data: settings } = useQuery(() => rpc('settings.get'), [])
  const { data: openOrders } = useQuery(
    () => (table ? rpc('orders.openForTable', { tableId: table.id }) : Promise.resolve([])),
    [table?.id]
  )
  const { data: calls } = useQuery(() => rpc('calls.open'), [])

  useEffect(() => {
    const id = setInterval(() => refresh(), 4000)
    return () => clearInterval(id)
  }, [])

  const categories = menu?.categories || []
  const items = menu?.items || []
  const symbol = settings?.symbol || 'ج.م'
  const taxRate = settings?.taxRate ?? 0.14
  const serviceRate = settings?.serviceRate ?? 0.1

  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, q]) => q > 0)
        .map(([id, qty]) => {
          const it = items.find((x: any) => x.id === id)
          return it ? { ...it, qty } : null
        })
        .filter(Boolean) as any[],
    [cart, items]
  )
  const subtotal = cartLines.reduce((s, l) => s + l.price * l.qty, 0)
  const tax = Math.round(subtotal * taxRate * 100) / 100
  const service = Math.round(subtotal * serviceRate * 100) / 100
  const grand = Math.round((subtotal + tax + service) * 100) / 100
  const billTotal = (openOrders || []).reduce((s: number, o: any) => s + o.total, 0)
  const waiterOpen = (calls || []).some((c: any) => c.tableId === table?.id && c.type === 'waiter')
  const billOpen = (calls || []).some((c: any) => c.tableId === table?.id && c.type === 'bill')

  const add = (id: string, d: number) =>
    setCart((c) => {
      const next = { ...c, [id]: Math.max(0, (c[id] || 0) + d) }
      if (!next[id]) delete next[id]
      return next
    })

  async function submit() {
    if (!table || !cartLines.length) return
    const res = await run(
      rpc('orders.create', {
        tableId: table.id,
        guests,
        note,
        lines: cartLines.map((l) => ({ itemId: l.id, nameAr: l.nameAr, nameEn: l.nameEn, price: l.price, qty: l.qty, note: '' }))
      }),
      t('تم إرسال الطلب للمطبخ', 'Order sent to the kitchen')
    )
    if (res) { setCart({}); setNote(''); setSheet(null) }
  }

  if (!table && menu) {
    return (
      <div className="cust" style={{ padding: 24 }}>
        <div className="card">
          <h2>{t('الطاولة مش موجودة', 'Table not found')}</h2>
          <p className="muted">{t('اللينك قديم أو الطاولة اتشالت.', 'This link is old or the table was removed.')}</p>
          <Link className="btn" to="/">{t('رجوع', 'Back')}</Link>
        </div>
      </div>
    )
  }

  const visibleCats = categories.filter((c: any) => c.active && items.some((i: any) => i.categoryId === c.id))

  return (
    <div className="cust">
      <div className="cust-sticky">
        <div className="cust-head">
          <div className="row" style={{ gap: 10 }}>
            <Logo light size={34} />
            <div>
              <h1>{settings ? (lang === 'ar' ? settings.nameAr : settings.nameEn) : 'سُفرة'}</h1>
              <div style={{ fontSize: 11, color: 'rgba(246,239,227,.6)', letterSpacing: '.1em' }}>
                {settings ? (lang === 'ar' ? settings.taglineAr : settings.taglineEn) : ''}
              </div>
            </div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <span className="table-pill">{table?.label || '—'}</span>
            <LangToggle light />
          </div>
        </div>
        <div className="cust-actions">
          <button
            className="btn btn-sm"
            onClick={() => table && run(rpc('calls.create', { tableId: table.id, type: 'waiter' }), t('الويتر جاي', 'Waiter is on the way'))}
            disabled={waiterOpen}
          >
            {waiterOpen ? t('الويتر جاي', 'Waiter on the way') : t('نادي الويتر', 'Call waiter')}
          </button>
          <button className="btn btn-sm" onClick={() => setSheet('bill')} disabled={!openOrders?.length}>
            {billOpen ? t('الحساب جاي', 'Bill on the way') : t('اطلب الحساب', 'Request the bill')}
          </button>
          {openOrders?.length ? <span className="cust-actions-note">{money(billTotal, symbol)}</span> : null}
        </div>
        <div className="cat-bar">
          <div className="cat-bar-inner">
            <button className="chip" aria-pressed={activeCat === null} onClick={() => setActiveCat(null)}>
              {t('الكل', 'All')}
            </button>
            {visibleCats.map((c: any) => (
              <button key={c.id} className="chip" aria-pressed={activeCat === c.id} onClick={() => setActiveCat(c.id)}>
                {lang === 'ar' ? c.nameAr : c.nameEn}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="cust-hero">
        <div className="eyebrow">{t('أهلاً بيك', 'Welcome')}</div>
        <h2 style={{ fontSize: 28, marginTop: 6 }}>
          {t('اختار من المنيو', 'Pick from the menu')}
        </h2>
        <p className="muted sm">
          {table ? `${table.zoneAr || table.zoneEn} · ${t('ضيوف', 'guests')} ${guests}` : ''}
        </p>
      </div>

      {(activeCat ? visibleCats.filter((c: any) => c.id === activeCat) : visibleCats).map((c: any) => {
        const list = items.filter((i: any) => i.categoryId === c.id)
        if (!list.length) return null
        return (
          <div className="menu-section" key={c.id}>
            <h3>{lang === 'ar' ? c.nameAr : c.nameEn} <span>{list.length} {t('صنف', 'items')}</span></h3>
            {list.map((it: any) => {
              const qty = cart[it.id] || 0
              return (
                <div className={`menu-item${it.available ? '' : ' unavailable'}`} key={it.id}>
                  <div className="menu-item-body">
                    <div className="menu-item-title">
                      <b>{lang === 'ar' ? it.nameAr : it.nameEn}</b>
                      <i />
                      <span className="price">{money(it.price, symbol)}</span>
                    </div>
                    <div className="menu-item-desc">{lang === 'ar' ? it.descAr : it.descEn}</div>
                    {!it.available ? <div className="tiny" style={{ color: 'var(--danger)' }}>{t('غير متاح دلوقتي', 'Unavailable')}</div> : null}
                  </div>
                  {it.available ? (
                    qty ? (
                      <div className="qty-stepper">
                        <button onClick={() => add(it.id, -1)} aria-label="minus">−</button>
                        <span>{qty}</span>
                        <button onClick={() => add(it.id, 1)} aria-label="plus">+</button>
                      </div>
                    ) : (
                      <button className="add-btn" onClick={() => add(it.id, 1)} aria-label="add">+</button>
                    )
                  ) : null}
                </div>
              )
            })}
          </div>
        )
      })}

      {openOrders && openOrders.length > 0 ? (
        <div className="menu-section" style={{ paddingBottom: 24 }}>
          <h3>{t('طلباتك', 'Your orders')}</h3>
          {openOrders.map((o: any) => {
            const idx = ['new', 'preparing', 'ready', 'served'].indexOf(o.status)
            return (
              <div className="order-card" key={o.id} style={{ marginTop: 8 }}>
                <div className="row-between">
                  <b>{o.code}</b>
                  <StatusBadge status={o.status} />
                </div>
                <div className="status-track">
                  {STEPS.map((s, i) => (
                    <div key={s[1]} className={`step${i <= idx ? ' on' : ''}`}>{t(s[0], s[1])}</div>
                  ))}
                </div>
                <div className="row-between sm muted" style={{ marginTop: 6 }}>
                  <span>{t('الإجمالي', 'Total')}</span>
                  <b className="num">{money(o.total, symbol)}</b>
                </div>
              </div>
            )
          })}
        </div>
      ) : null}

      {cartLines.length > 0 ? (
        <div className="cart-bar">
          <div className="grow">
            <div className="total">{money(grand, symbol)}</div>
            <div className="tiny muted">{cartLines.reduce((s, l) => s + l.qty, 0)} {t('صنف', 'items')} · {t('شامل الضريبة والخدمة', 'tax & service included')}</div>
          </div>
          <button className="btn btn-primary" onClick={() => setSheet('cart')}>{t('عرض الطلب', 'Review order')}</button>
        </div>
      ) : null}

      {sheet ? (
        <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setSheet(null)}>
          <div className="sheet">
            {sheet === 'cart' ? (
              <>
                <h3>{t('طلبك', 'Your order')}</h3>
                <p className="muted sm">{table?.label} · {t('هيتبعت للمطبخ على طول', 'goes straight to the kitchen')}</p>
                {cartLines.map((l) => (
                  <div className="cart-line" key={l.id}>
                    <div className="grow">
                      <b>{lang === 'ar' ? l.nameAr : l.nameEn}</b>
                      <div className="tiny muted">{money(l.price, symbol)}</div>
                    </div>
                    <div className="qty-stepper">
                      <button onClick={() => add(l.id, -1)}>−</button>
                      <span>{l.qty}</span>
                      <button onClick={() => add(l.id, 1)}>+</button>
                    </div>
                    <b className="num" style={{ minWidth: 70, textAlign: 'end' }}>{money(l.price * l.qty, symbol)}</b>
                  </div>
                ))}
                <div className="row" style={{ marginTop: 12, gap: 12 }}>
                  <div className="field grow">
                    <label>{t('عدد الضيوف', 'Guests')}</label>
                    <div className="qty-stepper" style={{ width: 'fit-content' }}>
                      <button onClick={() => setGuests((g) => Math.max(1, g - 1))}>−</button>
                      <span>{guests}</span>
                      <button onClick={() => setGuests((g) => g + 1)}>+</button>
                    </div>
                  </div>
                </div>
                <div className="field" style={{ marginTop: 10 }}>
                  <label>{t('ملاحظة للمطبخ (اختياري)', 'Note for the kitchen (optional)')}</label>
                  <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('مثال: بدون شطة', 'e.g. no chilli')} />
                </div>
                <div style={{ marginTop: 14 }}>
                  <div className="cart-total-row"><span>{t('المجموع', 'Subtotal')}</span><span className="num">{money(subtotal, symbol)}</span></div>
                  <div className="cart-total-row"><span>{t('ضريبة', 'Tax')} {Math.round(taxRate * 100)}%</span><span className="num">{money(tax, symbol)}</span></div>
                  <div className="cart-total-row"><span>{t('خدمة', 'Service')} {Math.round(serviceRate * 100)}%</span><span className="num">{money(service, symbol)}</span></div>
                  <div className="cart-total-row grand"><span>{t('الإجمالي', 'Total')}</span><span className="num">{money(grand, symbol)}</span></div>
                </div>
                <button className="btn btn-primary btn-block btn-lg" style={{ marginTop: 14 }} onClick={submit}>
                  {t('إرسال للمطبخ', 'Send to kitchen')}
                </button>
              </>
            ) : (
              <>
                <h3>{t('الحساب', 'The bill')}</h3>
                <p className="muted sm">{t('ده إجمالي كل الطلبات المفتوحة على الطاولة.', 'This is every open order on the table.')}</p>
                {(openOrders || []).map((o: any) => (
                  <div className="cart-line" key={o.id}>
                    <div className="grow">
                      <b>{o.code}</b>
                      <div className="tiny muted">{o.status === 'closed' ? t('مقفول', 'Closed') : t('مفتوح', 'Open')}</div>
                    </div>
                    <b className="num">{money(o.total, symbol)}</b>
                  </div>
                ))}
                <div className="cart-total-row grand"><span>{t('الإجمالي', 'Total')}</span><span className="num">{money(billTotal, symbol)}</span></div>
                <button
                  className="btn btn-primary btn-block btn-lg"
                  style={{ marginTop: 14 }}
                  disabled={billOpen}
                  onClick={() => table && run(rpc('calls.create', { tableId: table.id, type: 'bill' }), t('الويتر جاي بالحساب', 'The waiter is coming with the bill'))}
                >
                  {billOpen ? t('الحساب في الطريق', 'Bill on the way') : t('اطلب الحساب من الويتر', 'Ask the waiter for the bill')}
                </button>
                <button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={() => setSheet(null)}>{t('تمام', 'Done')}</button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
