import { Link } from 'react-router-dom'

// Логотип із hopely.fig (253 × 57). Розмір задається шириною: 177 (шапка, футер), 202 (вхід), 380 (заставка).
export function LogoImage({ light = false, width = 177 }: { light?: boolean, width?: number }) {
  return (
    <img
      src={light ? '/hopely/logo-white.svg' : '/hopely/logo.svg'}
      alt="Hopely"
      width={width}
      height={Math.round(width * 57.3 / 253.2 * 10) / 10}
      className="block shrink-0"
      style={{ width, height: 'auto' }}
    />
  )
}

export function Logo({ light = false, to = '/', width = 177 }: { light?: boolean, to?: string, width?: number }) {
  return (
    <Link to={to} className="inline-flex shrink-0" aria-label="Hopely — на головну">
      <LogoImage light={light} width={width} />
    </Link>
  )
}
