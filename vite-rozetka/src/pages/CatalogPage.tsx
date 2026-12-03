import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Button, Checkbox, ErrorText } from '../components/Field'
import { Icon } from '../components/Icon'
import { Breadcrumbs } from '../components/Kit'
import { ProductCard } from '../components/ProductCard'
import { goodsLabel, plural } from '../lib/catalog'
import type { Category, Favorite, Product } from '../types'
import { CardSkeleton } from './HomePage'

const pageSize = 12

type Facet = 'game' | 'ultra' | 'study' | 'mac' | 'oled' | 'cheap' | null

type Filters = {
  brands: string[]
  cpus: string[]
  rams: string[]
  screens: string[]
  inStock: boolean
  min: number | null
  max: number | null
}

const emptyFilters: Filters = { brands: [], cpus: [], rams: [], screens: [], inStock: false, min: null, max: null }

const facets: { id: Exclude<Facet, null>, label: string }[] = [
  { id: 'game', label: 'Ігрові' },
  { id: 'ultra', label: 'Ультрабуки' },
  { id: 'study', label: 'Для навчання' },
  { id: 'mac', label: 'Apple MacBook' },
  { id: 'oled', label: 'З OLED-екраном' },
  { id: 'cheap', label: 'До 25 000 ₴' },
]

const sorts = [
  ['price_asc', 'Від дешевих до дорогих'],
  ['price_desc', 'Від дорогих до дешевих'],
  ['new', 'Спочатку нові'],
  ['name', 'За назвою'],
] as const

function spec(product: Product, includes: string) {
  return product.characteristics?.find((item) => item.name.toLowerCase().includes(includes))?.value ?? ''
}

function brandOf(product: Product) {
  const named = spec(product, 'бренд')
  if (named)
    return named
  return ['ASUS', 'Lenovo', 'Acer', 'HP', 'Dell', 'Apple', 'Samsung', 'Sony', 'LG'].find((brand) => product.name.includes(brand)) ?? ''
}

function screenOf(value: string) {
  const size = Number.parseFloat(value.replace(',', '.'))
  if (!Number.isFinite(size))
    return ''
  if (size < 15)
    return '13" – 14"'
  if (size < 16)
    return '15" – 15.6"'
  if (size < 17)
    return '16"'
  return '17" і більше'
}

function counts(values: string[]) {
  const map = new Map<string, number>()
  for (const value of values) {
    if (value)
      map.set(value, (map.get(value) ?? 0) + 1)
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1])
}

function matchesFacet(product: Product, facet: Facet) {
  const haystack = `${product.name} ${product.shortDescription} ${spec(product, 'екран')}`.toLowerCase()
  switch (facet) {
    case 'game': return /tuf|legion|nitro|playstation|консол|ігров/.test(haystack)
    case 'ultra': return /zenbook|macbook air|slim|ультрабук/.test(haystack)
    case 'study': return /studybook|aspire|ideapad|inspiron|навчан/.test(haystack)
    case 'mac': return haystack.includes('macbook')
    case 'oled': return haystack.includes('oled')
    case 'cheap': return product.price <= 25000
    default: return true
  }
}

function Chip({ children, onRemove }: { children: string, onRemove: () => void }) {
  return (
    <button type="button" onClick={onRemove} className="flex h-[38px] items-center gap-1.5 rounded-[20px] border border-primary bg-primary-soft px-3.5 py-2 t-body-m-medium text-primary hover:bg-bg-muted" aria-label={`Прибрати фільтр ${children}`}>
      {children}
      <Icon name="close" size={14} />
    </button>
  )
}

function FilterGroup({ title, options, selected, onToggle }: { title: string, options: [string, number][], selected: string[], onToggle: (value: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const [open, setOpen] = useState(true)
  if (options.length === 0)
    return null
  const shown = expanded ? options : options.slice(0, 6)
  return (
    <>
      <div className="h-px shrink-0 bg-border" aria-hidden />
      <fieldset className="flex flex-col gap-3">
        <legend className="contents">
          <button type="button" className="flex w-full items-center justify-between t-body-m-semibold text-text" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            {title}
            <Icon name="chevron-down" size={16} className={`text-text-muted transition-transform ${open ? '' : '-rotate-90'}`} />
          </button>
        </legend>
        {open ? shown.map(([name, count]) => (
          <div key={name} className="flex items-center gap-2.5">
            <span className="min-w-0 flex-1">
              <Checkbox checked={selected.includes(name)} onChange={() => onToggle(name)} size={18}>
                <span className="t-body-m text-text">{name}</span>
              </Checkbox>
            </span>
            <span className="t-caption text-text-muted">{count}</span>
          </div>
        )) : null}
        {open && options.length > 6 ? (
          <button type="button" className="w-fit t-body-m-semibold text-primary" onClick={() => setExpanded((value) => !value)}>
            {expanded ? 'Згорнути' : `Показати ще ${options.length - 6}`}
          </button>
        ) : null}
      </fieldset>
    </>
  )
}

function PriceRange({ floor, ceil, min, max, onChange }: { floor: number, ceil: number, min: number, max: number, onChange: (min: number, max: number) => void }) {
  const span = Math.max(1, ceil - floor)
  const left = ((min - floor) / span) * 100
  const right = ((max - floor) / span) * 100
  const field = 'h-[42px] w-full min-w-0 rounded-lg border border-border bg-surface px-3 py-2.5 t-body-m text-text outline-none focus:border-primary'
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <input className={field} inputMode="numeric" aria-label="Ціна від" value={new Intl.NumberFormat('uk-UA').format(min)} onChange={(event) => onChange(Math.min(Number(event.target.value.replace(/\D/g, '')) || floor, max), max)} />
        <span className="t-body-m text-text-muted">—</span>
        <input className={field} inputMode="numeric" aria-label="Ціна до" value={new Intl.NumberFormat('uk-UA').format(max)} onChange={(event) => onChange(min, Math.max(Number(event.target.value.replace(/\D/g, '')) || ceil, min))} />
      </div>
      <div className="range-pair relative h-5">
        <span className="absolute inset-x-0 top-2 h-1 rounded-sm bg-border" />
        <span className="absolute top-2 h-1 bg-primary" style={{ left: `${left}%`, right: `${100 - right}%` }} />
        <input type="range" aria-label="Мінімальна ціна" min={floor} max={ceil} value={min} onChange={(event) => onChange(Math.min(Number(event.target.value), max), max)} />
        <input type="range" aria-label="Максимальна ціна" min={floor} max={ceil} value={max} onChange={(event) => onChange(min, Math.max(Number(event.target.value), min))} />
      </div>
    </div>
  )
}

export function CatalogSkeleton() {
  const pills = [80, 110, 120, 130, 140, 110]
  const rows = [140, 110, 160, 90]
  return (
    <section className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 pb-12 pt-5 lg:px-10" aria-busy="true" aria-label="Завантаження каталогу">
      <span className="h-3.5 w-[280px] rounded-[7px] bg-skeleton" />
      <span className="h-9 w-[220px] rounded-lg bg-skeleton" />
      <div className="flex flex-wrap gap-2">{pills.map((width, index) => <span key={index} className="h-9 rounded-[18px] bg-skeleton" style={{ width }} />)}</div>
      <div className="flex gap-6">
        <div className="hidden w-[280px] shrink-0 flex-col gap-4 self-start rounded-xl bg-surface p-5 lg:flex">
          {[0, 1, 2, 3].map((group) => (
            <div key={group} className="flex flex-col gap-4">
              <span className="h-4 w-[120px] rounded-lg bg-skeleton" />
              {rows.map((width, index) => (
                <span key={index} className="flex gap-2.5"><span className="h-[18px] w-[18px] rounded bg-skeleton" /><span className="h-3.5 rounded-[7px] bg-skeleton" style={{ width }} /></span>
              ))}
            </div>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="flex justify-between"><span className="h-9 w-[300px] rounded-[18px] bg-skeleton" /><span className="h-10 w-[260px] rounded-lg bg-skeleton" /></div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <CardSkeleton key={index} />)}</div>
        </div>
      </div>
    </section>
  )
}

export function CatalogPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const categoryId = params.get('category') ?? ''
  const deals = params.get('deals') === '1'
  const sort = params.get('sort') ?? 'price_asc'
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loved, setLoved] = useState<number[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [facet, setFacet] = useState<Facet>(null)
  const [applied, setApplied] = useState<Filters>(emptyFilters)
  const [draft, setDraft] = useState<Filters>(emptyFilters)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [view, setView] = useState<'grid' | 'list'>('grid')

  useEffect(() => {
    api<Category[]>('/api/categories').then(setCategories).catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    if (!user) {
      setLoved([])
      return
    }
    api<Favorite[]>('/api/favorites').then((items) => setLoved(items.map((item) => item.productId))).catch(() => setLoved([]))
  }, [user])

  useEffect(() => {
    const search = new URLSearchParams()
    if (query.trim())
      search.set('query', query.trim())
    if (categoryId)
      search.set('categoryId', categoryId)
    setLoading(true)
    setError('')
    setPage(1)
    setPages(1)
    setApplied(emptyFilters)
    setDraft(emptyFilters)
    setFacet(null)
    api<Product[]>(`/api/products${search.size ? `?${search}` : ''}`)
      .then(setProducts)
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Не вдалося завантажити товари.'))
      .finally(() => setLoading(false))
  }, [query, categoryId])

  const pool = useMemo(() => products.filter((product) => !deals || (product.oldPrice && product.oldPrice > product.price)), [products, deals])
  const brands = counts(pool.map(brandOf))
  const screens = counts(pool.map((product) => screenOf(spec(product, 'екран'))))
  const cpus = counts(pool.map((product) => spec(product, 'процесор')))
  const rams = counts(pool.map((product) => spec(product, 'пам')))
  const prices = pool.map((product) => product.price)
  const floor = prices.length ? Math.floor(Math.min(...prices)) : 0
  const ceil = prices.length ? Math.ceil(Math.max(...prices)) : 0

  const shown = useMemo(() => {
    const next = pool.filter((product) => {
      if (applied.brands.length && !applied.brands.includes(brandOf(product)))
        return false
      if (applied.cpus.length && !applied.cpus.includes(spec(product, 'процесор')))
        return false
      if (applied.rams.length && !applied.rams.includes(spec(product, 'пам')))
        return false
      if (applied.screens.length && !applied.screens.includes(screenOf(spec(product, 'екран'))))
        return false
      if (applied.inStock && product.stock <= 0)
        return false
      if (applied.min !== null && product.price < applied.min)
        return false
      if (applied.max !== null && product.price > applied.max)
        return false
      return matchesFacet(product, facet)
    })
    const sorted = [...next]
    if (sort === 'price_asc')
      sorted.sort((a, b) => a.price - b.price)
    else if (sort === 'price_desc')
      sorted.sort((a, b) => b.price - a.price)
    else if (sort === 'name')
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'uk'))
    else
      sorted.sort((a, b) => b.id - a.id)
    return sorted
  }, [pool, applied, sort, facet])

  const total = Math.max(1, Math.ceil(shown.length / pageSize))
  const slice = shown.slice((page - 1) * pageSize, (page - 1 + pages) * pageSize)
  const more = Math.min(pageSize, Math.max(0, shown.length - (page - 1 + pages) * pageSize))
  const category = categories.find((item) => String(item.id) === categoryId)
  const title = query ? `Пошук: ${query}` : deals ? 'Акційні пропозиції' : category?.name ?? 'Каталог'
  const chips = [...applied.brands, ...applied.screens, ...applied.cpus, ...applied.rams]

  function toggle(list: string[], value: string) {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
  }

  function removeChip(chip: string) {
    const next = {
      ...applied,
      brands: applied.brands.filter((item) => item !== chip),
      cpus: applied.cpus.filter((item) => item !== chip),
      rams: applied.rams.filter((item) => item !== chip),
      screens: applied.screens.filter((item) => item !== chip),
    }
    setApplied(next)
    setDraft(next)
    setPage(1)
    setPages(1)
  }

  function setSort(value: string) {
    const search = new URLSearchParams(params)
    search.set('sort', value)
    setParams(search)
  }

  function go(next: number) {
    setPage(next)
    setPages(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (loading)
    return <CatalogSkeleton />

  const crumbs = category?.name === 'Ноутбуки'
    ? [{ label: 'Ноутбуки та комп’ютери', to: '/catalog' }, { label: 'Ноутбуки' }]
    : [{ label: 'Каталог', to: '/catalog' }, ...(category || query || deals ? [{ label: title }] : [])]
  const numbers = Array.from({ length: total }, (_, index) => index + 1)
    .filter((number) => total <= 7 || number <= 4 || number === total || Math.abs(number - page) <= 1)

  return (
    <section className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 pb-12 pt-5 lg:px-10">
      <Breadcrumbs items={crumbs} />
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="t-h1 text-text">{title}</h1>
        <p className="t-body-m text-text-muted">{goodsLabel(shown.length)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {facets.map((item) => {
          const on = facet === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              className={`flex h-[38px] items-center rounded-[20px] border px-3.5 py-2 t-body-m-medium ${on ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-surface text-text hover:border-primary'}`}
              onClick={() => { setFacet(on ? null : item.id); setPage(1); setPages(1) }}
            >
              {item.label}
            </button>
          )
        })}
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <form
          className="flex w-full shrink-0 flex-col gap-5 rounded-xl bg-surface p-5 lg:w-[280px]"
          onSubmit={(event) => {
            event.preventDefault()
            setApplied(draft)
            setPage(1)
            setPages(1)
          }}
        >
          <h2 className="flex items-center gap-2 t-h3 text-text"><Icon name="filter" size={20} className="text-primary" />Фільтри</h2>
          <div className="flex flex-col gap-3">
            <p className="flex items-center justify-between t-body-m-semibold text-text">Ціна, ₴<Icon name="chevron-down" size={16} className="text-text-muted" /></p>
            <PriceRange floor={floor} ceil={ceil} min={draft.min ?? floor} max={draft.max ?? ceil} onChange={(min, max) => setDraft({ ...draft, min, max })} />
          </div>
          <FilterGroup title="Бренд" options={brands} selected={draft.brands} onToggle={(value) => setDraft({ ...draft, brands: toggle(draft.brands, value) })} />
          <FilterGroup title="Діагональ екрана" options={screens} selected={draft.screens} onToggle={(value) => setDraft({ ...draft, screens: toggle(draft.screens, value) })} />
          <FilterGroup title="Процесор" options={cpus} selected={draft.cpus} onToggle={(value) => setDraft({ ...draft, cpus: toggle(draft.cpus, value) })} />
          <FilterGroup title="Обсяг оперативної памʼяті" options={rams} selected={draft.rams} onToggle={(value) => setDraft({ ...draft, rams: toggle(draft.rams, value) })} />
          <div className="h-px bg-border" aria-hidden />
          <div className="flex items-center justify-between">
            <span className="t-body-m-semibold text-text">Тільки в наявності</span>
            <button type="button" role="switch" aria-checked={draft.inStock} aria-label="Тільки в наявності" className={`flex h-6 w-11 items-center rounded-xl p-[3px] transition-colors ${draft.inStock ? 'justify-end bg-primary' : 'justify-start bg-border'}`} onClick={() => setDraft({ ...draft, inStock: !draft.inStock })}>
              <span className="h-[18px] w-[18px] rounded-full bg-surface" />
            </button>
          </div>
          <div className="flex flex-col gap-5">
            <Button type="submit" className="w-full">Застосувати</Button>
            <Button variant="soft" className="w-full" onClick={() => { setDraft(emptyFilters); setApplied(emptyFilters); setPage(1); setPages(1) }}>Скинути фільтри</Button>
          </div>
        </form>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {chips.map((chip) => <Chip key={chip} onRemove={() => removeChip(chip)}>{chip}</Chip>)}
              {chips.length > 0 ? <button type="button" className="t-body-m-semibold text-primary" onClick={() => { setApplied(emptyFilters); setDraft(emptyFilters) }}>Скинути все</button> : null}
            </div>
            <div className="flex items-center gap-3">
              <label className="t-body-m text-text-muted" htmlFor="sort">Сортування:</label>
              <span className="relative">
                <select id="sort" className="h-[42px] appearance-none rounded-lg border border-border bg-surface py-2.5 pl-3.5 pr-10 t-body-m-medium text-text outline-none focus:border-primary" value={sort} onChange={(event) => setSort(event.target.value)}>
                  {sorts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <Icon name="chevron-down" size={16} className="pointer-events-none absolute right-3.5 top-[13px] text-text" />
              </span>
              <span className="flex gap-1 rounded-lg bg-surface p-1">
                <button type="button" aria-label="Плиткою" aria-pressed={view === 'grid'} className={`rounded-md p-1.5 ${view === 'grid' ? 'bg-primary-soft text-primary' : 'text-text-muted'}`} onClick={() => setView('grid')}><Icon name="grid" size={18} /></button>
                <button type="button" aria-label="Списком" aria-pressed={view === 'list'} className={`rounded-md p-1.5 ${view === 'list' ? 'bg-primary-soft text-primary' : 'text-text-muted'}`} onClick={() => setView('list')}><Icon name="filter" size={18} /></button>
              </span>
            </div>
          </div>

          {shown.length === 0 ? <p className="rounded-xl bg-surface p-6 t-body-m text-text-muted">Нічого не знайдено. Скиньте фільтри або змініть запит.</p> : null}
          <ul className={`grid gap-5 ${view === 'grid' ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-2 xl:grid-cols-3'}`}>
            {slice.map((product) => (
              <li key={product.id}>
                <ProductCard
                  product={product}
                  loved={loved.includes(product.id)}
                  onLoved={(next) => setLoved((ids) => next ? [...ids, product.id] : ids.filter((id) => id !== product.id))}
                />
              </li>
            ))}
          </ul>

          {more > 0 ? (
            <Button variant="secondary" className="w-full" onClick={() => setPages((value) => value + 1)}>
              Показати ще {more} {plural(more, 'товар', 'товари', 'товарів')}
            </Button>
          ) : null}
          {total > 1 ? (
            <nav className="flex items-center justify-center gap-2" aria-label="Сторінки">
              <button type="button" aria-label="Попередня сторінка" disabled={page === 1} className="grid h-10 w-10 place-items-center rounded-lg bg-surface text-text disabled:opacity-40" onClick={() => go(page - 1)}><Icon name="chevron-left" size={18} /></button>
              {numbers.map((number, index) => (
                <span key={number} className="contents">
                  {index > 0 && number - numbers[index - 1] > 1 ? <span className="grid h-10 w-10 place-items-center rounded-lg bg-surface t-body-m-semibold text-text">…</span> : null}
                  <button type="button" aria-current={number === page ? 'page' : undefined} className={`grid h-10 w-10 place-items-center rounded-lg t-body-m-semibold ${number === page ? 'bg-primary text-on-primary' : 'bg-surface text-text hover:text-primary'}`} onClick={() => go(number)}>{number}</button>
                </span>
              ))}
              <button type="button" aria-label="Наступна сторінка" disabled={page >= total} className="grid h-10 w-10 place-items-center rounded-lg bg-surface text-text disabled:opacity-40" onClick={() => go(page + 1)}><Icon name="chevron-right" size={18} /></button>
            </nav>
          ) : null}
        </div>
      </div>
    </section>
  )
}
