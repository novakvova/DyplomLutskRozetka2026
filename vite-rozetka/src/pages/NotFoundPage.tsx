import { ButtonLink } from '../components/Field'
import { Icon } from '../components/Icon'

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-[1440px] px-4 pb-14 pt-5 lg:px-10">
      <div className="flex flex-col items-center gap-4 rounded-2xl bg-surface p-6 text-center sm:p-14">
        <div className="ornament-light w-full rounded-xl" aria-hidden />
        <span className="grid h-32 w-32 place-items-center rounded-full bg-primary-soft text-primary"><Icon name="search" size={60} /></span>
        <h1 className="t-h1 text-text">Сторінку не знайдено</h1>
        <p className="t-body-l text-text-muted">Можливо, посилання застаріло. Почніть з головної або каталогу.</p>
        <div className="flex flex-wrap justify-center gap-3 py-2">
          <ButtonLink to="/">На головну</ButtonLink>
          <ButtonLink to="/catalog" variant="soft">До каталогу</ButtonLink>
        </div>
      </div>
    </section>
  )
}
