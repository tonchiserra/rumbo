import Link from 'next/link'
import { APP_NAME } from '@/lib/config/app'

/** Frame of the pages outside a town and the dashboard: sign-in, account, /registro and /reclamar. */
export function AuthPage({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded focus:bg-background focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="flex h-14 items-center px-4">
        <Link href="/" className="font-semibold">
          {APP_NAME}
        </Link>
      </header>
      <main id="contenido" className="flex flex-1 flex-col gap-4 px-4 pb-10">
        {title ? <h1 className="text-2xl font-semibold">{title}</h1> : null}
        {children}
      </main>
    </div>
  )
}
