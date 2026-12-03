import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { formatPhone } from '../lib/format'
import { Icon } from './Icon'
import type { IconName } from './Icon'

type Section = 'orders' | 'favorites' | 'profile' | 'addresses' | 'payments'

const links: [Section, string, string, IconName][] = [
  ['orders', '/orders', 'Мої замовлення', 'package'],
  ['favorites', '/favorites', 'Обране', 'heart'],
  ['profile', '/profile', 'Особисті дані', 'user'],
  ['addresses', '/profile#addresses', 'Адреси доставки', 'map-pin'],
  ['payments', '/profile#payments', 'Способи оплати', 'card'],
]

// «Account menu» 300 px: профіль, пункти 44 px, активний — primary-soft.
export function AccountMenu({ active }: { active: Section }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const letter = (user?.firstName || user?.email || 'Я').slice(0, 1).toUpperCase()

  return (
    <aside className="flex w-full shrink-0 flex-col gap-1 self-start rounded-2xl bg-surface p-5 lg:w-[300px]">
      <div className="flex items-center gap-3 pb-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary t-h2 text-on-primary">{letter}</span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate t-body-l-medium text-text">{user?.firstName || user?.email}</span>
          <span className="truncate t-caption text-text-muted">{user?.phone ? formatPhone(user.phone) : user?.email}</span>
        </span>
      </div>
      {links.map(([id, to, label, icon]) => {
        const on = id === active
        return (
          <Link key={id} to={to} className={`flex h-11 items-center gap-3 rounded-lg p-3 ${on ? 'bg-primary-soft t-body-m-semibold text-primary' : 't-body-m-medium text-text hover:bg-cream'}`}>
            <Icon name={icon} size={20} />
            {label}
          </Link>
        )
      })}
      <button type="button" className="flex h-11 items-center gap-3 rounded-lg p-3 text-left t-body-m-medium text-text hover:bg-cream" onClick={() => void logout().then(() => navigate('/'))}>
        <Icon name="logout" size={20} className="text-text-muted" />
        Вийти
      </button>
    </aside>
  )
}
