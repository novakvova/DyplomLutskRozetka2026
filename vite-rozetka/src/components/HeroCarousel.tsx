import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icon'
import type { IconName } from './Icon'

export type Slide = {
  title: [string, string]
  text: string
  cta: string
  to: string
  badge: { small: string, big: string }
  extra: { icon: IconName, lines: [string, string] }
}

const autoplayMs = 6000

// Банер «Banner — Чорна пʼятниця» з hopely.fig, розширений до каруселі: 360 px, відступи 40/72, радіус 16.
export function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [drag, setDrag] = useState(0)
  const start = useRef<number | null>(null)
  const count = slides.length

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count])

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (paused || still || count < 2)
      return
    const timer = window.setTimeout(() => go(index + 1), autoplayMs)
    return () => window.clearTimeout(timer)
  }, [index, paused, count, go])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse')
      return
    start.current = event.clientX
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (start.current !== null)
      setDrag(event.clientX - start.current)
  }

  function onPointerUp() {
    if (start.current === null)
      return
    if (Math.abs(drag) > 50)
      go(index + (drag < 0 ? 1 : -1))
    start.current = null
    setDrag(0)
  }

  return (
    <section
      className="relative h-[360px] overflow-hidden rounded-2xl bg-primary"
      aria-roledescription="carousel"
      aria-label="Акції Hopely"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className={`flex h-full touch-pan-y ${drag ? '' : 'transition-transform duration-500 ease-out'}`}
        style={{ transform: `translateX(calc(${-index * 100}% + ${drag}px))` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {slides.map((slide, position) => (
          <div
            key={slide.title.join(' ')}
            className="relative flex h-full w-full shrink-0 items-center justify-between px-8 py-10 sm:px-[72px]"
            role="group"
            aria-roledescription="slide"
            aria-label={`${position + 1} з ${count}`}
            aria-hidden={position !== index}
            inert={position !== index}
          >
            <img src="/hopely/banner-waves.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom" draggable={false} />
            <div className="relative flex w-[380px] flex-col gap-3">
              {position === 0 ? <h1 className="t-display text-on-primary">{slide.title[0]}<br />{slide.title[1]}</h1> : <h2 className="t-display text-on-primary">{slide.title[0]}<br />{slide.title[1]}</h2>}
              <p className="t-body-l text-on-primary">{slide.text}</p>
              <span className="h-2" aria-hidden />
              <Link to={slide.to} className="inline-flex h-12 w-fit items-center rounded-lg bg-surface px-6 py-3 t-button text-primary hover:bg-primary-soft">{slide.cta}</Link>
            </div>
            <div className="relative hidden items-center xl:flex" aria-hidden>
              <div className="z-10 flex h-40 w-40 flex-col items-center justify-center rounded-full bg-cream">
                <span className="t-body-m-medium text-text">{slide.badge.small}</span>
                <span className="t-h1 text-text">{slide.badge.big}</span>
              </div>
              <div className="-ml-4 flex h-40 w-40 flex-col items-center justify-center gap-1.5 rounded-full bg-dark text-on-primary">
                <Icon name={slide.extra.icon} size={28} />
                <span className="text-center t-body-m-semibold">{slide.extra.lines[0]}<br />{slide.extra.lines[1]}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {count > 1 ? (
        <>
          <button type="button" aria-label="Попередній банер" onClick={() => go(index - 1)} className="absolute left-4 top-40 grid h-10 w-10 place-items-center rounded-full bg-surface text-text hover:text-primary"><Icon name="chevron-left" size={20} /></button>
          <button type="button" aria-label="Наступний банер" onClick={() => go(index + 1)} className="absolute right-4 top-40 grid h-10 w-10 place-items-center rounded-full bg-surface text-text hover:text-primary"><Icon name="chevron-right" size={20} /></button>
          <div className="absolute bottom-[22px] left-1/2 flex -translate-x-1/2 gap-1.5">
            {slides.map((slide, position) => (
              <button
                key={slide.title.join(' ')}
                type="button"
                aria-label={`Банер ${position + 1}`}
                aria-current={position === index}
                onClick={() => go(position)}
                className={`h-2 rounded bg-on-primary transition-all duration-300 ${position === index ? 'w-6' : 'w-2 opacity-70 hover:opacity-100'}`}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  )
}
