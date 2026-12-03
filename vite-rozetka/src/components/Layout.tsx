import { useCallback, useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { categoriesFor, categoryHref, sectionMenu, sections, goodsLabel } from '../lib/catalog'
import type { Cart, Category, Product } from '../types'
import { Footer } from './Footer'
import { Icon } from './Icon'
import type { IconName } from './Icon'
import { Logo } from './Logo'
import { Splash } from './Splash'

function HeaderAction({ to, label, icon, badge }: { to: string, label: string, icon: IconName, badge?: number }) {
  return (
    <NavLink to={to} className="group flex flex-col items-center gap-0.5">
      <span className="relative text-text group-hover:text-primary">
        <Icon name={icon} size={24} />
        {badge !== undefined ? (
          <span className="absolute -top-[7px] left-[13px] flex h-[18px] min-w-[18px] items-center justify-center rounded-[9px] bg-primary px-[5px] py-px t-caption-semibold text-on-primary">
            {badge}
          </span>
        ) : null}
      </span>
      <span className="t-caption text-text-muted group-hover:text-primary">{label}</span>
    </NavLink>
  )
}

function CatalogMenu({ categories, onClose }: { categories: Category[], onClose: () => void }) {
  const [active, setActive] = useState<string>('Ноутбуки та комп’ютери')
  const [products, setProducts] = useState<Product[]>([])
  const menu = sectionMenu(active)

  useEffect(() => {
    api<Product[]>('/api/products').then(setProducts).catch(() => setProducts([]))
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape')
        onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const ids = categoriesFor(active, categories).map((category) => category.id)
  const count = products.filter((product) => ids.includes(product.categoryId)).length

  return (
    <>
      <button type="button" aria-label="Закрити каталог" className="fixed inset-x-0 bottom-0 top-[83px] z-30 cursor-default bg-overlay/45" onClick={onClose} />
      <div className="absolute inset-x-0 top-[calc(100%+12px)] z-40 mx-auto max-w-[1440px] px-4 lg:px-10">
        <div className="flex h-[610px] overflow-hidden rounded-2xl bg-surface">
          <ul className="flex w-[320px] shrink-0 flex-col gap-0.5 overflow-y-auto bg-bg-muted p-3">
            {sections.map((label) => {
              const current = label === active
              return (
                <li key={label}>
                  <Link
                    to={categoryHref(label, categories)}
                    className={`flex h-10 items-center gap-2 rounded-lg px-3 py-2.5 ${current ? 'bg-surface t-body-m-semibold text-primary' : 't-body-m-medium text-text hover:bg-surface/60'}`}
                    onMouseEnter={() => setActive(label)}
                    onFocus={() => setActive(label)}
                    onClick={onClose}
                  >
                    <span className="flex-1 truncate">{label}</span>
                    <Icon name="chevron-right" size={16} className={current ? 'text-primary' : 'text-text-muted'} />
                  </Link>
                </li>
              )
            })}
          </ul>
          <div className="flex min-w-0 flex-1 flex-col gap-6 p-8">
            <p className="flex items-center gap-2">
              <Link to={categoryHref(active, categories)} className="t-h2 text-text hover:text-primary" onClick={onClose}>{active}</Link>
              {count > 0 ? <span className="t-body-m text-text-muted">· {goodsLabel(count)}</span> : null}
            </p>
            {menu.groups.length > 0 ? (
              <div className="flex flex-wrap gap-8">
                {menu.groups.map((group) => (
                  <div key={group.title} className="flex w-[280px] flex-col gap-2.5">
                    <Link to={`/catalog?q=${encodeURIComponent(group.title)}`} className="t-body-l-medium text-text hover:text-primary" onClick={onClose}>{group.title}</Link>
                    {group.links.map((link) => (
                      <Link key={link} to={`/catalog?q=${encodeURIComponent(link)}`} className="t-body-m text-text-muted hover:text-primary" onClick={onClose}>{link}</Link>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <Link to={categoryHref(active, categories)} className="t-body-m text-text-muted hover:text-primary" onClick={onClose}>Переглянути всі товари розділу</Link>
            )}
            <div className="flex items-center gap-4 rounded-xl bg-primary-soft px-5 py-4">
              <Icon name={menu.promo.icon} size={32} className="text-primary" />
              <div className="flex flex-col gap-0.5">
                <p className="t-body-m-semibold text-text">{menu.promo.title}</p>
                <p className="t-caption text-text-muted">{menu.promo.text}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

function SiteHeader({ cartCount }: { cartCount: number }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [categories, setCategories] = useState<Category[]>([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState(params.get('q') ?? '')
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  useEffect(() => {
    setQuery(params.get('q') ?? '')
    setMenuOpen(false)
  }, [params, location.pathname])

  useEffect(() => {
    api<Category[]>('/api/categories').then(setCategories).catch(() => setCategories([]))
  }, [])

  function onSearch(event: FormEvent) {
    event.preventDefault()
    const next = new URLSearchParams()
    if (query.trim())
      next.set('q', query.trim())
    navigate(`/catalog${next.size ? `?${next}` : ''}`)
  }

  return (
    <header className="relative z-40 bg-surface">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-5 px-4 py-4 lg:flex-nowrap lg:px-10">
        <Logo />
        <button
          type="button"
          className={`inline-flex h-12 items-center gap-2 rounded-lg px-5 py-3 t-button text-on-primary ${menuOpen ? 'bg-black' : 'bg-primary hover:bg-primary-dark'}`}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? 'close' : 'grid'} size={20} />
          Каталог
        </button>
        <form className="order-last flex w-full min-w-0 items-center gap-5 lg:order-none lg:w-auto lg:flex-1" onSubmit={onSearch} role="search">
          <label className="flex h-[50px] min-w-0 flex-1 items-center gap-3 rounded-lg border border-primary/30 bg-cream px-4 py-3 focus-within:border-primary">
            <Icon name="search" size={20} className="shrink-0 text-primary" />
            <input
              className="h-6 w-full min-w-0 bg-transparent t-body-l text-text outline-none placeholder:text-text-muted"
              placeholder="Я шукаю…"
              aria-label="Пошук товарів"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <button type="submit" className="inline-flex h-12 shrink-0 items-center justify-center rounded-lg bg-primary px-6 py-3 t-button text-on-primary hover:bg-primary-dark">
            Знайти
          </button>
        </form>
        <nav className="ml-auto flex items-center gap-6 px-3 lg:ml-0">
          <HeaderAction to={user ? '/orders' : '/login'} label={user ? user.firstName || 'Кабінет' : 'Увійти'} icon="user" />
          <HeaderAction to={user ? '/favorites' : '/login'} label="Обране" icon="heart" />
          <HeaderAction to={user ? '/cart' : '/login'} label="Кошик" icon="cart" badge={cartCount} />
        </nav>
      </div>
      {user?.role === 'Admin' ? (
        <div className="border-t border-border">
          <div className="mx-auto flex max-w-[1440px] px-4 py-2 t-body-m lg:px-10">
            <Link to="/admin" className="text-text-muted hover:text-primary">Адмінка</Link>
          </div>
        </div>
      ) : null}
      {menuOpen ? <CatalogMenu categories={categories} onClose={closeMenu} /> : null}
    </header>
  )
}

function CheckoutHeader() {
  return (
    <header className="bg-surface">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-4 lg:px-10">
        <Logo />
        <a href="tel:0800123456" className="flex items-center gap-2 t-body-m-semibold text-text hover:text-primary">
          <Icon name="phone" size={18} className="text-primary" />
          0 800 123 456 · безкоштовно
        </a>
      </div>
    </header>
  )
}

export function Page({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <div className={`mx-auto w-full max-w-[1440px] px-4 lg:px-10 ${className}`}>{children}</div>
}

export function Layout() {
  const { user, loading } = useAuth()
  const location = useLocation()
  const [cartCount, setCartCount] = useState(0)

  const loadCart = useCallback(() => {
    if (!user) {
      setCartCount(0)
      return
    }
    api<Cart>('/api/cart')
      .then((cart) => setCartCount(cart.items.reduce((sum, item) => sum + item.quantity, 0)))
      .catch(() => setCartCount(0))
  }, [user])

  useEffect(() => {
    loadCart()
  }, [loadCart, location.pathname])

  useEffect(() => {
    window.addEventListener('hopely:cart', loadCart)
    return () => window.removeEventListener('hopely:cart', loadCart)
  }, [loadCart])

  if (loading)
    return <Splash />

  const checkout = location.pathname === '/checkout'

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      {checkout ? <CheckoutHeader /> : <SiteHeader cartCount={cartCount} />}
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
