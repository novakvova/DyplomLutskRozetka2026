import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { AuthPanel, OrDivider } from '../components/AuthPanel'
import { Button, ErrorText, Field } from '../components/Field'
import { Icon } from '../components/Icon'
import { SocialSignIn } from '../components/SocialSignIn'
import type { AuthResponse } from '../types'
import { HomePage } from './HomePage'

type Step = 'phone' | 'code' | 'email'
type PhoneVerify = AuthResponse | { needsRegistration: true }

const resendSeconds = 110

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').replace(/^380/, '').slice(0, 9)
  const parts = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean)
  return `+380 ${parts.join(' ')}`.trimEnd()
}

// Шість клітинок коду 56 × 60: заповнені — surface, активна — рамка 2 px primary з курсором.
function CodeInput({ value, onChange }: { value: string, onChange: (next: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])
  return (
    <div className="relative flex gap-3" onClick={() => input.current?.focus()}>
      <input
        ref={input}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="Код підтвердження"
        className="peer absolute inset-0 opacity-0"
      />
      {Array.from({ length: 6 }, (_, index) => {
        const digit = value[index]
        const active = index === Math.min(value.length, 5) && value.length < 6
        return (
          <span
            key={index}
            className={`grid h-[60px] w-14 place-items-center rounded-lg t-h2 text-text ${digit ? 'border border-border bg-surface' : active ? 'border-2 border-primary bg-bg-muted' : 'border border-border bg-bg-muted'}`}
            aria-hidden
          >
            {digit ?? (active ? <span className="h-6 w-0.5 animate-pulse bg-primary" /> : null)}
          </span>
        )
      })}
    </div>
  )
}

export function LoginPage() {
  const { user, login, loginWithGoogle, acceptSession } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('+380 ')
  const [code, setCode] = useState('')
  const [help, setHelp] = useState(false)
  const [left, setLeft] = useState(resendSeconds)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (step !== 'code' || left <= 0)
      return
    const timer = window.setTimeout(() => setLeft((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [step, left])

  if (user)
    return <Navigate to={from} replace />

  function fail(reason: unknown, fallback: string) {
    if (reason instanceof ApiError && (reason.status === 404 || reason.status === 405))
      setError('Вхід за номером телефону ще не підключено на сервері. Увійдіть через Google або електронну пошту.')
    else
      setError(reason instanceof ApiError ? reason.message : fallback)
  }

  async function sendCode(event?: FormEvent) {
    event?.preventDefault()
    if (phone.replace(/\D/g, '').length !== 12) {
      setError('Введіть номер у форматі +380 XX XXX XX XX.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await api('/api/auth/phone/start', { method: 'POST', body: JSON.stringify({ phone: phone.replace(/\s/g, '') }) })
      setCode('')
      setHelp(false)
      setLeft(resendSeconds)
      setStep('code')
    } catch (reason) {
      fail(reason, 'Не вдалося надіслати код.')
    } finally {
      setBusy(false)
    }
  }

  async function verify(event: FormEvent) {
    event.preventDefault()
    if (code.length !== 6) {
      setError('Введіть шість цифр коду.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await api<PhoneVerify>('/api/auth/phone/verify', { method: 'POST', body: JSON.stringify({ phone: phone.replace(/\s/g, ''), code }) })
      if ('needsRegistration' in result) {
        navigate('/register', { replace: true, state: { from, phone } })
        return
      }
      acceptSession(result)
      navigate(from, { replace: true })
    } catch (reason) {
      fail(reason, 'Код не підійшов.')
    } finally {
      setBusy(false)
    }
  }

  async function onEmail(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Не вдалося увійти.')
    } finally {
      setBusy(false)
    }
  }

  async function onGoogle(idToken: string) {
    setError('')
    await loginWithGoogle(idToken)
    navigate(from, { replace: true })
  }

  const timer = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`

  return (
    <>
      <div className="pointer-events-none" aria-hidden><HomePage /></div>
      <AuthPanel title="Вхід" closeTo={from}>
        {step === 'phone' ? (
          <>
            <form className="flex flex-col gap-5" onSubmit={(event) => void sendCode(event)} noValidate>
              <Field label="Номер телефону" name="phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(formatPhone(event.target.value))} autoFocus />
              <ErrorText>{error}</ErrorText>
              <Button type="submit" className="w-full" disabled={busy}>Продовжити</Button>
            </form>
            <p className="text-center t-caption text-text-muted">Продовжуючи, ви підтверджуєте, що згодні з умовами використання Hopely та надаєте згоду на обробку персональних даних.</p>
            <OrDivider />
            <SocialSignIn onGoogle={onGoogle} onEmail={() => { setError(''); setStep('email') }} />
            <p className="text-center t-body-m text-text-muted">Ще немає акаунта? <Link to="/register" state={{ from }} replace className="t-body-m-semibold text-primary">Зареєструватися</Link></p>
          </>
        ) : null}

        {step === 'code' ? (
          <form className="flex flex-col gap-5" onSubmit={(event) => void verify(event)}>
            <div className="flex flex-col gap-1">
              <p className="t-body-l-medium text-text">Код підтвердження</p>
              <p className="t-body-m text-text-muted">Ми надіслали SMS з кодом на {phone}</p>
            </div>
            <CodeInput value={code} onChange={setCode} />
            {help ? (
              <div className="flex flex-col gap-2 rounded-xl bg-bg-muted px-5 py-4">
                <p className="t-body-m-semibold text-text">Якщо код не прийшов протягом 60 секунд:</p>
                {['перевірте правильність номера телефону', 'переконайтеся, що є зʼєднання з інтернетом', 'перевірте, чи не заблоковані SMS від Hopely', 'звільніть памʼять телефону та перезавантажте його'].map((line) => (
                  <p key={line} className="flex items-center gap-2 t-body-m text-text-muted"><Icon name="check" size={16} className="shrink-0 text-primary" />{line}</p>
                ))}
              </div>
            ) : (
              <button type="button" className="w-fit t-body-m-semibold text-primary" onClick={() => setHelp(true)}>Не отримали код?</button>
            )}
            <ErrorText>{error}</ErrorText>
            <Button type="submit" className="w-full" disabled={busy}>Підтвердити</Button>
            {help || left <= 0 ? (
              <button type="button" className="mx-auto t-body-m-semibold text-primary disabled:opacity-50" disabled={busy || left > 0} onClick={() => void sendCode()}>
                {left > 0 ? `Надіслати код повторно через ${timer}` : 'Надіслати код повторно'}
              </button>
            ) : (
              <p className="flex items-center justify-center gap-1.5 t-caption text-text-muted"><Icon name="clock" size={16} />Надіслати код повторно можна через {timer}</p>
            )}
            {!help ? (
              <button type="button" className="mx-auto flex items-center gap-1 t-body-m-semibold text-primary" onClick={() => { setError(''); setStep('phone') }}>
                <Icon name="chevron-left" size={16} />Змінити номер
              </button>
            ) : null}
          </form>
        ) : null}

        {step === 'email' ? (
          <form className="flex flex-col gap-5" onSubmit={(event) => void onEmail(event)}>
            <Field label="Електронна пошта" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoFocus />
            <Field label="Пароль" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            <Link className="-mt-2 w-fit t-body-m-semibold text-primary" to="/forgot-password">Забули пароль?</Link>
            <ErrorText>{error}</ErrorText>
            <Button type="submit" className="w-full" disabled={busy}>Увійти</Button>
            <p className="text-center t-caption text-text-muted">Демо-покупець: buyer@rozetka.test / Buyer12345 · адмін: admin@rozetka.test / Admin12345</p>
            <button type="button" className="mx-auto flex items-center gap-1 t-body-m-semibold text-primary" onClick={() => { setError(''); setStep('phone') }}>
              <Icon name="chevron-left" size={16} />Інші способи входу
            </button>
          </form>
        ) : null}
      </AuthPanel>
    </>
  )
}
