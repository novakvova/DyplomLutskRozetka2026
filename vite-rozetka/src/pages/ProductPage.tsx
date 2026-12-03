import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Button, ButtonLink, ErrorText, TextArea } from '../components/Field'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { Breadcrumbs, Modal, Pill } from '../components/Kit'
import { ProductRow, ProductVisual, Stars } from '../components/ProductCard'
import { compareIds, rememberProduct, toggleCompare } from '../lib/browse'
import { cartChanged } from '../lib/cart'
import { discountOf, goodsLabel, hasPhoto, reviewsLabel } from '../lib/catalog'
import { formatMoney } from '../lib/format'
import type { Cart, Product, ProductDetails } from '../types'

type Tab = 'all' | 'specs' | 'reviews' | 'questions'

function productCode(id: number) {
  return String(412557900 + id).replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')
}

function dayLabel(offset: number) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' }).format(date)
}

function longDate(value: string) {
  return new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value)).replace(' р.', '')
}

const delivery: [IconName, string, string][] = [
  ['truck', 'Нова пошта — відділення', `Завтра, ${dayLabel(1)} · безкоштовно`],
  ['map-pin', 'Самовивіз з магазину Hopely', 'Сьогодні після 18:00 · безкоштовно'],
  ['package', 'Курʼєр за адресою', 'Завтра · від 99 ₴'],
  ['shield', 'Гарантія 24 місяці', 'Офіційна гарантія виробника'],
  ['return', '14 днів на повернення', 'Без пояснення причин'],
]

function AddedModal({ product, quantity, cart, onQuantity, onClose }: { product: ProductDetails, quantity: number, cart: Cart | null, onQuantity: (next: number) => void, onClose: () => void }) {
  const items = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? quantity
  const variant = product.characteristics.filter((item) => /процесор|памʼять|пам’ять|накопичувач/i.test(item.name)).map((item) => item.value).join(' · ')
  return (
    <Modal label="Товар додано до кошика" onClose={onClose} className="flex w-[640px] max-w-full flex-col gap-5 p-8">
      <div className="ornament-light shrink-0 rounded-xl" aria-hidden />
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-success-soft text-success"><Icon name="check" size={20} /></span>
        <h2 className="flex-1 t-h2 text-text">Товар додано до кошика</h2>
        <button type="button" className="text-text-muted hover:text-text" aria-label="Закрити" onClick={onClose}><Icon name="close" size={24} /></button>
      </div>
      <div className="h-px bg-border" aria-hidden />
      <div className="flex items-center gap-4">
        <ProductVisual name={product.name} imageUrl={product.imageUrl} categoryName={product.categoryName} icon={44} className="h-[88px] w-[88px] shrink-0 rounded-xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="line-clamp-2 t-body-l-medium text-text">{product.name}</p>
          {variant ? <p className="t-caption text-text-muted">{variant}</p> : null}
        </div>
        <Quantity value={quantity} max={Math.min(20, product.stock)} onChange={onQuantity} />
        <div className="flex shrink-0 flex-col items-end">
          {product.oldPrice ? <p className="t-caption text-text-muted line-through">{formatMoney(product.oldPrice * quantity)}</p> : null}
          <p className="t-price-m text-primary">{formatMoney(product.price * quantity)}</p>
        </div>
      </div>
      <div className="h-px bg-border" aria-hidden />
      <div className="flex items-center justify-between">
        <p className="t-body-l text-text-muted">У кошику {goodsLabel(items)} на суму</p>
        <p className="t-price-m text-text">{formatMoney(cart?.total ?? product.price * quantity)}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Button variant="secondary" onClick={onClose}>Продовжити покупки</Button>
        <ButtonLink to="/checkout" className="self-start">Оформити замовлення</ButtonLink>
      </div>
    </Modal>
  )
}

export function Quantity({ value, max, onChange }: { value: number, max: number, onChange: (next: number) => void }) {
  return (
    <div className="flex h-[42px] shrink-0 items-center rounded-lg border border-border">
      <button type="button" className="grid h-10 w-10 place-items-center text-text disabled:opacity-40" aria-label="Менше" disabled={value <= 1} onClick={() => onChange(value - 1)}><Icon name="minus" size={16} /></button>
      <span className="grid h-10 w-10 place-items-center t-body-m-semibold text-text" aria-live="polite">{value}</span>
      <button type="button" className="grid h-10 w-10 place-items-center text-text disabled:opacity-40" aria-label="Більше" disabled={value >= max} onClick={() => onChange(value + 1)}><Icon name="plus" size={16} /></button>
    </div>
  )
}

export function ProductPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [product, setProduct] = useState<ProductDetails | null>(null)
  const [similar, setSimilar] = useState<Product[]>([])
  const [cart, setCart] = useState<Cart | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const [writing, setWriting] = useState(false)
  const [added, setAdded] = useState(false)
  const [tab, setTab] = useState<Tab>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [photo, setPhoto] = useState(0)
  const [compared, setCompared] = useState<number[]>(() => compareIds())

  function load(initial: boolean) {
    if (initial)
      setLoading(true)
    setError('')
    api<ProductDetails>(`/api/products/${id}`)
      .then((details) => {
        setProduct(details)
        if (initial) {
          setQuantity(details.cartQuantity > 0 ? details.cartQuantity : 1)
          setPhoto(0)
          api<Product[]>(`/api/products?categoryId=${details.categoryId}`)
            .then((items) => setSimilar(items.filter((item) => item.id !== details.id).slice(0, 5)))
            .catch(() => setSimilar([]))
        }
        if (details.myReview) {
          setRating(details.myReview.rating)
          setText(details.myReview.text)
        }
        rememberProduct(details.id)
      })
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Товар не знайдено.'))
      .finally(() => {
        if (initial)
          setLoading(false)
      })
  }

  useEffect(() => {
    load(true)
    // Повторне завантаження після входу має підтягнути кошик і відгук цього користувача.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?.id])

  async function saveCart(next = quantity, openModal = true) {
    if (!user) {
      navigate('/login', { state: { from: `/products/${id}` } })
      return
    }
    setBusy(true)
    setError('')
    try {
      setCart(await api<Cart>('/api/cart', { method: 'PUT', body: JSON.stringify({ productId: Number(id), quantity: next }) }))
      setQuantity(next)
      cartChanged()
      if (openModal)
        setAdded(true)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося оновити кошик.')
    } finally {
      setBusy(false)
    }
  }

  async function toggleFavorite() {
    if (!user || !product) {
      navigate('/login', { state: { from: `/products/${id}` } })
      return
    }
    setBusy(true)
    setError('')
    try {
      if (product.isFavorite)
        await api(`/api/favorites/${product.id}`, { method: 'DELETE' })
      else
        await api('/api/favorites', { method: 'POST', body: JSON.stringify({ productId: product.id }) })
      load(false)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося оновити обране.')
    } finally {
      setBusy(false)
    }
  }

  async function saveReview() {
    if (!user || !product) {
      navigate('/login', { state: { from: `/products/${id}` } })
      return
    }
    setBusy(true)
    setError('')
    try {
      if (product.myReview)
        await api(`/api/reviews/${product.myReview.id}`, { method: 'PUT', body: JSON.stringify({ rating, text }) })
      else
        await api(`/api/products/${product.id}/reviews`, { method: 'POST', body: JSON.stringify({ rating, text }) })
      setWriting(false)
      load(false)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося зберегти відгук.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pb-14 pt-5 lg:px-10" aria-busy="true">
        <span className="h-3.5 w-[280px] rounded-[7px] bg-skeleton" />
        <div className="flex gap-8"><span className="h-[560px] w-[648px] rounded-2xl bg-skeleton" /><span className="h-[560px] flex-1 rounded-2xl bg-skeleton" /></div>
      </div>
    )
  }
  if (!product)
    return <div className="mx-auto max-w-[1440px] px-4 py-10 lg:px-10"><ErrorText>{error || 'Товар не знайдено.'}</ErrorText></div>

  const discount = discountOf(product)
  const monthly = Math.round(product.price / 24)
  const images = product.images.length > 0 ? product.images : [product.imageUrl ?? '']
  const thumbs = hasPhoto(images[0]) ? images : Array.from({ length: 5 }, () => images[0])
  const reviews = product.reviews
  const average = product.averageRating ?? (reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0)
  const bars = [5, 4, 3, 2, 1].map((star) => [star, reviews.length ? reviews.filter((review) => review.rating === star).length / reviews.length : 0] as const)
  const color = product.characteristics.find((item) => /колір/i.test(item.name))?.value
  const config = product.characteristics.filter((item) => /процесор|памʼять|пам’ять|накопичувач/i.test(item.name)).map((item) => item.value)
  const specs = product.characteristics.filter((item) => item.name !== 'Бренд')
  const crumbs = [
    ...(product.categoryName === 'Ноутбуки' ? [{ label: 'Ноутбуки та комп’ютери', to: '/catalog' }] : []),
    { label: product.categoryName, to: `/catalog?category=${product.categoryId}` },
    { label: product.name.replace(/^(Ноутбук|Смартфон|Навушники|Телевізор)\s+/, '').split(' ').slice(0, 3).join(' ') },
  ]
  const tabs: [Tab, string][] = [['all', 'Усе про товар'], ['specs', 'Характеристики'], ['reviews', `Відгуки (${product.reviewCount})`], ['questions', 'Питання (0)']]
  const reviewBlock = (
    <section className="flex flex-col gap-4 rounded-2xl bg-surface p-8 lg:w-[460px] lg:shrink-0">
      <h2 className="t-h2 text-text">Відгуки покупців</h2>
      <div className="flex items-center gap-4">
        <p className="t-display text-text">{average ? average.toFixed(1) : '—'}</p>
        <div className="flex flex-col gap-1">
          <Stars value={average || 5} size={18} />
          <p className="t-caption text-text-muted">на основі {reviewsLabel(product.reviewCount)}</p>
        </div>
      </div>
      {bars.map(([star, share]) => (
        <div key={star} className="flex items-center gap-2.5">
          <span className="w-2 t-caption-semibold text-text">{star}</span>
          <Icon name="star" size={12} className="text-warning" />
          <span className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-bg-muted"><span className="block h-full rounded-[3px] bg-warning" style={{ width: `${Math.max(share * 100, 1.7)}%` }} /></span>
        </div>
      ))}
      <div className="h-px bg-border" aria-hidden />
      {reviews.length === 0 ? <p className="t-body-m text-text-muted">Відгуків ще немає — станьте першим.</p> : null}
      {(tab === 'reviews' ? reviews : reviews.slice(0, 2)).map((review) => (
        <article key={review.id} className="flex flex-col gap-1.5">
          <p className="flex items-center justify-between gap-3"><span className="t-body-m-semibold text-text">{review.authorName}</span><span className="t-caption text-text-muted">{longDate(review.createdAt)}</span></p>
          <Stars value={review.rating} size={14} />
          <p className="t-body-m text-text">{review.text}</p>
        </article>
      ))}
      {writing ? (
        <form className="flex flex-col gap-3" onSubmit={(event) => { event.preventDefault(); void saveReview() }}>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Оцінка">
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} з 5`} onClick={() => setRating(value)} className={value <= rating ? 'text-warning' : 'text-border'}><Icon name="star" size={24} /></button>
            ))}
          </div>
          <TextArea label="Ваш відгук" name="review" rows={4} value={text} onChange={(event) => setText(event.target.value)} required minLength={10} />
          <Button type="submit" disabled={busy}>{product.myReview ? 'Оновити відгук' : 'Надіслати відгук'}</Button>
        </form>
      ) : product.myReview || product.canReview || !user ? (
        <Button variant="secondary" onClick={() => (user ? setWriting(true) : navigate('/login', { state: { from: `/products/${id}` } }))}>{product.myReview ? 'Редагувати відгук' : 'Написати відгук'}</Button>
      ) : (
        <p className="t-caption text-text-muted">Відгук можна залишити після покупки цього товару.</p>
      )}
    </section>
  )

  return (
    <article className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pb-14 pt-5 lg:px-10">
      <Breadcrumbs items={crumbs} />
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="flex gap-4 rounded-2xl bg-surface p-5 lg:w-[648px] lg:shrink-0">
          <div className="hidden w-[72px] shrink-0 flex-col gap-3 sm:flex">
            {thumbs.map((image, index) => (
              <button key={`${image}-${index}`} type="button" aria-label={`Фото ${index + 1}`} onClick={() => setPhoto(index)} className="relative overflow-hidden rounded-xl">
                <ProductVisual name={product.name} imageUrl={image} categoryName={product.categoryName} icon={32} className="pointer-events-none h-[72px] w-[72px]" />
                {index === photo ? <span className="absolute inset-0 rounded-xl border-2 border-primary" aria-hidden /> : null}
              </button>
            ))}
          </div>
          <div className="relative aspect-square min-w-0 flex-1">
            <ProductVisual name={product.name} imageUrl={thumbs[photo] ?? images[0]} categoryName={product.categoryName} icon={240} className="h-full w-full rounded-xl" />
            {discount ? <span className="absolute left-4 top-4 rounded-lg bg-primary px-3 py-1.5 t-body-m-semibold text-on-primary">−{discount}%</span> : null}
            <button type="button" aria-label={product.isFavorite ? 'Прибрати з обраного' : 'Додати в обране'} aria-pressed={product.isFavorite} disabled={busy} onClick={() => void toggleFavorite()} className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-surface text-primary">
              <Icon name="heart" size={22} fill={product.isFavorite ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <h1 className="t-h1 text-text">{product.name}</h1>
          <div className="flex flex-wrap items-center gap-2.5">
            <Stars value={average || 5} size={18} />
            {average ? <span className="t-body-m-semibold text-text">{average.toFixed(1)}</span> : null}
            <span className="whitespace-pre t-body-m text-text-muted">{`${reviewsLabel(product.reviewCount)}  ·  Код: ${productCode(product.id)}`}</span>
          </div>
          <span className="w-fit">{product.stock > 0 ? <Pill tone="success">Є в наявності</Pill> : <Pill tone="muted">Немає в наявності</Pill>}</span>
          {color ? (
            <div className="flex flex-col gap-2.5">
              <p className="t-body-m-semibold text-text">Колір: {color}</p>
              <span className="h-8 w-8 rounded-full bg-[#3b4a6b] outline-[3px] outline-offset-0 outline-primary [outline-style:solid]" aria-hidden />
            </div>
          ) : null}
          {config.length > 1 ? (
            <div className="flex flex-col gap-2.5">
              <p className="t-body-m-semibold text-text">Конфігурація</p>
              <span className="w-fit rounded-lg border-2 border-primary bg-primary-soft px-3.5 py-2.5 t-body-m-medium text-primary">{config.join(' · ')}</span>
            </div>
          ) : null}

          <div className="flex flex-col gap-3 rounded-2xl bg-surface p-6">
            {product.oldPrice && product.oldPrice > product.price ? (
              <div className="flex items-center gap-2">
                <span className="t-body-l text-text-muted line-through">{formatMoney(product.oldPrice)}</span>
                <Pill>−{formatMoney(product.oldPrice - product.price)}</Pill>
              </div>
            ) : null}
            <p className="t-price-l text-primary">{formatMoney(product.price)}</p>
            <p className="t-body-m text-text-muted">або від {formatMoney(monthly)}/міс. — оплата частинами на 24 місяці</p>
            <div className="flex items-center gap-3">
              <Button className="flex-1" disabled={busy || product.stock === 0} onClick={() => void saveCart(Math.max(quantity, 1))}>{product.stock === 0 ? 'Немає в наявності' : 'Купити'}</Button>
              <Button variant="secondary" className="flex-1" disabled={busy || product.stock === 0} onClick={() => void saveCart(Math.max(quantity, 1), false).then(() => user && navigate('/checkout'))}>Купити в кредит</Button>
              <button type="button" aria-label={product.isFavorite ? 'Прибрати з обраного' : 'Додати в обране'} aria-pressed={product.isFavorite} disabled={busy} onClick={() => void toggleFavorite()} className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-border text-primary hover:border-primary">
                <Icon name="heart" size={22} fill={product.isFavorite ? 'currentColor' : 'none'} />
              </button>
            </div>
            <button type="button" className="w-fit t-caption-semibold text-text-muted hover:text-primary" onClick={() => setCompared(toggleCompare(product.id))}>
              {compared.includes(product.id) ? '✓ У порівнянні — ' : '+ Додати до порівняння'}
              {compared.includes(product.id) ? <Link to="/compare" className="text-primary">відкрити</Link> : null}
            </button>
            <ErrorText>{error}</ErrorText>
          </div>

          <ul className="flex flex-col gap-3.5 rounded-2xl bg-surface p-5">
            {delivery.map(([icon, title, note]) => (
              <li key={title} className="flex items-center gap-3">
                <Icon name={icon} size={22} className="shrink-0 text-primary" />
                <span className="flex flex-col">
                  <span className="t-body-m-semibold text-text">{title}</span>
                  <span className="t-caption text-text-muted">{note}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex gap-8 overflow-x-auto" role="tablist">
        {tabs.map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)} className="flex shrink-0 flex-col gap-2.5 pt-2">
            <span className={`t-body-l-medium ${tab === value ? 'text-primary' : 'text-text-muted hover:text-text'}`}>{label}</span>
            <span className={`h-[3px] rounded-sm ${tab === value ? 'bg-primary' : 'bg-transparent'}`} />
          </button>
        ))}
      </div>

      {tab === 'questions' ? (
        <section className="rounded-2xl bg-surface p-8">
          <h2 className="t-h2 text-text">Питання про товар</h2>
          <p className="mt-4 t-body-m text-text-muted">Питань про цей товар ще не ставили. Подзвоніть нам: 0 800 123 456 — консультант відповість за кілька хвилин.</p>
        </section>
      ) : tab === 'reviews' ? reviewBlock : (
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <section className="flex min-w-0 flex-1 flex-col gap-4 rounded-2xl bg-surface p-8">
            {tab === 'all' ? (
              <>
                <h2 className="t-h2 text-text">Опис</h2>
                <p className="whitespace-pre-wrap t-body-l text-text">{product.fullDescription || product.shortDescription}</p>
                {product.manufacturerUrl ? <a className="w-fit t-body-m-semibold text-primary" href={product.manufacturerUrl} target="_blank" rel="noreferrer">Сайт виробника</a> : null}
                {specs.length > 0 ? <h3 className="t-h3 text-text">Основні характеристики</h3> : null}
              </>
            ) : <h2 className="t-h2 text-text">Характеристики</h2>}
            <dl className="flex flex-col gap-4">
              {(tab === 'specs' ? product.characteristics : specs).map((item, index) => (
                <div key={item.name} className={`flex rounded-md px-3 py-2.5 ${index % 2 === 0 ? 'bg-bg-muted' : ''}`}>
                  <dt className="flex-1 t-body-m text-text-muted">{item.name}</dt>
                  <dd className="flex-1 t-body-m-medium text-text">{item.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          {tab === 'all' ? reviewBlock : null}
        </div>
      )}

      {similar.length > 0 ? (
        <>
          <h2 className="t-h2 text-text">Схожі товари</h2>
          <ProductRow products={similar} columns={5} />
        </>
      ) : null}

      {added ? (
        <AddedModal
          product={product}
          quantity={quantity}
          cart={cart}
          onQuantity={(next) => void saveCart(next, false)}
          onClose={() => { setAdded(false); load(false) }}
        />
      ) : null}
    </article>
  )
}
