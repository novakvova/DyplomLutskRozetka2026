import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Button, Checkbox, ErrorText, Field } from '../components/Field'
import { Breadcrumbs, Modal, Spinner } from '../components/Kit'
import { ProductVisual } from '../components/ProductCard'
import { cartChanged } from '../lib/cart'
import { formatMoney, formatPhone } from '../lib/format'
import type { Cart, City, Order, PaymentStart, Warehouse } from '../types'
import { cartTotals } from './CartPage'

type Delivery = 'np' | 'courier' | 'pickup' | 'ukrposhta'
type Payment = 'card' | 'wallet' | 'parts' | 'cash'

function tomorrow() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' }).format(date)
}

function Step({ number, title, action, children }: { number: number, title: string, action?: ReactNode, children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl bg-surface p-7">
      <div className="flex items-center gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary t-body-m-semibold text-on-primary">{number}</span>
        <h2 className="flex-1 t-h2 text-text">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function Option({ checked, onSelect, title, note, aside, asideTone = 'text', name }: { checked: boolean, onSelect: () => void, title: string, note: string, aside?: string, asideTone?: 'text' | 'success', name: string }) {
  return (
    <label className={`flex cursor-pointer items-center gap-3.5 rounded-xl px-4 py-3.5 ${checked ? 'border-2 border-primary bg-primary-soft' : 'border border-border bg-surface hover:border-primary'}`}>
      <input type="radio" name={name} className="peer sr-only" checked={checked} onChange={onSelect} />
      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 bg-surface peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 ${checked ? 'border-primary' : 'border-border'}`} aria-hidden>
        {checked ? <span className="h-2.5 w-2.5 rounded-full bg-primary" /> : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="t-body-m-semibold text-text">{title}</span>
        <span className="t-caption text-text-muted">{note}</span>
      </span>
      {aside ? <span className={`t-body-m-semibold ${asideTone === 'success' ? 'text-success' : 'text-text'}`}>{aside}</span> : null}
    </label>
  )
}

export function ProcessingModal() {
  const [progress, setProgress] = useState(20)
  useEffect(() => {
    const timer = window.setInterval(() => setProgress((value) => Math.min(92, value + 6)), 250)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <Modal label="Обробляємо оплату" className="flex w-[440px] max-w-full flex-col items-center gap-4 p-10">
      <Spinner size={56} />
      <p className="t-h2 text-text">Обробляємо оплату…</p>
      <p className="text-center t-body-m text-text-muted">Не закривайте сторінку. Це займе кілька секунд.</p>
      <span className="h-1.5 w-full overflow-hidden rounded-[3px] bg-bg-muted"><span className="block h-full rounded-[3px] bg-primary transition-[width] duration-200" style={{ width: `${progress}%` }} /></span>
    </Modal>
  )
}

export function CheckoutPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const liqpayForm = useRef<HTMLFormElement>(null)
  const [cart, setCart] = useState<Cart | null>(null)
  const [contact, setContact] = useState({ firstName: '', lastName: '', phone: '' })
  const [delivery, setDelivery] = useState<Delivery>('np')
  const [payment, setPayment] = useState<Payment>('card')
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [comment, setComment] = useState('')
  const [agree, setAgree] = useState(true)
  const [cities, setCities] = useState<City[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [paying, setPaying] = useState(false)
  const [liqpay, setLiqpay] = useState<PaymentStart | null>(null)

  useEffect(() => {
    if (!user)
      return
    setContact({ firstName: user.firstName, lastName: user.lastName, phone: formatPhone(user.phone) })
  }, [user])

  useEffect(() => {
    api<Cart>('/api/cart')
      .then(setCart)
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Не вдалося відкрити кошик.'))
  }, [])

  useEffect(() => {
    if (delivery !== 'np' || city.trim().length < 2 || cities.some((item) => item.name === city)) {
      setCities([])
      return
    }
    const timer = window.setTimeout(() => {
      api<City[]>(`/api/delivery/cities?query=${encodeURIComponent(city.trim())}`).then(setCities).catch(() => setCities([]))
    }, 300)
    return () => window.clearTimeout(timer)
    // Підказки шукаємо лише за введеним текстом.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, delivery])

  useEffect(() => {
    if (liqpay?.data && liqpay.signature)
      liqpayForm.current?.submit()
  }, [liqpay])

  function pickCity(next: City) {
    setCity(next.name)
    setCities([])
    setAddress('')
    api<Warehouse[]>(`/api/delivery/warehouses?cityRef=${encodeURIComponent(next.ref)}`).then(setWarehouses).catch(() => setWarehouses([]))
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!agree) {
      setError('Підтвердьте згоду з умовами використання.')
      return
    }
    setBusy(true)
    setError('')
    const method = { np: 'nova_poshta', courier: 'nova_poshta', pickup: 'pickup', ukrposhta: 'ukrposhta' }[delivery]
    const where = delivery === 'pickup' ? 'Магазин Hopely, вул. Хрещатик, 1' : delivery === 'courier' ? `Курʼєр: ${address}` : address
    const notes = [payment === 'wallet' ? 'Оплата: Apple Pay / Google Pay' : '', payment === 'parts' ? 'Оплата частинами' : '', comment.trim()].filter(Boolean).join('. ')
    try {
      const order = await api<Order>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          recipientName: `${contact.firstName} ${contact.lastName}`.trim(),
          phone: contact.phone,
          city: delivery === 'pickup' ? 'Київ' : city,
          deliveryMethod: method,
          deliveryAddress: where,
          paymentMethod: payment === 'cash' ? 'cash_on_delivery' : 'card',
          comment: notes || null,
        }),
      })
      cartChanged()
      if (payment === 'cash') {
        navigate(`/orders/${order.id}`, { replace: true, state: { placed: true } })
        return
      }
      setPaying(true)
      const started = await api<PaymentStart>(`/api/orders/${order.id}/pay`, { method: 'POST' })
      if (started.mode === 'liqpay' && started.data && started.signature) {
        setLiqpay(started)
        return
      }
      navigate(`/orders/${order.id}`, { replace: true, state: { placed: true } })
    } catch (reason) {
      setPaying(false)
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося оформити замовлення.')
    } finally {
      setBusy(false)
    }
  }

  const totals = cartTotals(cart)
  const monthly = Math.round(totals.total / 24)

  return (
    <section className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pb-14 pt-5 lg:px-10">
      <Breadcrumbs items={[{ label: 'Кошик', to: '/cart' }, { label: 'Оформлення замовлення' }]} />
      <h1 className="t-h1 text-text">Оформлення замовлення</h1>
      <form className="flex flex-col gap-6 lg:flex-row lg:items-start" onSubmit={(event) => void onSubmit(event)}>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Step number={1} title="Контактні дані" action={<Link to="/profile" className="t-body-m-semibold text-primary">Змінити</Link>}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Імʼя" name="firstName" autoComplete="given-name" required value={contact.firstName} onChange={(event) => setContact({ ...contact, firstName: event.target.value })} />
              <Field label="Прізвище" name="lastName" autoComplete="family-name" required value={contact.lastName} onChange={(event) => setContact({ ...contact, lastName: event.target.value })} />
              <Field label="Номер телефону" name="phone" type="tel" autoComplete="tel" required placeholder="+380 67 123 45 67" value={contact.phone} onChange={(event) => setContact({ ...contact, phone: event.target.value })} />
              <Field label="Електронна пошта" name="email" type="email" readOnly value={user?.email ?? ''} />
            </div>
          </Step>

          <Step number={2} title="Доставка">
            <Option name="delivery" checked={delivery === 'np'} onSelect={() => setDelivery('np')} title="Нова пошта — у відділення" note={`Завтра, ${tomorrow()}`} aside={totals.freeDelivery ? 'Безкоштовно' : 'За тарифом'} asideTone="success" />
            <Option name="delivery" checked={delivery === 'courier'} onSelect={() => setDelivery('courier')} title="Курʼєр Нової пошти" note="Завтра з 10:00 до 20:00" aside="99 ₴" />
            <Option name="delivery" checked={delivery === 'pickup'} onSelect={() => setDelivery('pickup')} title="Самовивіз з магазину Hopely" note="Сьогодні після 18:00 · Київ, вул. Хрещатик, 1" aside="Безкоштовно" asideTone="success" />
            <Option name="delivery" checked={delivery === 'ukrposhta'} onSelect={() => setDelivery('ukrposhta')} title="Укрпошта" note="2–4 дні" aside="45 ₴" />
            {delivery !== 'pickup' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="relative">
                  <Field label="Місто" name="city" autoComplete="address-level2" required placeholder="Почніть вводити назву" value={city} onChange={(event) => { setCity(event.target.value); setWarehouses([]) }} />
                  {cities.length > 0 ? (
                    <ul className="absolute inset-x-0 top-full z-10 mt-1 max-h-60 overflow-y-auto rounded-lg border border-border bg-surface py-1 shadow-[0_16px_48px_rgba(0,0,0,0.12)]">
                      {cities.map((item) => (
                        <li key={item.ref}><button type="button" className="w-full px-4 py-2 text-left t-body-m text-text hover:bg-primary-soft" onClick={() => pickCity(item)}>{item.name}</button></li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                {delivery === 'np' && warehouses.length > 0 ? (
                  <label className="flex flex-col gap-1.5">
                    <span className="t-caption-semibold text-text-muted">Відділення</span>
                    <select className="h-12 w-full rounded-lg border border-border bg-surface px-4 t-body-l text-text outline-none focus:border-primary" required value={address} onChange={(event) => setAddress(event.target.value)}>
                      <option value="">Оберіть відділення</option>
                      {warehouses.map((item) => <option key={item.ref} value={item.name}>{item.name}</option>)}
                    </select>
                  </label>
                ) : (
                  <Field label={delivery === 'courier' ? 'Адреса' : 'Відділення'} name="address" required placeholder={delivery === 'courier' ? 'Вулиця, будинок, квартира' : '№ відділення'} value={address} onChange={(event) => setAddress(event.target.value)} />
                )}
              </div>
            ) : null}
          </Step>

          <Step number={3} title="Оплата">
            <Option name="payment" checked={payment === 'card'} onSelect={() => setPayment('card')} title="Карткою онлайн" note="Visa, Mastercard — безпечна оплата" />
            <Option name="payment" checked={payment === 'wallet'} onSelect={() => setPayment('wallet')} title="Apple Pay / Google Pay" note="Оплата в один дотик" />
            <Option name="payment" checked={payment === 'parts'} onSelect={() => setPayment('parts')} title="Оплата частинами" note="До 24 платежів без переплат" aside={`${formatMoney(monthly)}/міс.`} />
            <Option name="payment" checked={payment === 'cash'} onSelect={() => setPayment('cash')} title="Під час отримання" note="Готівкою або карткою у відділенні" aside="+20 ₴ + 2%" />
            {payment === 'card' ? (
              <>
                <div className="grid gap-4 sm:grid-cols-3" aria-hidden>
                  <Field label="Номер картки" tabIndex={-1} readOnly value="••••  ••••  ••••  ••••" />
                  <Field label="Термін дії" tabIndex={-1} readOnly value="ММ/РР" />
                  <Field label="CVV" tabIndex={-1} readOnly value="•••" />
                </div>
                <p className="-mt-2 t-caption text-text-muted">Дані картки ви введете на захищеній сторінці платіжного сервісу після підтвердження — Hopely їх не зберігає.</p>
              </>
            ) : null}
          </Step>

          <Step number={4} title="Коментар до замовлення">
            <Field label="Коментар (необовʼязково)" name="comment" placeholder="Наприклад: зателефонуйте перед доставкою" value={comment} onChange={(event) => setComment(event.target.value)} />
          </Step>
        </div>

        <aside className="flex flex-col gap-3.5 rounded-2xl bg-surface p-7 lg:sticky lg:top-6 lg:w-[420px] lg:shrink-0">
          <h2 className="t-h2 text-text">Ваше замовлення</h2>
          {!cart ? <p className="t-body-m text-text-muted">Завантаження…</p> : null}
          {cart && totals.items.length === 0 ? <p className="t-body-m text-text-muted">Кошик порожній. <Link className="text-primary" to="/catalog">До каталогу</Link></p> : null}
          {totals.items.map((item) => (
            <div key={item.productId} className="flex items-center gap-3">
              <ProductVisual name={item.name} imageUrl={item.imageUrl} icon={28} className="h-14 w-14 shrink-0 rounded-xl" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="line-clamp-2 t-body-m text-text">{item.name}</span>
                <span className="t-caption-semibold text-text-muted">{item.quantity} × {formatMoney(item.unitPrice)}</span>
              </span>
            </div>
          ))}
          <div className="h-px bg-border" aria-hidden />
          <p className="flex justify-between t-body-m text-text-muted">Товари ({totals.count}) <span className="t-body-m-semibold text-text">{formatMoney(totals.goods)}</span></p>
          {totals.discount > 0 ? <p className="flex justify-between t-body-m text-text-muted">Знижка <span className="t-body-m-semibold text-success">−{formatMoney(totals.discount)}</span></p> : null}
          <p className="flex justify-between t-body-m text-text-muted">Доставка <span className={`t-body-m-semibold ${totals.freeDelivery && (delivery === 'np' || delivery === 'pickup') ? 'text-success' : 'text-text'}`}>{delivery === 'pickup' || (delivery === 'np' && totals.freeDelivery) ? 'Безкоштовно' : 'За тарифом перевізника'}</span></p>
          <div className="h-px bg-border" aria-hidden />
          <p className="flex items-center justify-between t-body-l-medium text-text-muted">До сплати <span className="t-price-l text-text">{formatMoney(totals.total)}</span></p>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full" disabled={busy || !cart || totals.items.length === 0}>Підтвердити замовлення</Button>
          <Checkbox checked={agree} onChange={setAgree}><span className="t-body-m text-text">Погоджуюсь з умовами використання</span></Checkbox>
          <p className="t-caption text-text-muted">Ваші дані захищені. Оплата проходить через захищене зʼєднання.</p>
        </aside>
      </form>

      {paying ? <ProcessingModal /> : null}
      {liqpay?.data && liqpay.signature ? (
        <form ref={liqpayForm} action="https://www.liqpay.ua/api/3/checkout" method="POST" className="hidden">
          <input type="hidden" name="data" value={liqpay.data} />
          <input type="hidden" name="signature" value={liqpay.signature} />
        </form>
      ) : null}
    </section>
  )
}
