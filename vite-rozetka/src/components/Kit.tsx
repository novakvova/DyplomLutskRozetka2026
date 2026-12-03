import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icon'

// Хлібні крихти: іконка дому 16, шеврони 14, Caption; останній пункт — колір text.
export function Breadcrumbs({ items }: { items: { label: string, to?: string }[] }) {
  return (
    <nav aria-label="Навігація" className="flex flex-wrap items-center gap-2">
      <Link to="/" aria-label="Головна" className="text-text-muted hover:text-primary"><Icon name="home" size={16} /></Link>
      {items.map((item, index) => {
        const last = index === items.length - 1
        return (
          <span key={`${item.label}-${index}`} className="contents">
            <Icon name="chevron-right" size={14} className="text-text-muted" />
            {item.to && !last
              ? <Link to={item.to} className="t-caption text-text-muted hover:text-primary">{item.label}</Link>
              : <span className={`t-caption ${last ? 'text-text' : 'text-text-muted'}`} aria-current={last ? 'page' : undefined}>{item.label}</span>}
          </span>
        )
      })}
    </nav>
  )
}

export function Spinner({ size = 24 }: { size?: 24 | 56 }) {
  return <img src={`/hopely/spinner-${size}.svg`} alt="" width={size} height={size} className="spin block" aria-hidden />
}

export function Modal({ children, onClose, label, className = '' }: { children: ReactNode, onClose?: () => void, label: string, className?: string }) {
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape')
        onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" className="fixed inset-0 cursor-default bg-overlay/50" aria-label="Закрити" tabIndex={-1} onClick={onClose} />
      <div className={`relative overflow-hidden rounded-[20px] bg-surface ${className}`}>{children}</div>
    </div>
  )
}

export function Pill({ children, tone = 'primary' }: { children: ReactNode, tone?: 'primary' | 'success' | 'muted' }) {
  const look = { primary: 'bg-primary-soft text-primary', success: 'bg-success-soft text-success', muted: 'bg-bg-muted text-text-muted' }[tone]
  return <span className={`inline-flex items-center gap-1.5 rounded-[20px] px-3 py-1.5 t-caption-semibold ${look}`}>{children}</span>
}

export const orderSteps = ['Оформлено', 'Оплачено', 'Комплектується', 'Відправлено', 'Доставлено'] as const

// Трекер замовлення: крапка 32 px, лінії 3 px; виконані кроки — primary з галочкою, поточний — кільце.
export function OrderTracker({ current, done = false }: { current: number, done?: boolean }) {
  return (
    <ol className="flex">
      {orderSteps.map((label, index) => {
        const complete = done || index < current
        const active = !done && index === current
        return (
          <li key={label} className="flex min-w-0 flex-1 flex-col items-center gap-2">
            <span className="flex w-full items-center">
              <span className={`h-[3px] flex-1 ${index === 0 ? 'opacity-0' : complete || active ? 'bg-primary' : 'bg-border'}`} />
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${complete ? 'bg-primary text-on-primary' : active ? 'border-2 border-primary bg-primary-soft' : 'bg-bg-muted'}`}>
                {complete ? <Icon name="check" size={16} /> : active ? <span className="h-2.5 w-2.5 rounded-full bg-primary" /> : null}
              </span>
              <span className={`h-[3px] flex-1 ${index === orderSteps.length - 1 ? 'opacity-0' : complete ? 'bg-primary' : 'bg-border'}`} />
            </span>
            <span className={`text-center ${active ? 't-caption-semibold text-text' : complete ? 't-caption text-text' : 't-caption text-text-muted'}`}>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

export function SectionTitle({ title, to, action, onAction }: { title: string, to?: string, action?: string, onAction?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="t-h2 text-text">{title}</h2>
      {action ? (
        to
          ? <Link to={to} className="flex items-center gap-1 t-body-m-semibold text-primary hover:text-primary-dark">{action}<Icon name="chevron-right" size={16} /></Link>
          : <button type="button" onClick={onAction} className="flex items-center gap-1 t-body-m-semibold text-primary hover:text-primary-dark">{action}<Icon name="chevron-right" size={16} /></button>
      ) : null}
    </div>
  )
}
