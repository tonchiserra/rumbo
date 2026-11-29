import Link from 'next/link'
import { Suspense } from 'react'
import { TownNavigation } from '@/components/town-navigation'
import { APP_NAME, DEFAULT_TOWN } from '@/lib/config/app'
import { getTown, listTownSlugs } from '@/lib/data/towns'
import { isValidSlug } from '@/lib/domain/slug'

export async function generateStaticParams() {
  const slugs = await listTownSlugs()
  // With Cache Components an empty list is not allowed (build error).
  return (slugs.length > 0 ? slugs : [DEFAULT_TOWN]).map((town) => ({ town }))
}

type ParamsProps = Pick<LayoutProps<'/[town]'>, 'params'>

export default function TownLayout({ children, params }: LayoutProps<'/[town]'>) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded focus:bg-background focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="flex h-14 items-center px-4">
        <Suspense fallback={<span className="font-semibold">{APP_NAME}</span>}>
          <Brand params={params} />
        </Suspense>
      </header>
      <main id="contenido" className="flex-1 px-4 pb-28">
        {children}
      </main>
      <Suspense fallback={<div className="h-16" aria-hidden="true" />}>
        <Navigation params={params} />
      </Suspense>
    </div>
  )
}

// The layout does not call notFound(): if the town does not exist, the page handles it
// (and [town]/not-found.tsx is shown inside this same layout).
async function Brand({ params }: ParamsProps) {
  const { town: slug } = await params
  const town = isValidSlug(slug) ? await getTown(slug) : null
  if (!town) return <span className="font-semibold">{APP_NAME}</span>
  return (
    <Link href={`/${town.slug}`} className="font-semibold">
      {APP_NAME}
      <span className="font-normal opacity-70"> · {town.name}</span>
    </Link>
  )
}

async function Navigation({ params }: ParamsProps) {
  const { town: slug } = await params
  const town = isValidSlug(slug) ? await getTown(slug) : null
  return town ? <TownNavigation town={town.slug} /> : null
}
