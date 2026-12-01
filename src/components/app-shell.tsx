/**
 * Frame shared by the town site, the driver dashboard and the admin.
 * - Phone: one column, the navigation floats at the bottom (within thumb reach).
 * - Tablet (md): wider column; the floating bar stays.
 * - Desktop (lg): the navigation becomes a sticky sidebar next to the content.
 * Side gutters are 20 px (`px-5`) at every width.
 * `header` is optional: the town site has none, its pages start right at the top (below the safe area).
 * While the ride request popup floats above the bar (`data-active-ride-request` on <html>), the end of
 * `main` leaves room for it too.
 * `main` is a size container: lists switch to several columns by the space they get (`@2xl:` etc.),
 * not by the viewport, so they also adapt inside the columns of a page.
 */
export function AppShell({
  header,
  navigation,
  children,
}: {
  header?: React.ReactNode
  navigation: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col md:max-w-3xl lg:grid lg:max-w-6xl lg:grid-cols-[14rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:px-5">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-20 focus:rounded focus:bg-surface focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      {header ? (
        <header className="flex h-16 items-center justify-between gap-2 px-5 lg:col-span-2 lg:h-20 lg:px-0">{header}</header>
      ) : null}
      <main
        id="contenido"
        className={`@container flex-1 px-5 pb-32 lg:col-start-2 lg:row-start-2 lg:px-0 lg:pb-16 [html[data-active-ride-request]_&]:pb-44 lg:[html[data-active-ride-request]_&]:pb-28 ${header ? '' : 'pt-[env(safe-area-inset-top)] lg:pt-2'}`}
      >
        {children}
      </main>
      {navigation}
    </div>
  )
}

/** Brand text of the header: the app name and, muted, where you are. */
export const BRAND_CLASS = 'font-display text-lg font-bold tracking-tight'
