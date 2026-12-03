import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { AuthPanel } from '../components/AuthPanel'
import { Button, Checkbox, ErrorText, Field } from '../components/Field'
import { HomePage } from './HomePage'

// «06 · Реєстрація — дані користувача». Поле пароля додано, бо API реєструє за поштою й паролем.
export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { from?: string, phone?: string } | null
  const from = state?.from ?? '/'
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', phone: state?.phone ?? '' })
  const [consent, setConsent] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await register({
        email: form.email,
        password: form.password,
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone.replace(/\s/g, '') || undefined,
      })
      navigate(from, { replace: true })
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося зареєструватися.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="pointer-events-none" aria-hidden><HomePage /></div>
      <AuthPanel title="Реєстрація" closeTo={from}>
        <form className="flex flex-col gap-5" onSubmit={(event) => void onSubmit(event)}>
          <p className="t-body-m text-text-muted">Ви вперше в Hopely — заповніть кілька полів, щоб завершити реєстрацію.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Імʼя" name="firstName" autoComplete="given-name" required placeholder="Ваше імʼя" value={form.firstName} onChange={(event) => update('firstName', event.target.value)} />
            <Field label="Прізвище" name="lastName" autoComplete="family-name" required placeholder="Введіть прізвище" value={form.lastName} onChange={(event) => update('lastName', event.target.value)} />
          </div>
          <Field label="Електронна пошта" name="email" type="email" autoComplete="email" required placeholder="example@gmail.com" value={form.email} onChange={(event) => update('email', event.target.value)} />
          <Field label="Номер телефону" name="phone" type="tel" autoComplete="tel" placeholder="+380 67 123 45 67" value={form.phone} onChange={(event) => update('phone', event.target.value)} />
          <Field label="Пароль" name="password" type="password" autoComplete="new-password" required minLength={8} placeholder="Щонайменше 8 символів" value={form.password} onChange={(event) => update('password', event.target.value)} />
          <Checkbox checked={consent} onChange={setConsent}>
            <span className="t-body-m text-text">Хочу отримувати персональні знижки та новини</span>
          </Checkbox>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full" disabled={busy}>Зареєструватися</Button>
          <p className="text-center t-body-m text-text-muted">Вже маєте акаунт? <Link to="/login" state={{ from }} replace className="t-body-m-semibold text-primary">Увійти</Link></p>
        </form>
      </AuthPanel>
    </>
  )
}
