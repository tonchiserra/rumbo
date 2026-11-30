import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AuthPage } from '@/components/auth-page'
import { Skeleton } from '@/components/ui/skeleton'
import { redirectIfSignedIn } from '@/lib/auth/destination'
import { PASSWORD_RESET_PATH, safeReturnPath, signUpPath } from '@/lib/auth/return-path'
import { SignInForm } from './sign-in-form'

export const metadata: Metadata = { title: 'Ingresar', robots: { index: false, follow: false } }

/** ?error=enlace: an email link (confirmation or recovery) that /auth/confirmar could not use. */
const LINK_FAILED =
  'No pudimos usar ese enlace: puede que haya vencido o que ya lo hayas usado. Probá ingresar con tu contraseña o pedí un enlace nuevo.'

const LINK_CLASS = 'inline-flex min-h-11 items-center font-semibold text-accent-ink'

type Props = PageProps<'/ingresar'>

export default function SignInPage({ searchParams }: Props) {
  return (
    <AuthPage title="Ingresar">
      <p>Para conductores y administración. Para pedir un remis no necesitás cuenta.</p>
      <Suspense fallback={<Skeleton className="h-80" />}>
        <SignIn searchParams={searchParams} />
      </Suspense>
    </AuthPage>
  )
}

async function SignIn({ searchParams }: Pick<Props, 'searchParams'>) {
  const search = await searchParams
  const returnTo = safeReturnPath(search.volver)
  // Already signed in: the same redirect by case as after signing in (spec 6).
  await redirectIfSignedIn(returnTo)

  return (
    <div className="flex flex-col gap-4">
      {search.error === 'enlace' ? (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-900 dark:bg-red-950 dark:text-red-200">
          {LINK_FAILED}
        </p>
      ) : null}
      <SignInForm returnTo={returnTo} />
      <ul className="flex flex-col">
        <li>
          ¿No tenés cuenta?{' '}
          {/* The return path goes on to sign-up, so a new account comes back to it after confirming. */}
          <Link href={signUpPath(returnTo)} className={LINK_CLASS}>
            Crear cuenta
          </Link>
        </li>
        <li>
          <Link href={PASSWORD_RESET_PATH} className={LINK_CLASS}>
            Olvidé mi contraseña
          </Link>
        </li>
      </ul>
    </div>
  )
}
