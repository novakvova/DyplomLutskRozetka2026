import { NavLink, Outlet } from 'react-router-dom'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `h-9 rounded-[20px] px-4 py-2 t-body-m-semibold ${isActive ? 'bg-primary text-on-primary' : 'bg-surface text-text hover:text-primary'}`

export function AdminLayout() {
  return (
    <section className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pb-14 pt-5 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="t-h1 text-text">Адмін-панель</h1>
        <nav className="flex flex-wrap gap-2">
          <NavLink to="/admin" end className={linkClass}>Товари</NavLink>
          <NavLink to="/admin/categories" className={linkClass}>Категорії</NavLink>
          <NavLink to="/admin/orders" className={linkClass}>Замовлення</NavLink>
          <NavLink to="/admin/users" className={linkClass}>Користувачі</NavLink>
        </nav>
      </div>
      <Outlet />
    </section>
  )
}
