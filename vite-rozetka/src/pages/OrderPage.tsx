import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Button, ButtonLink, ErrorText } from '../components/Field'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { OrderTracker, Pill } from '../components/Kit'
import { ProductVisual } from '../components/ProductCard'
import { goodsLabel } from '../lib/catalog'
import { deliveryLabel, formatMoney, orderNumber, orderStatusLabel, orderStep, paymentLabel } from '../lib/format'
import type { Order, PaymentStart } from '../types'
import { ProcessingModal } from './CheckoutPage'

// «17 · Замовлення успішно оформлено» — також сторінка деталей замовлення.
export function OrderPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const location = useLocation()
  const placed = Boolean((location.state as { placed?: boolean } | null)?.placed)
  const liqpayForm = useRef<HTMLFormElement>(null)
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [paying, setPaying] = useState(false)
  const [payMessage, setPayMessage] = useState('')
  const [liqpay, setLiqpay] = useState<PaymentStart | null>(null)

  useEffect(() => {
    api<Order>(`/api/orders/${id}`)
      .then(setOrder)
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Замовлення не знайдено.'))
  }, [id])

  useEffect(() => {
    if (liqpay?.data && liqpay.signature)
      liqpayForm.current?.submit()
  }, [liqpay])

  if (error && !order)
    return <div className="mx-auto max-w-[1440px] px-4 py-12 lg:px-10"><ErrorText>{error}</ErrorText></div>
  if (!order)
    return <div className="mx-auto max-w-[760px] px-4 pt-12"><span className="block h-[742px] rounded-2xl bg-skeleton" /></div>

  const current = order
  const canCancel = current.status === 'New' || current.status === 'AwaitingPayment'
  const count = current.items.reduce((sum, item) => sum + item.quantity, 0)
  const cancelled = current.status === 'Cancelled'

  async function cancel() {
    setBusy(true)
    setError('')
    try {
      setOrder(await api<Order>(`/api/orders/${current.id}/cancel`, { method: 'POST' }))
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося скасувати замовлення.')
    } finally {
      setBusy(false)
    }
  }

  async function pay() {
    setBusy(true)
    setPaying(true)
    setError('')
    setPayMessage('')
    try {
      const started = await api<PaymentStart>(`/api/orders/${current.id}/pay`, { method: 'POST' })
      setPayMessage(started.message)
      if (started.mode === 'liqpay')
        setLiqpay(started)
      if (started.order)
        setOrder(started.order)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося почати оплату.')
    } finally {
      setBusy(false)
      setPaying(false)
    }
  }

  const tiles: [IconName, string, string, string][] = [
    ['truck', 'Доставка', `${deliveryLabel[current.deliveryMethod] ?? current.deliveryMethod}, ${current.deliveryAddress}`, current.city],
    ['card', 'Оплата', paymentLabel[current.paymentMethod] === 'Карткою' ? 'Карткою онлайн' : paymentLabel[current.paymentMethod] ?? current.paymentMethod, current.status === 'AwaitingPayment' ? 'Очікує оплату' : current.paymentMethod === 'card' && !cancelled ? 'Оплачено' : orderStatusLabel[current.status] ?? current.status],
    ['package', 'Сума', formatMoney(current.total), goodsLabel(count)],
  ]

  return (
    <section className="mx-auto flex max-w-[1440px] flex-col items-center px-4 pb-14 pt-12 lg:px-10">
      <div className="flex w-[760px] max-w-full flex-col items-center gap-5 rounded-2xl bg-surface p-6 text-center sm:p-12">
        <div className="ornament-light w-full rounded-xl" aria-hidden />
        <span className={`grid h-24 w-24 place-items-center rounded-full ${cancelled ? 'bg-bg-muted text-text-muted' : 'bg-success-soft text-success'}`}>
          <Icon name={cancelled ? 'close' : 'check'} size={48} />
        </span>
        <h1 className="t-h1 text-text">{cancelled ? 'Замовлення скасовано' : placed ? 'Дякуємо! Замовлення оформлено' : `Замовлення № ${orderNumber(current.id)}`}</h1>
        <Pill>Замовлення № {orderNumber(current.id)}</Pill>
        <p className="t-body-l text-text-muted">
          {cancelled
            ? 'Якщо оплата вже пройшла, кошти повернуться на картку протягом кількох днів.'
            : `Ми надіслали SMS та лист із деталями${user?.email ? ` на ${user.email}` : ''}. Повідомимо, щойно посилка буде у відділенні.`}
        </p>
        <div className="grid w-full gap-4 text-left sm:grid-cols-3">
          {tiles.map(([icon, label, first, second]) => (
            <div key={label} className="flex flex-col gap-1.5 rounded-xl bg-bg-muted p-4">
              <span className="flex items-center gap-2 t-caption-semibold text-text-muted"><Icon name={icon} size={18} className="text-primary" />{label}</span>
              <span className="t-body-m-semibold text-text">{first}<br />{second}</span>
            </div>
          ))}
        </div>
        {!cancelled ? <div className="w-full"><OrderTracker current={orderStep(current.status)} done={current.status === 'Completed'} /></div> : null}
        {!placed ? <ul className="flex w-full flex-col gap-3 text-left">
          {current.items.map((item) => (
            <li key={`${item.productId}-${item.productName}`} className="flex items-center gap-3">
              <ProductVisual name={item.productName} imageUrl={null} icon={28} className="h-14 w-14 shrink-0 rounded-xl" />
              <Link to={`/products/${item.productId}`} className="min-w-0 flex-1 t-body-m text-text hover:text-primary">{item.productName}</Link>
              <span className="t-caption-semibold text-text-muted">{item.quantity} × {formatMoney(item.unitPrice)}</span>
            </li>
          ))}
        </ul> : null}
        {!placed && current.comment ? <p className="w-full text-left t-caption text-text-muted">Коментар: {current.comment}</p> : null}
        <ErrorText>{error}</ErrorText>
        {payMessage ? <p className="t-body-m text-text-muted">{payMessage}</p> : null}
        <div className="grid w-full gap-3 sm:grid-cols-2">
          <ButtonLink to="/catalog" variant="secondary">Продовжити покупки</ButtonLink>
          {current.status === 'AwaitingPayment'
            ? <Button className="self-start" disabled={busy} onClick={() => void pay()}>Оплатити карткою</Button>
            : <ButtonLink to="/orders" className="self-start">Відстежити замовлення</ButtonLink>}
        </div>
        {canCancel && !placed ? <Button variant="soft" disabled={busy} onClick={() => void cancel()}>Скасувати замовлення</Button> : null}
      </div>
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
