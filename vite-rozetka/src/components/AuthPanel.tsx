import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from './Icon'
import { Modal } from './Kit'
import { LogoImage } from './Logo'

// «Auth modal» 920 px: бренд-панель 400 px (primary) + форма 520 px, радіус 20.
export function AuthPanel({ title, children, closeTo = '/' }: { title: string, children: ReactNode, closeTo?: string }) {
  const navigate = useNavigate()
  const close = () => navigate(closeTo, { replace: true })

  return (
    <Modal label={title} onClose={close} className="grid w-[920px] max-w-full md:grid-cols-[400px_520px]">
      <div className="hidden flex-col gap-4 bg-primary p-10 md:flex">
        <LogoImage light width={202} />
        <span className="min-h-px flex-1" aria-hidden />
        <p className="t-display text-on-primary">Вітаємо<br />в Hopely!</p>
        <p className="w-[300px] t-body-l text-on-primary">Зберігайте улюблені товари та відстежуйте свої замовлення.</p>
        <div className="ornament-orange -mx-10 shrink-0 [background-position:center_8px]" aria-hidden />
        <span className="h-[60px] shrink-0" aria-hidden />
      </div>
      <div className="flex flex-col gap-5 p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <h1 className="t-h1 text-text">{title}</h1>
          <button type="button" onClick={close} className="text-text-muted hover:text-text" aria-label="Закрити">
            <Icon name="close" size={24} />
          </button>
        </div>
        <div className="h-px bg-border" aria-hidden />
        {children}
      </div>
    </Modal>
  )
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-3" aria-hidden>
      <span className="h-px flex-1 bg-border" />
      <span className="t-caption text-text-muted">або</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}

export function ProviderButton({ icon, children, onClick }: { icon: ReactNode, children: ReactNode, onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-[46px] items-center justify-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 t-body-m-medium text-text hover:border-primary">
      <span className="grid h-5 w-5 place-items-center">{icon}</span>
      {children}
    </button>
  )
}
