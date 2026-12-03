import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import { Button, ButtonLink, ErrorText } from '../components/Field'
import { Icon } from '../components/Icon'
import { Breadcrumbs } from '../components/Kit'
import { ProductRow, ProductVisual } from '../components/ProductCard'
import { cartChanged } from '../lib/cart'
import { goodsLabel } from '../lib/catalog'
import { formatMoney } from '../lib/format'
import type { Cart, CartLine, Favorite, Product } from '../types'
import { Quantity } from './ProductPage'

function productCode(id: number) {
  return String(412557900 + id).replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')
}

export function cartTotals(cart: Cart | null) {
  const items = cart?.items ?? []
  const discount = items.reduce((sum, item) => sum + (item.oldPrice && item.oldPrice > item.unitPrice ? (item.oldPrice - item.unitPrice) * item.quantity : 0), 0)
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const total = cart?.total ?? 0
  return { items, count, discount, goods: total + discount, total, freeDelivery: total >= 1500 }
}

function Line({ item, loved, onQuantity, onLove }: { item: CartLine, loved: boolean, onQuantity: (next: number) => void, onLove: () => void }) {
  return (
    <li className="flex flex-wrap items-center gap-5 sm:flex-nowrap">
      <Link to={`/products/${item.productId}`} className="shrink-0">
        <ProductVisual name={item.name} imageUrl={item.imageUrl} icon={56} className="h-[120px] w-[120px] rounded-xl" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Link to={`/products/${item.productId}`} className="line-clamp-2 t-body-l-medium text-text hover:text-primary">{item.name}</Link>
        <p className="t-caption text-text-muted">Код: {productCode(item.productId)}</p>
        <p className={`t-caption-semibold ${item.stock > 0 ? 'text-success' : 'text-text-muted'}`}>{item.stock > 0 ? 'Є в наявності' : 'Немає в наявності'}</p>
        <div className="flex gap-5 py-1.5">
          <button type="button" className={`flex items-center gap-1.5 t-body-m hover:text-primary ${loved ? 'text-primary' : 'text-text-muted'}`} onClick={onLove}>
            <Icon name="heart" size={16} fill={loved ? 'currentColor' : 'none'} />{loved ? 'В обраному' : 'В обране'}
          </button>
          <button type="button" className="flex items-center gap-1.5 t-body-m text-text-muted hover:text-primary" onClick={() => onQuantity(0)}>
            <Icon name="trash" size={16} />Видалити
          </button>
        </div>
      </div>
      <Quantity value={item.quantity} max={Math.min(20, item.stock)} onChange={onQuantity} />
      <div className="flex w-[140px] shrink-0 flex-col items-end">
        {item.oldPrice && item.oldPrice > item.unitPrice ? <p className="t-body-m text-text-muted line-through">{formatMoney(item.oldPrice * item.quantity)}</p> : null}
        <p className="t-price-m text-primary">{formatMoney(item.lineTotal)}</p>
      </div>
    </li>
  )
}

export function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null)
  const [also, setAlso] = useState<Product[]>([])
  const [loved, setLoved] = useState<number[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [code, setCode] = useState('')
  const [codeNote, setCodeNote] = useState('')

  useEffect(() => {
    api<Cart>('/api/cart')
      .then(setCart)
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Не вдалося відкрити кошик.'))
      .finally(() => setLoading(false))
    api<Product[]>('/api/products').then(setAlso).catch(() => setAlso([]))
    api<Favorite[]>('/api/favorites').then((items) => setLoved(items.map((item) => item.productId))).catch(() => setLoved([]))
  }, [])

  async function update(productId: number, quantity: number) {
    setError('')
    try {
      setCart(await api<Cart>('/api/cart', { method: 'PUT', body: JSON.stringify({ productId, quantity }) }))
      cartChanged()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося оновити кошик.')
    }
  }

  async function love(productId: number) {
    const on = loved.includes(productId)
    try {
      if (on)
        await api(`/api/favorites/${productId}`, { method: 'DELETE' })
      else
        await api('/api/favorites', { method: 'POST', body: JSON.stringify({ productId }) })
      setLoved((ids) => on ? ids.filter((id) => id !== productId) : [...ids, productId])
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося оновити обране.')
    }
  }

  if (loading)
    return <div className="mx-auto max-w-[1440px] px-4 pt-5 lg:px-10"><span className="block h-[495px] rounded-2xl bg-skeleton" /></div>

  const totals = cartTotals(cart)
  const inCart = totals.items.map((item) => item.productId)
  const suggestions = also.filter((product) => !inCart.includes(product.id))

  if (totals.items.length === 0) {
    const popular = [...suggestions].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 5)
    return (
      <section className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 pb-14 pt-5 lg:px-10">
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-surface p-6 text-center sm:p-14">
          <div className="ornament-light w-full rounded-xl" aria-hidden />
          <span className="grid h-32 w-32 place-items-center rounded-full bg-primary-soft text-primary"><Icon name="cart" size={60} /></span>
          <h1 className="t-h1 text-text">Ваш кошик порожній</h1>
          <p className="t-body-l text-text-muted">Додайте товари з каталогу — ми швидко доставимо їх по всій Україні.</p>
          <div className="flex flex-wrap justify-center gap-3 py-2">
            <ButtonLink to="/catalog">Перейти до каталогу</ButtonLink>
            <ButtonLink to="/catalog?deals=1" variant="soft">Переглянути акції</ButtonLink>
          </div>
          <ErrorText>{error}</ErrorText>
        </div>
        {popular.length > 0 ? (
          <>
            <h2 className="t-h2 text-text">Популярні товари</h2>
            <ProductRow products={popular} columns={5} />
          </>
        ) : null}
      </section>
    )
  }

  return (
    <section className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pb-14 pt-5 lg:px-10">
      <Breadcrumbs items={[{ label: 'Кошик' }]} />
      <div className="flex items-baseline gap-3">
        <h1 className="t-h1 text-text">Кошик</h1>
        <p className="t-body-m text-text-muted">{goodsLabel(totals.count)}</p>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <ul className="flex flex-col gap-5 rounded-2xl bg-surface p-6">
            {totals.items.map((item, index) => (
              <div key={item.productId} className="contents">
                {index > 0 ? <li className="h-px bg-border" aria-hidden /> : null}
                <Line item={item} loved={loved.includes(item.productId)} onQuantity={(next) => void update(item.productId, next)} onLove={() => void love(item.productId)} />
              </div>
            ))}
          </ul>
          <form
            className="flex flex-col gap-3 rounded-2xl bg-surface p-5"
            onSubmit={(event) => {
              event.preventDefault()
              setCodeNote(code.trim() ? 'Такого промокоду немає або він не діє на ці товари.' : 'Введіть промокод.')
            }}
          >
            <p className="t-body-l-medium text-text">Маєте промокод?</p>
            <div className="flex items-end gap-3">
              <label className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="t-caption-semibold text-text-muted">Промокод</span>
                <input className="h-12 w-full rounded-lg border border-border bg-surface px-4 t-body-l text-text outline-none placeholder:text-text-muted focus:border-primary" placeholder="Введіть промокод" value={code} onChange={(event) => setCode(event.target.value)} />
              </label>
              <Button type="submit" variant="soft">Застосувати</Button>
            </div>
            {codeNote ? <p className="t-caption text-text-muted">{codeNote}</p> : null}
          </form>
        </div>
        <aside className="flex flex-col gap-3.5 rounded-2xl bg-surface p-7 lg:w-[420px] lg:shrink-0">
          <h2 className="t-h2 text-text">Разом</h2>
          <p className="flex justify-between t-body-m text-text-muted">{goodsLabel(totals.count)} на суму <span className="t-body-m-semibold text-text">{formatMoney(totals.goods)}</span></p>
          {totals.discount > 0 ? <p className="flex justify-between t-body-m text-text-muted">Знижка <span className="t-body-m-semibold text-success">−{formatMoney(totals.discount)}</span></p> : null}
          <p className="flex justify-between t-body-m text-text-muted">Доставка <span className={`t-body-m-semibold ${totals.freeDelivery ? 'text-success' : 'text-text'}`}>{totals.freeDelivery ? 'Безкоштовно' : 'За тарифом перевізника'}</span></p>
          <div className="h-px bg-border" aria-hidden />
          <p className="flex items-center justify-between t-body-l-medium text-text-muted">До сплати <span className="t-price-l text-text">{formatMoney(totals.total)}</span></p>
          <ButtonLink to="/checkout" className="w-full">Оформити замовлення</ButtonLink>
          <div className="flex items-center gap-3 rounded-xl bg-primary-soft px-4 py-3.5">
            <Icon name="card" size={22} className="shrink-0 text-primary" />
            <span className="flex flex-col gap-0.5">
              <span className="t-body-m-semibold text-text">Оплата частинами</span>
              <span className="t-caption text-text-muted">від {formatMoney(Math.round(totals.total / 24))}/міс. на 24 місяці</span>
            </span>
          </div>
          <p className="t-caption text-text-muted">Натискаючи «Оформити замовлення», ви погоджуєтесь з умовами використання Hopely.</p>
        </aside>
      </div>
      {suggestions.length > 0 ? (
        <>
          <h2 className="mt-0 t-h2 text-text">Вам також може сподобатися</h2>
          <ProductRow products={suggestions.slice(0, 5)} columns={5} />
        </>
      ) : null}
    </section>
  )
}
