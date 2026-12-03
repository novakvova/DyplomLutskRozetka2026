import { useEffect, useState } from 'react'
import { api, ApiError } from '../api'
import { AccountMenu } from '../components/AccountMenu'
import { ButtonLink, ErrorText } from '../components/Field'
import { Breadcrumbs } from '../components/Kit'
import { ProductCard } from '../components/ProductCard'
import { goodsLabel } from '../lib/catalog'
import type { Favorite, Product } from '../types'

export function FavoritesPage() {
  const [items, setItems] = useState<Favorite[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api<Favorite[]>('/api/favorites'), api<Product[]>('/api/products')])
      .then(([favorites, all]) => {
        setItems(favorites)
        setProducts(all)
      })
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Не вдалося відкрити обране.'))
      .finally(() => setLoading(false))
  }, [])

  const shown = items.map((item) => products.find((product) => product.id === item.productId) ?? {
    id: item.productId,
    name: item.name,
    shortDescription: item.shortDescription,
    price: item.price,
    oldPrice: null,
    stock: item.stock,
    averageRating: null,
    reviewCount: 0,
    categoryId: 0,
    categoryName: '',
    imageUrl: item.imageUrl,
    characteristics: [],
  })

  return (
    <section className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pb-14 pt-5 lg:px-10">
      <Breadcrumbs items={[{ label: 'Особистий кабінет', to: '/profile' }, { label: 'Обране' }]} />
      <div className="flex flex-col gap-6 lg:flex-row">
        <AccountMenu active="favorites" />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex items-baseline gap-3">
            <h1 className="t-h1 text-text">Обране</h1>
            {items.length > 0 ? <p className="t-body-m text-text-muted">{goodsLabel(items.length)}</p> : null}
          </div>
          <ErrorText>{error}</ErrorText>
          {loading ? <span className="h-[389px] rounded-2xl bg-skeleton" /> : null}
          {!loading && items.length === 0 ? (
            <div className="flex flex-col items-start gap-4 rounded-2xl bg-surface p-6">
              <p className="t-body-l text-text-muted">В обраному ще нічого немає. Натисніть ♡ на картці товару, щоб зберегти його тут.</p>
              <ButtonLink to="/catalog">Перейти до каталогу</ButtonLink>
            </div>
          ) : null}
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {shown.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} loved onLoved={(next) => { if (!next) setItems((list) => list.filter((item) => item.productId !== product.id)) }} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
