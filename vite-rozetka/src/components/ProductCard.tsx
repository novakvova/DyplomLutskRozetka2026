import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { discountOf, hasPhoto, productIcon, reviewsLabel } from '../lib/catalog'
import { formatMoney } from '../lib/format'
import type { Product } from '../types'
import { Icon } from './Icon'
import { cartChanged } from '../lib/cart'

export function Stars({ value = 5, size = 14, gap = 2 }: { value?: number | null, size?: number, gap?: number }) {
  const score = value === null || value === undefined ? 5 : Math.round(value)
  return (
    <span className="inline-flex shrink-0" style={{ gap }} aria-label={`Оцінка ${value ?? 5} з 5`}>
      {[1, 2, 3, 4, 5].map((step) => (
        <Icon key={step} name="star" size={size} className={step <= score ? 'text-warning' : 'text-border'} />
      ))}
    </span>
  )
}

// Фото товару або іконка-замінник, як у «Product card» з hopely.fig.
export function ProductVisual({ name, imageUrl, categoryName, icon = 72, className = '' }: { name: string, imageUrl: string | null, categoryName?: string, icon?: number, className?: string }) {
  return (
    <span className={`flex items-center justify-center overflow-hidden bg-cream ${className}`}>
      {hasPhoto(imageUrl)
        ? <img src={imageUrl!} alt="" className="h-full w-full object-contain mix-blend-multiply" loading="lazy" />
        : <Icon name={productIcon(name, categoryName)} size={icon} className="text-primary-dark" />}
    </span>
  )
}

// Компонент «Product card» (244 × 389): відступи 16, проміжок 8, радіус 12, фон surface.
export function ProductCard({ product, loved = false, onLoved }: { product: Product, loved?: boolean, onLoved?: (loved: boolean) => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [pending, setPending] = useState(false)
  const [added, setAdded] = useState(false)
  const discount = discountOf(product)

  function askLogin() {
    navigate('/login', { state: { from: `${location.pathname}${location.search}` } })
  }

  async function addToCart() {
    if (!user) {
      askLogin()
      return
    }
    setPending(true)
    try {
      await api('/api/cart', { method: 'POST', body: JSON.stringify({ productId: product.id }) })
      setAdded(true)
      cartChanged()
    } finally {
      setPending(false)
    }
  }

  async function toggleFavorite() {
    if (!user) {
      askLogin()
      return
    }
    if (loved)
      await api(`/api/favorites/${product.id}`, { method: 'DELETE' })
    else
      await api('/api/favorites', { method: 'POST', body: JSON.stringify({ productId: product.id }) })
    onLoved?.(!loved)
  }

  return (
    <article className="flex h-full flex-col gap-2 rounded-xl bg-surface p-4">
      <div className="relative">
        <Link to={`/products/${product.id}`} aria-label={product.name}>
          <ProductVisual name={product.name} imageUrl={product.imageUrl} categoryName={product.categoryName} className="h-[180px] w-full rounded-lg" />
        </Link>
        {discount ? <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-1 t-caption-semibold text-on-primary">−{discount}%</span> : null}
        <button
          type="button"
          className="absolute right-2 top-2 text-primary"
          aria-label={loved ? 'Прибрати з обраного' : 'Додати в обране'}
          aria-pressed={loved}
          onClick={() => void toggleFavorite()}
        >
          <Icon name="heart" size={24} fill={loved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <p className="flex items-center gap-0.5">
        <Stars value={product.averageRating} />
        <span className="whitespace-pre t-caption text-text-muted">{`  ${reviewsLabel(product.reviewCount)}`}</span>
      </p>
      <Link to={`/products/${product.id}`} className="line-clamp-2 min-h-10 t-body-m text-text hover:text-primary">
        {product.name}
      </Link>
      <p className={`t-caption-semibold ${product.stock > 0 ? 'text-success' : 'text-text-muted'}`}>{product.stock > 0 ? 'Є в наявності' : 'Немає в наявності'}</p>
      <span className="min-h-px flex-1" aria-hidden />
      {product.oldPrice && product.oldPrice > product.price ? <p className="t-caption text-text-muted">{formatMoney(product.oldPrice)}</p> : null}
      <div className="flex items-center justify-between">
        <p className="t-price-m text-primary">{formatMoney(product.price)}</p>
        <button
          type="button"
          aria-label={added ? 'Товар у кошику' : 'Додати в кошик'}
          title={added ? 'Товар у кошику' : 'Додати в кошик'}
          disabled={product.stock === 0 || pending}
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg text-on-primary disabled:opacity-40 ${added ? 'bg-success' : 'bg-primary hover:bg-primary-dark'}`}
          onClick={() => (added ? navigate('/cart') : void addToCart())}
        >
          <Icon name={added ? 'check' : 'cart'} size={20} />
        </button>
      </div>
    </article>
  )
}

export function ProductRow({ products, columns, loved, onLoved }: { products: Product[], columns: 4 | 5, loved?: number[], onLoved?: (id: number, next: boolean) => void }) {
  return (
    <ul className={`grid gap-5 sm:grid-cols-2 ${columns === 5 ? 'lg:grid-cols-3 xl:grid-cols-5' : 'lg:grid-cols-4'}`}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} loved={loved?.includes(product.id)} onLoved={(next) => onLoved?.(product.id, next)} />
        </li>
      ))}
    </ul>
  )
}
