import { Suspense } from 'react'
import { TaxiTabs } from './taxi-tabs'

/**
 * The Remises section: its tabs stay put (a layout persists across navigations) while the page
 * below fades from one tab to the next. The URLs keep their segments (/totoras/guardias…).
 */
export default function TaxisLayout({ children, params }: LayoutProps<'/[town]'>) {
  return (
    <>
      <div className="pt-3">
        <Suspense fallback={<div className="h-11 border-b border-line" aria-hidden="true" />}>
          <Tabs params={params} />
        </Suspense>
      </div>
      {children}
    </>
  )
}

async function Tabs({ params }: Pick<LayoutProps<'/[town]'>, 'params'>) {
  const { town } = await params
  return <TaxiTabs town={town} />
}
