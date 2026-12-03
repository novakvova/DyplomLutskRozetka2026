import { useEffect, useState } from 'react'
import { api, ApiError } from '../api'
import { ButtonLink, ErrorText } from '../components/Field'
import { Breadcrumbs } from '../components/Kit'
import { ProductRow } from '../components/ProductCard'
import { recentIds } from '../lib/browse'
import type { Product } from '../types'

export function RecentPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const ids = recentIds()
    if (ids.length === 0) {
      setLoading(false)
      return
    }
    api<Product[]>(`/api/products?ids=${ids.join(',')}`)
      .then((items) => {
        const order = new Map(ids.map((id, index) => [id, index]))
        setProducts(items.filter((item) => order.has(item.id)).sort((left, right) => (order.get(left.id) ?? 0) - (order.get(right.id) ?? 0)))
      })
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Не вдалося відкрити переглянуті товари.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <section className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pb-14 pt-5 lg:px-10">
      <Breadcrumbs items={[{ label: 'Переглянуті' }]} />
      <div className="flex flex-col gap-1">
        <h1 className="t-h1 text-text">Переглянуті</h1>
        <p className="t-body-m text-text-muted">Останні товари, які ви відкривали в цьому браузері.</p>
      </div>
      <ErrorText>{error}</ErrorText>
      {!loading && products.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-2xl bg-surface p-6">
          <p className="t-body-l text-text-muted">Ви ще не відкривали товари.</p>
          <ButtonLink to="/catalog">Перейти до каталогу</ButtonLink>
        </div>
      ) : null}
      <ProductRow products={products} columns={5} />
    </section>
  )
}
