import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api'
import { AccountMenu } from '../components/AccountMenu'
import { Button, ButtonLink, ErrorText } from '../components/Field'
import { Breadcrumbs, OrderTracker, Pill } from '../components/Kit'
import { ProductVisual } from '../components/ProductCard'
import { cartChanged } from '../lib/cart'
import { formatMoney, longDate, orderNumber, orderStatusLabel, orderStep } from '../lib/format'
import type { Order, Product } from '../types'

type Filter = 'all' | 'active' | 'done'

const isActive = (order: Order) => order.status !== 'Completed' && order.status !== 'Cancelled'

// «18 · Особистий кабінет — мої замовлення»
export function OrdersPage() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<Order[]>([])
  const [images, setImages] = useState<Record<number, string | null>>({})
  const [filter, setFilter] = useState<Filter>('all')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<Order[]>('/api/orders')
      .then(setOrders)
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Не вдалося відкрити замовлення.'))
      .finally(() => setLoading(false))
    api<Product[]>('/api/products')
      .then((items) => setImages(Object.fromEntries(items.map((item) => [item.id, item.imageUrl]))))
      .catch(() => setImages({}))
  }, [])

  async function cancel(order: Order) {
    setBusy(true)
    setError('')
    try {
      const next = await api<Order>(`/api/orders/${order.id}/cancel`, { method: 'POST' })
      setOrders((list) => list.map((item) => item.id === next.id ? next : item))
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося скасувати замовлення.')
    } finally {
      setBusy(false)
    }
  }

  async function repeat(order: Order) {
    setBusy(true)
    setError('')
    try {
      for (const item of order.items)
        await api('/api/cart', { method: 'POST', body: JSON.stringify({ productId: item.productId }) })
      cartChanged()
      navigate('/cart')
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося додати товари в кошик.')
    } finally {
      setBusy(false)
    }
  }

  const active = orders.filter(isActive)
  const done = orders.filter((order) => !isActive(order))
  const shown = filter === 'active' ? active : filter === 'done' ? done : orders
  const tabs: [Filter, string][] = [['all', `Усі (${orders.length})`], ['active', `Активні (${active.length})`], ['done', `Завершені (${done.length})`]]

  return (
    <section className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pb-14 pt-5 lg:px-10">
      <Breadcrumbs items={[{ label: 'Особистий кабінет', to: '/profile' }, { label: 'Мої замовлення' }]} />
      <div className="flex flex-col gap-6 lg:flex-row">
        <AccountMenu active="orders" />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <h1 className="t-h1 text-text">Мої замовлення</h1>
          <div className="flex flex-wrap gap-2" role="tablist">
            {tabs.map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={filter === value} onClick={() => setFilter(value)} className={`h-9 rounded-[20px] px-4 py-2 t-body-m-semibold ${filter === value ? 'bg-primary text-on-primary' : 'bg-surface text-text hover:text-primary'}`}>
                {label}
              </button>
            ))}
          </div>
          <ErrorText>{error}</ErrorText>
          {loading ? <span className="h-[314px] rounded-2xl bg-skeleton" /> : null}
          {!loading && shown.length === 0 ? (
            <div className="flex flex-col items-start gap-4 rounded-2xl bg-surface p-6">
              <p className="t-body-l text-text-muted">{orders.length === 0 ? 'Замовлень ще немає.' : 'У цьому розділі замовлень немає.'}</p>
              <ButtonLink to="/catalog">Перейти до каталогу</ButtonLink>
            </div>
          ) : null}
          {shown.map((order) => {
            const live = isActive(order)
            const cancellable = order.status === 'New' || order.status === 'AwaitingPayment'
            return (
              <article key={order.id} className="flex flex-col gap-[18px] rounded-2xl bg-surface p-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-0.5">
                    <h2 className="t-h3 text-text">№ {orderNumber(order.id)}</h2>
                    <p className="t-caption text-text-muted">від {longDate(order.createdAt)}</p>
                  </div>
                  <Pill tone={order.status === 'Completed' ? 'success' : order.status === 'Cancelled' ? 'muted' : 'primary'}>
                    {order.status === 'Completed' ? 'Доставлено' : orderStatusLabel[order.status] ?? order.status}
                  </Pill>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-2">
                    {order.items.slice(0, 6).map((item) => (
                      <ProductVisual key={`${item.productId}-${item.productName}`} name={item.productName} imageUrl={images[item.productId] ?? null} icon={30} className="h-16 w-16 rounded-xl" />
                    ))}
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="t-caption text-text-muted">Сума замовлення</span>
                    <span className="t-price-m text-text">{formatMoney(order.total)}</span>
                  </div>
                </div>
                {live ? <OrderTracker current={orderStep(order.status)} /> : null}
                <div className="flex flex-wrap items-start gap-3">
                  {live ? (
                    <>
                      <ButtonLink to={`/orders/${order.id}`}>Деталі замовлення</ButtonLink>
                      {cancellable ? <Button variant="soft" disabled={busy} onClick={() => void cancel(order)}>Скасувати</Button> : null}
                    </>
                  ) : (
                    <>
                      <Button variant="secondary" disabled={busy} onClick={() => void repeat(order)}>Купити ще раз</Button>
                      {order.status === 'Completed' && order.items[0]
                        ? <ButtonLink to={`/products/${order.items[0].productId}`} variant="soft">Залишити відгук</ButtonLink>
                        : <ButtonLink to={`/orders/${order.id}`} variant="soft">Деталі замовлення</ButtonLink>}
                    </>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
