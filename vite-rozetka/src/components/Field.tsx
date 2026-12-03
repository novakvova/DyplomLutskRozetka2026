import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'
import type { LinkProps } from 'react-router-dom'
import { Icon } from './Icon'

// Компонент Input з hopely.fig: підпис Caption Semibold 12/16, поле 48 px, рамка border, радіус 8.
const controlClass = 'h-12 w-full min-w-0 rounded-lg border border-border bg-surface px-4 t-body-l text-text outline-none placeholder:text-text-muted focus:border-primary disabled:opacity-60'
const labelClass = 't-caption-semibold text-text-muted'

export function Field({ label, className = '', ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = props.id ?? props.name
  return (
    <label className={`flex flex-col gap-1.5 ${className}`} htmlFor={id}>
      <span className={labelClass}>{label}</span>
      <input id={id} className={controlClass} {...props} />
    </label>
  )
}

export function TextArea({ label, className = '', ...props }: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = props.id ?? props.name
  return (
    <label className={`flex flex-col gap-1.5 ${className}`} htmlFor={id}>
      <span className={labelClass}>{label}</span>
      <textarea id={id} className={`${controlClass} h-auto min-h-12 py-3`} {...props} />
    </label>
  )
}

export function SelectField({ label, children, className = '', ...props }: { label: string, children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = props.id ?? props.name
  return (
    <label className={`flex flex-col gap-1.5 ${className}`} htmlFor={id}>
      <span className={labelClass}>{label}</span>
      <span className="relative">
        <select id={id} className={`${controlClass} appearance-none pr-10`} {...props}>{children}</select>
        <Icon name="chevron-down" size={16} className="pointer-events-none absolute right-4 top-4 text-text" />
      </span>
    </label>
  )
}

export type ButtonVariant = 'primary' | 'secondary' | 'soft'

// Варіанти Button: Primary (48 px), Secondary (обведення 1.5 px → 51 px), Soft.
export function buttonClass(variant: ButtonVariant = 'primary', extra = '') {
  const base = 'inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 t-button whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50'
  const look = {
    primary: 'bg-primary text-on-primary hover:bg-primary-dark',
    secondary: 'border-[1.5px] border-primary bg-surface text-primary hover:bg-primary-soft',
    soft: 'bg-primary-soft text-primary hover:bg-bg-muted',
  }[variant]
  return `${base} ${look} ${extra}`
}

export function Button({ children, variant = 'primary', className = '', type = 'button', ...props }: { children: ReactNode, variant?: ButtonVariant } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClass(variant, className)} {...props}>
      {children}
    </button>
  )
}

export function ButtonLink({ children, variant = 'primary', className = '', ...props }: { children: ReactNode, variant?: ButtonVariant } & LinkProps) {
  return (
    <Link className={buttonClass(variant, className)} {...props}>
      {children}
    </Link>
  )
}

export function Checkbox({ checked, onChange, children, size = 20 }: { checked: boolean, onChange: (next: boolean) => void, children?: ReactNode, size?: 18 | 20 }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span
        className={`grid shrink-0 place-items-center rounded border-[1.5px] peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 ${checked ? 'border-primary bg-primary text-on-primary' : 'border-border bg-surface'}`}
        style={{ width: size, height: size }}
        aria-hidden
      >
        {checked ? <Icon name="check" size={size === 20 ? 14 : 12} /> : null}
      </span>
      {children}
    </label>
  )
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children)
    return null
  return <p className="t-body-m text-primary-dark" role="alert">{children}</p>
}
