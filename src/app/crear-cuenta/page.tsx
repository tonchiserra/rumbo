import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AuthPage } from '@/components/auth-page'
import { Skeleton } from '@/components/ui/skeleton'
import { redirectIfSignedIn } from '@/lib/auth/destination'
import { safeReturnPath, signInPath } from '@/lib/auth/return-path'
import { SignUpForm } from './sign-up-form'

export const metadata: Metadata = { title: 'Crear cuenta', robots: { index: false, follow: false } }

type Props = PageProps<'/crear-cuenta'>

export default function SignUpPage({ searchParams }: Props) {
  return (
    <AuthPage title="Crear cuenta">
      <p>Para conductores: con tu cuenta vas a poder cargar tu perfil, tus tarifas y tus viajes.</p>
      {/* ?volver= is request data, so the form waits for it (as in /ingresar): it goes in a hidden field. */}
      <Suspense fallback={<Skeleton className="h-96" />}>
        <SignUp searchParams={searchParams} />
      </Suspense>
    </AuthPage>
  )
}

async function SignUp({ searchParams }: Pick<Props, 'searchParams'>) {
  // For example /reclamar/<token>: the confirmation email comes back there (signUpWithEmail).
  const returnTo = safeReturnPath((await searchParams).volver)
  await redirectIfSignedIn(returnTo)

  return (
    <>
      <SignUpForm returnTo={returnTo} />
      <p>
        ¿Ya tenés cuenta?{' '}
        <Link href={signInPath(returnTo)} className="inline-flex min-h-11 items-center font-semibold text-accent-ink">
          Ingresar
        </Link>
      </p>
    </>
  )
}
