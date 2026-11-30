import { Suspense } from 'react'
import { AppShell } from '@/components/app-shell'
import { TownNavigation } from '@/components/town-navigation'
import { DEFAULT_TOWN } from '@/lib/config/app'
import { getTown, listTownSlugs } from '@/lib/data/towns'
import { isValidSlug } from '@/lib/domain/slug'

export async function generateStaticParams() {
  const slugs = await listTownSlugs()
  // With Cache Components an empty list is not allowed (build error).
  return (slugs.length > 0 ? slugs : [DEFAULT_TOWN]).map((town) => ({ town }))
}

type ParamsProps = Pick<LayoutProps<'/[town]'>, 'params'>

/** No header: the content starts at the top and the bottom bar is the way around. */
export default function TownLayout({ children, params }: LayoutProps<'/[town]'>) {
  return (
    <AppShell
      navigation={
        <Suspense fallback={<div className="h-16 lg:hidden" aria-hidden="true" />}>
          <Navigation params={params} />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  )
}

// The layout does not call notFound(): if the town does not exist, the page handles it
// (and [town]/not-found.tsx is shown inside this same layout).
async function Navigation({ params }: ParamsProps) {
  const { town: slug } = await params
  const town = isValidSlug(slug) ? await getTown(slug) : null
  return town ? <TownNavigation town={town.slug} /> : null
}
