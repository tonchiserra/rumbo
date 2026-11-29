import Link from 'next/link'
import type { Service } from '@/lib/data/types'

const OPTION_CLASS =
  'inline-flex h-9 items-center rounded-full border border-black/15 px-3 text-sm aria-[current=page]:border-accent aria-[current=page]:bg-accent aria-[current=page]:text-white'

export function ServiceFilter({
  town,
  services,
  active,
}: {
  town: string
  services: Service[]
  active: string | null
}) {
  const base = `/${town}/conductores`
  return (
    <nav aria-label="Filtrar por servicio">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href={base} scroll={false} aria-current={active === null ? 'page' : undefined} className={OPTION_CLASS}>
            Todos
          </Link>
        </li>
        {services.map((service) => (
          <li key={service.slug}>
            <Link
              href={`${base}?servicio=${service.slug}`}
              scroll={false}
              aria-current={active === service.slug ? 'page' : undefined}
              className={OPTION_CLASS}
            >
              {service.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
