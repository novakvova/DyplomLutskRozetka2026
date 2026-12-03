import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import { ButtonLink, ErrorText } from '../components/Field'
import { Icon } from '../components/Icon'
import { Breadcrumbs } from '../components/Kit'
import { ProductVisual } from '../components/ProductCard'
import { compareIds, toggleCompare } from '../lib/browse'
import { formatMoney } from '../lib/format'
import type { Product } from '../types'

export function ComparePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  function load() {
    const ids = compareIds()
    if (ids.length === 0) {
      setProducts([])
      setLoading(false)
      return
    }
    setLoading(true)
    api<Product[]>(`/api/products?ids=${ids.join(',')}`)
      .then((items) => setProducts(items.filter((item) => ids.includes(item.id))))
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Не вдалося відкрити порівняння.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const names = [...new Set(products.flatMap((product) => product.characteristics.map((item) => item.name)))]
  const rows: [string, (product: Product) => string][] = [
    ['Ціна', (product) => formatMoney(product.price)],
    ['Категорія', (product) => product.categoryName],
    ['Наявність', (product) => (product.stock > 0 ? 'Є в наявності' : 'Немає')],
    ...names.map((name) => [name, (product: Product) => product.characteristics.find((item) => item.name === name)?.value ?? '—'] as [string, (product: Product) => string]),
  ]

  return (
    <section className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pb-14 pt-5 lg:px-10">
      <Breadcrumbs items={[{ label: 'Порівняння' }]} />
      <div className="flex flex-col gap-1">
        <h1 className="t-h1 text-text">Порівняння</h1>
        <p className="t-body-m text-text-muted">Можна зіставити до чотирьох товарів. Список зберігається в цьому браузері.</p>
      </div>
      <ErrorText>{error}</ErrorText>
      {!loading && products.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-2xl bg-surface p-6">
          <p className="t-body-l text-text-muted">Ще нічого не додано до порівняння.</p>
          <ButtonLink to="/catalog">Перейти до каталогу</ButtonLink>
        </div>
      ) : null}
      {products.length > 0 ? (
        <div className="overflow-x-auto rounded-2xl bg-surface p-6">
          <table className="w-full border-separate border-spacing-y-1 text-left">
            <thead>
              <tr>
                <th className="w-[220px]" />
                {products.map((product) => (
                  <th key={product.id} className="px-3 pb-4 align-top">
                    <div className="flex flex-col gap-2">
                      <ProductVisual name={product.name} imageUrl={product.imageUrl} categoryName={product.categoryName} icon={44} className="h-28 w-full rounded-xl" />
                      <Link className="line-clamp-2 t-body-m-semibold text-text hover:text-primary" to={`/products/${product.id}`}>{product.name}</Link>
                      <button type="button" className="flex w-fit items-center gap-1.5 t-body-m text-text-muted hover:text-primary" onClick={() => { toggleCompare(product.id); load() }}>
                        <Icon name="trash" size={16} />Прибрати
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, value], index) => (
                <tr key={label} className={index % 2 === 0 ? 'bg-bg-muted' : ''}>
                  <th className="rounded-l-md px-3 py-2.5 t-body-m font-normal text-text-muted">{label}</th>
                  {products.map((product, column) => (
                    <td key={product.id} className={`px-3 py-2.5 t-body-m-medium text-text ${column === products.length - 1 ? 'rounded-r-md' : ''}`}>{value(product)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  )
}
