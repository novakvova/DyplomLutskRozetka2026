import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api, ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { AccountMenu } from '../components/AccountMenu'
import { Button, ButtonLink, ErrorText, Field } from '../components/Field'
import { Icon } from '../components/Icon'
import { Breadcrumbs } from '../components/Kit'
import type { Order, User } from '../types'
import { deliveryLabel } from '../lib/format'

export function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const [profile, setProfile] = useState({ email: '', firstName: '', lastName: '', phone: '' })
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [addresses, setAddresses] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!user)
      return
    setProfile({ email: user.email, firstName: user.firstName, lastName: user.lastName, phone: user.phone ?? '' })
  }, [user])

  useEffect(() => {
    api<Order[]>('/api/orders')
      .then((orders) => setAddresses([...new Set(orders.map((order) => `${order.city}, ${deliveryLabel[order.deliveryMethod] ?? order.deliveryMethod}: ${order.deliveryAddress}`))].slice(0, 4)))
      .catch(() => setAddresses([]))
  }, [])

  async function saveProfile(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api<User>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ email: profile.email, firstName: profile.firstName, lastName: profile.lastName, phone: profile.phone || null }),
      })
      await refreshUser()
      setMessage('Профіль збережено.')
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося зберегти профіль.')
    } finally {
      setBusy(false)
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api('/api/profile/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword: user?.hasPassword ? currentPassword : null, newPassword }),
      })
      await refreshUser()
      setCurrentPassword('')
      setNewPassword('')
      setMessage('Пароль оновлено.')
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося змінити пароль.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pb-14 pt-5 lg:px-10">
      <Breadcrumbs items={[{ label: 'Особистий кабінет', to: '/profile' }, { label: 'Особисті дані' }]} />
      <div className="flex flex-col gap-6 lg:flex-row">
        <AccountMenu active="profile" />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <h1 className="t-h1 text-text">Особисті дані</h1>
          {message ? <p className="rounded-xl bg-success-soft px-4 py-3 t-body-m-semibold text-success" role="status">{message}</p> : null}
          <ErrorText>{error}</ErrorText>
          <form className="flex flex-col gap-5 rounded-2xl bg-surface p-7" onSubmit={(event) => void saveProfile(event)}>
            <h2 className="t-h2 text-text">Контактні дані</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Імʼя" name="firstName" autoComplete="given-name" required value={profile.firstName} onChange={(event) => setProfile({ ...profile, firstName: event.target.value })} />
              <Field label="Прізвище" name="lastName" autoComplete="family-name" required value={profile.lastName} onChange={(event) => setProfile({ ...profile, lastName: event.target.value })} />
              <Field label="Номер телефону" name="phone" type="tel" autoComplete="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} />
              <Field label="Електронна пошта" name="email" type="email" autoComplete="email" required value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} />
            </div>
            <Button type="submit" className="w-fit" disabled={busy}>Зберегти</Button>
          </form>
          <form className="flex flex-col gap-5 rounded-2xl bg-surface p-7" onSubmit={(event) => void savePassword(event)}>
            <h2 className="t-h2 text-text">{user?.hasPassword ? 'Зміна пароля' : 'Задати пароль'}</h2>
            {!user?.hasPassword ? <p className="t-body-m text-text-muted">Цей акаунт створено через Google. Задайте пароль, щоб входити також поштою.</p> : null}
            <div className="grid gap-4 sm:grid-cols-2">
              {user?.hasPassword ? <Field label="Поточний пароль" name="currentPassword" type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /> : null}
              <Field label="Новий пароль" name="newPassword" type="password" autoComplete="new-password" required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
            </div>
            <Button type="submit" variant="secondary" className="w-fit" disabled={busy}>Оновити пароль</Button>
          </form>
          <section id="addresses" className="flex flex-col gap-4 rounded-2xl bg-surface p-7">
            <h2 className="t-h2 text-text">Адреси доставки</h2>
            {addresses.length === 0 ? <p className="t-body-m text-text-muted">Адреси зʼявляться тут після першого замовлення.</p> : null}
            {addresses.map((address) => (
              <p key={address} className="flex items-center gap-3 rounded-xl border border-border px-4 py-3.5 t-body-m text-text"><Icon name="map-pin" size={20} className="shrink-0 text-primary" />{address}</p>
            ))}
          </section>
          <section id="payments" className="flex flex-col items-start gap-4 rounded-2xl bg-surface p-7">
            <h2 className="t-h2 text-text">Способи оплати</h2>
            <p className="t-body-m text-text-muted">Ми не зберігаємо дані карток: оплата проходить на захищеній сторінці платіжного сервісу під час оформлення замовлення.</p>
            <div className="flex gap-2">
              {(['visa', 'mastercard', 'apple-pay', 'google-pay'] as const).map((method) => <img key={method} src={`/hopely/method-${method}.svg`} alt={method} width={64} height={40} className="rounded-md border border-border" />)}
            </div>
            <ButtonLink to="/orders" variant="soft">Мої замовлення</ButtonLink>
          </section>
        </div>
      </div>
    </section>
  )
}
