import { useEffect, useState } from 'react'
import { LogoImage } from './Logo'

// «01 · Завантаження сайту (splash)»
export function Splash() {
  const [progress, setProgress] = useState(12)

  useEffect(() => {
    const timer = window.setInterval(() => setProgress((value) => Math.min(96, value + Math.max(1, Math.round((100 - value) / 8)))), 120)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 overflow-hidden bg-primary" role="status" aria-live="polite">
      <div className="ornament-orange absolute inset-x-0 top-0" aria-hidden />
      <img src="/hopely/splash-waves.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom" />
      <div className="relative flex flex-col items-center gap-6">
        <LogoImage light width={380} />
        <p className="t-h3 text-on-primary">Усе потрібне — в одному кошику</p>
        <div className="flex w-[360px] max-w-[80vw] flex-col items-center gap-2.5 py-6">
          <div className="h-1.5 w-full overflow-hidden rounded-[3px] bg-on-primary">
            <div className="h-full rounded-[3px] bg-on-primary transition-[width] duration-150" style={{ width: `${progress}%` }} />
          </div>
          <p className="t-body-m-medium text-on-primary">Завантаження… {progress}%</p>
        </div>
      </div>
    </div>
  )
}
