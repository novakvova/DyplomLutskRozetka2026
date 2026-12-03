import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import { AuthPanel } from '../components/AuthPanel'
import { Button, ErrorText, Field } from '../components/Field'
import type { MessageResponse } from '../types'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [resetUrl, setResetUrl] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    setResetUrl(null)
    try {
      const result = await api<MessageResponse>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      setMessage(result.message)
      setResetUrl(result.resetUrl ?? null)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося підготувати відновлення.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthPanel title="Відновлення пароля" closeTo="/login">
      <form className="flex flex-col gap-5" onSubmit={(event) => void onSubmit(event)}>
        <Field label="Електронна пошта" name="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <ErrorText>{error}</ErrorText>
        {message ? <p className="t-body-m text-text-muted">{message}</p> : null}
        {resetUrl ? (
          <p className="rounded-xl bg-primary-soft px-4 py-3 t-body-m text-text">
            Локальний режим. <Link className="t-body-m-semibold text-primary" to={resetUrl.replace(/^https?:\/\/[^/]+/, '')}>Відкрити посилання для нового пароля</Link>
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={busy}>Надіслати посилання</Button>
        <Link to="/login" className="mx-auto t-body-m-semibold text-primary">Повернутися до входу</Link>
      </form>
    </AuthPanel>
  )
}
