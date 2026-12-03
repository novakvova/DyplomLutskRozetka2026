import { useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { LogoImage } from './Logo'

export const socials = [
  ['tiktok', 'TikTok', 'https://www.tiktok.com/'],
  ['telegram', 'Telegram', 'https://t.me/'],
  ['facebook', 'Facebook', 'https://www.facebook.com/'],
  ['youtube', 'YouTube', 'https://www.youtube.com/'],
  ['instagram', 'Instagram', 'https://www.instagram.com/'],
  ['x', 'X', 'https://x.com/'],
  ['viber', 'Viber', 'https://www.viber.com/'],
] as const

// Кнопка соцмережі: коло 40 px (футер) або 34 px (бічна панель), гліф 20 px.
export function SocialLinks({ size = 40, gap = 8, tone = 'dark' }: { size?: number, gap?: number, tone?: 'dark' | 'light' }) {
  return (
    <ul className="flex flex-wrap" style={{ gap }}>
      {socials.map(([id, label, href]) => (
        <li key={id}>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            aria-label={label}
            className={`grid place-items-center rounded-full ${tone === 'dark' ? 'bg-dark-soft text-on-primary hover:bg-primary' : 'bg-sand text-text-muted hover:text-primary'}`}
            style={{ width: size, height: size }}
          >
            <span className="glyph h-5 w-5" style={{ '--glyph': `url(/hopely/network-${id}.svg)` } as CSSProperties} />
          </a>
        </li>
      ))}
    </ul>
  )
}

export function StoreBadges({ width = 160, gap = 10, row = false }: { width?: number, gap?: number, row?: boolean }) {
  const height = Math.round(width * 46 / 160 * 100) / 100
  return (
    <div className={`flex ${row ? 'flex-row' : 'flex-col'}`} style={{ gap }}>
      <a href="https://www.apple.com/app-store/" target="_blank" rel="noreferrer" aria-label="Завантажити в App Store">
        <img src="/hopely/store-app-store.svg" alt="" width={width} height={height} className="block" />
      </a>
      <a href="https://play.google.com/" target="_blank" rel="noreferrer" aria-label="Завантажити в Google Play">
        <img src="/hopely/store-google-play.svg" alt="" width={width} height={height} className="block" />
      </a>
    </div>
  )
}

const columns = [
  ['Покупцям', [['Доставка та оплата', '/catalog'], ['Повернення товару', '/orders'], ['Гарантія', '/catalog'], ['Питання та відповіді', '/catalog']]],
  ['Компанія', [['Про Hopely', '/'], ['Контакти', 'mailto:support@hopely.ua'], ['Вакансії', '/'], ['Умови використання', '/']]],
  ['Контакти', [['0 800 123 456', 'tel:0800123456'], ['support@hopely.ua', 'mailto:support@hopely.ua'], ['Щодня 8:00–21:00', ''], ['Київ, вул. Хрещатик, 1', '']]],
] as const

export function Footer() {
  const [email, setEmail] = useState('')
  const [note, setNote] = useState('')

  function subscribe(event: FormEvent) {
    event.preventDefault()
    setNote(email.trim() ? 'Дякуємо! Перший лист уже летить до вас.' : 'Вкажіть електронну пошту.')
  }

  return (
    <footer className="relative bg-dark">
      <div className="ornament-dark absolute inset-x-0 top-0" aria-hidden />
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 pb-7 pt-[139px] lg:px-10">
        <form className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-dark-soft px-8 py-6 lg:flex-row lg:items-center" onSubmit={subscribe}>
          <div className="flex flex-col gap-1">
            <p className="t-h3 text-on-primary">Знижки та новинки — першими</p>
            <p className="t-body-m text-text-on-dark">{note || 'Підпишіться на розсилку Hopely: розпродажі, бонуси й приємні сюрпризи раз на тиждень.'}</p>
          </div>
          <div className="flex w-full items-center gap-3 lg:w-auto">
            <input
              type="email"
              aria-label="Ваш email"
              placeholder="Ваш email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 w-full min-w-0 rounded-lg border border-text-muted bg-dark px-4 t-body-l text-on-primary outline-none placeholder:text-text-on-dark focus:border-primary lg:w-[360px]"
            />
            <button type="submit" className="inline-flex h-12 shrink-0 items-center rounded-lg bg-primary px-6 py-3 t-button text-on-primary hover:bg-primary-dark">Підписатися</button>
          </div>
        </form>

        <div className="flex flex-col justify-between gap-10 lg:flex-row">
          <div className="flex w-[328px] max-w-full flex-col gap-4">
            <Link to="/" aria-label="Hopely — на головну" className="w-fit"><LogoImage light /></Link>
            <p className="w-[320px] max-w-full t-body-m text-text-on-dark">Інтернет-магазин техніки та товарів для дому. Швидка доставка по всій Україні.</p>
            <span className="h-2" aria-hidden />
            <p className="t-body-m-semibold text-on-primary">Ми в соцмережах</p>
            <SocialLinks />
          </div>
          {columns.map(([title, links]) => (
            <div key={title} className="flex flex-col gap-3">
              <p className="t-h3 text-on-primary">{title}</p>
              {links.map(([label, href]) => href.startsWith('/')
                ? <Link key={label} to={href} className="t-body-m text-text-on-dark hover:text-on-primary">{label}</Link>
                : href
                  ? <a key={label} href={href} className="t-body-m text-text-on-dark hover:text-on-primary">{label}</a>
                  : <span key={label} className="t-body-m text-text-on-dark">{label}</span>)}
            </div>
          ))}
          <div className="flex flex-col gap-3">
            <p className="t-h3 text-on-primary">Застосунок Hopely</p>
            <div className="flex items-center gap-4">
              <img src="/hopely/qr.svg" alt="QR-код для завантаження застосунку Hopely" width={120} height={120} className="block rounded-lg" />
              <StoreBadges />
            </div>
            <p className="t-caption text-text-on-dark">Скануйте QR-код камерою телефону</p>
          </div>
        </div>

        <div className="h-px bg-on-primary" aria-hidden />

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <p className="t-caption text-text-on-dark">© 2026 Hopely · Навчальний студентський проєкт · Зроблено з турботою в Україні</p>
          <div className="flex flex-wrap items-center gap-2">
            <p className="t-caption text-text-on-dark">Приймаємо до оплати</p>
            <span className="w-1" aria-hidden />
            {(['visa', 'mastercard', 'apple-pay', 'google-pay'] as const).map((method) => (
              <img key={method} src={`/hopely/method-${method}.svg`} alt={method.replace('-', ' ')} width={64} height={40} className="block rounded-md" />
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
