import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { buttonClass, ErrorText } from '../components/Field'
import { SocialLinks, StoreBadges } from '../components/Footer'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { SectionTitle, Spinner } from '../components/Kit'
import { ProductRow } from '../components/ProductCard'
import { categoryHref, sections } from '../lib/catalog'
import type { Category, Favorite, Product } from '../types'

const tiles: [string, IconName][] = [
  ['Ноутбуки', 'laptop'],
  ['Смартфони', 'smartphone'],
  ['Телевізори', 'tv'],
  ['Для геймерів', 'gamepad'],
  ['Енергонезалежність', 'zap'],
  ['Товари для дому', 'sofa'],
]

const benefits: [string, string, IconName][] = [
  ['Доставка по Україні', 'Безкоштовно від 1 500 ₴', 'truck'],
  ['Офіційна гарантія', 'До 36 місяців на техніку', 'shield'],
  ['Легке повернення', '14 днів без пояснень', 'return'],
  ['Оплата частинами', 'До 24 платежів без переплат', 'card'],
]

function Sidebar({ categories }: { categories: Category[] }) {
  return (
    <aside className="hidden w-[300px] shrink-0 flex-col gap-0.5 self-start rounded-xl bg-surface p-2 lg:flex">
      {sections.map((label) => {
        const active = label === 'Ноутбуки та комп’ютери'
        return (
          <Link key={label} to={categoryHref(label, categories)} className={`flex h-9 items-center gap-2 rounded-lg px-3 py-2 t-body-m-medium hover:bg-primary-soft ${active ? 'bg-primary-soft text-primary' : 'text-text'}`}>
            <span className="flex-1 truncate">{label}</span>
            <Icon name="chevron-right" size={16} className="text-text-muted" />
          </Link>
        )
      })}
      <Link to="/catalog?deals=1" className="flex h-9 items-center gap-2 rounded-lg px-3 py-2 t-body-m-medium text-primary hover:bg-primary-soft">
        <span className="flex-1">Всі акції</span>
        <Icon name="chevron-right" size={16} className="text-text-muted" />
      </Link>
      <div className="flex flex-col gap-3.5 px-2 py-3">
        <div className="h-px bg-border" aria-hidden />
        <div className="flex flex-col gap-3.5 rounded-xl bg-primary-soft p-4">
          <p className="t-body-m text-text">Підпишіться та першими дізнавайтеся про розпродажі, знижки й бонуси від Hopely!</p>
          <a href="#subscribe" className={buttonClass('primary', 'w-full')} onClick={(event) => { event.preventDefault(); document.querySelector<HTMLInputElement>('footer input[type=email]')?.focus() }}>Підписатися</a>
        </div>
        <p className="t-body-m-semibold text-text">Встановлюйте застосунок</p>
        <StoreBadges width={131.2} gap={6} row />
        <p className="t-body-m-semibold text-text">Ми в соцмережах</p>
        <SocialLinks size={34} gap={4} tone="light" />
      </div>
    </aside>
  )
}

function Banner() {
  return (
    <section className="relative flex h-[360px] items-center justify-between overflow-hidden rounded-2xl bg-primary px-8 py-10 sm:px-[72px]">
      <img src="/hopely/banner-waves.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom" />
      <div className="relative flex w-[380px] flex-col gap-3">
        <h1 className="t-display text-on-primary">Чорна п’ятниця<br />вже в Hopely</h1>
        <p className="t-body-l text-on-primary">Знижки до −50% на техніку та товари для дому</p>
        <span className="h-2" aria-hidden />
        <Link to="/catalog?deals=1" className="inline-flex h-12 w-fit items-center rounded-lg bg-surface px-6 py-3 t-button text-primary hover:bg-primary-soft">Дивитися акції</Link>
      </div>
      <div className="relative hidden items-center xl:flex">
        <div className="z-10 flex h-40 w-40 flex-col items-center justify-center rounded-full bg-cream">
          <span className="t-body-m-medium text-text">до</span>
          <span className="t-h1 text-text">−50%</span>
        </div>
        <div className="-ml-4 flex h-40 w-40 flex-col items-center justify-center gap-1.5 rounded-full bg-dark text-on-primary">
          <Icon name="truck" size={28} />
          <span className="text-center t-body-m-semibold">Безкоштовна<br />доставка</span>
        </div>
      </div>
      <button type="button" aria-label="Попередній банер" className="absolute left-4 top-40 grid h-10 w-10 place-items-center rounded-full bg-surface text-text"><Icon name="chevron-left" size={20} /></button>
      <button type="button" aria-label="Наступний банер" className="absolute right-4 top-40 grid h-10 w-10 place-items-center rounded-full bg-surface text-text"><Icon name="chevron-right" size={20} /></button>
      <span className="absolute bottom-[22px] left-1/2 flex -translate-x-1/2 gap-1.5" aria-hidden>
        <span className="h-2 w-6 rounded bg-on-primary" />
        <span className="h-2 w-2 rounded bg-on-primary" />
        <span className="h-2 w-2 rounded bg-on-primary" />
        <span className="h-2 w-2 rounded bg-on-primary" />
      </span>
    </section>
  )
}

function MiniBanners() {
  return (
    <div className="grid gap-5 md:grid-cols-[480fr_536fr]">
      <section className="flex flex-col overflow-hidden rounded-2xl bg-sand">
        <div className="ornament-light shrink-0" aria-hidden />
        <div className="flex flex-col gap-2 px-6 py-5">
          <h3 className="t-h3 text-text">Подарункове пакування — безкоштовно</h3>
          <p className="t-body-m text-text-muted">Загорнемо з турботою, додамо листівку-подяку. До 31 грудня.</p>
          <Link to="/catalog" className={buttonClass('secondary', 'w-fit')}>Обрати подарунок</Link>
        </div>
      </section>
      <section className="flex flex-col justify-center gap-2 rounded-2xl bg-dark px-7 py-6">
        <p className="t-caption-semibold uppercase text-honey">Оплата частинами</p>
        <h3 className="t-h2 text-on-primary">До 24 платежів без переплат</h3>
        <p className="t-body-m text-text-on-dark">На техніку від 3 000 ₴. Рішення за 2 хвилини, без походу в банк.</p>
        <Link to="/catalog" className={buttonClass('primary', 'w-fit')}>Детальніше</Link>
      </section>
    </div>
  )
}

function HomeSkeleton() {
  const widths = [200, 170, 230, 150, 190, 140, 210, 200, 170, 230, 150, 190, 140, 210]
  return (
    <div aria-busy="true" aria-label="Завантаження вітрини">
      <div className="mx-auto flex max-w-[1440px] gap-6 px-4 py-6 lg:px-10">
        <div className="hidden w-[300px] shrink-0 flex-col gap-5 self-start rounded-xl bg-surface p-5 lg:flex">
          {widths.map((width, index) => <span key={index} className="h-3.5 rounded-[7px] bg-skeleton" style={{ width }} />)}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <span className="h-[360px] rounded-2xl bg-skeleton" />
          <span className="h-7 w-[260px] rounded-md bg-skeleton" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((card) => <CardSkeleton key={card} />)}
          </div>
        </div>
      </div>
      <p className="flex items-center justify-center gap-3 px-10 py-6 t-body-m-medium text-text-muted"><Spinner />Завантажуємо найкращі пропозиції…</p>
    </div>
  )
}

export function CardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-surface p-4">
      <span className="h-[180px] rounded-lg bg-skeleton" />
      <span className="h-3 w-[120px] rounded-md bg-skeleton" />
      <span className="h-3.5 rounded-[7px] bg-skeleton" />
      <span className="h-3.5 w-[140px] rounded-[7px] bg-skeleton" />
      <span className="flex items-center justify-between py-2">
        <span className="h-6 w-[100px] rounded-md bg-skeleton" />
        <span className="h-10 w-10 rounded-lg bg-skeleton" />
      </span>
    </div>
  )
}

export function HomePage() {
  const { user } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loved, setLoved] = useState<number[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [more, setMore] = useState(false)

  useEffect(() => {
    setLoading(true)
    Promise.all([api<Product[]>('/api/products'), api<Category[]>('/api/categories')])
      .then(([nextProducts, nextCategories]) => {
        setProducts(nextProducts)
        setCategories(nextCategories)
      })
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Не вдалося завантажити вітрину.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!user) {
      setLoved([])
      return
    }
    api<Favorite[]>('/api/favorites').then((items) => setLoved(items.map((item) => item.productId))).catch(() => setLoved([]))
  }, [user])

  if (loading)
    return <HomeSkeleton />

  const deals = products.filter((product) => product.oldPrice && product.oldPrice > product.price)
    .sort((a, b) => (b.oldPrice! - b.price) / b.oldPrice! - (a.oldPrice! - a.price) / a.oldPrice!)
  const promo = (deals.length >= 4 ? deals : products).slice(0, 4)
  const rest = products.filter((product) => !promo.includes(product))
  const recommended = rest.slice(0, more ? 10 : 5)
  const onLoved = (id: number, next: boolean) => setLoved((ids) => next ? [...ids, id] : ids.filter((item) => item !== id))

  return (
    <>
      <div className="mx-auto flex max-w-[1440px] gap-6 px-4 py-6 lg:px-10">
        <Sidebar categories={categories} />
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <Banner />
          <SectionTitle title="Акційні пропозиції" action="Усі акції" to="/catalog?deals=1" />
          <ErrorText>{error}</ErrorText>
          <ProductRow products={promo} columns={4} loved={loved} onLoved={onLoved} />
          <MiniBanners />
        </div>
      </div>

      <section className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-4 lg:px-10">
        <SectionTitle title="Популярні категорії" action="Весь каталог" to="/catalog" />
        <ul className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-6">
          {tiles.map(([label, icon]) => (
            <li key={label}>
              <Link to={categoryHref(label, categories)} className="flex flex-col items-center gap-3 rounded-xl bg-surface px-4 py-6 hover:shadow-[0_4px_16px_rgba(36,37,31,0.08)]">
                <span className="grid h-[72px] w-[72px] place-items-center rounded-full bg-primary-soft text-primary"><Icon name={icon} size={32} /></span>
                <span className="text-center t-body-m-semibold text-text">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-4 lg:px-10">
        <SectionTitle title="Рекомендовані для вас" action={more ? 'Весь каталог' : 'Показати ще'} to={more ? '/catalog' : undefined} onAction={() => setMore(true)} />
        <ProductRow products={recommended} columns={5} loved={loved} onLoved={onLoved} />
      </section>

      <ul className="mx-auto grid max-w-[1440px] gap-5 px-4 pb-12 pt-6 sm:grid-cols-2 lg:px-10 xl:grid-cols-4">
        {benefits.map(([title, text, icon]) => (
          <li key={title} className="flex items-center gap-4 rounded-xl bg-surface p-5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><Icon name={icon} size={24} /></span>
            <span className="flex flex-col gap-0.5">
              <span className="t-body-m-semibold text-text">{title}</span>
              <span className="t-caption text-text-muted">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
