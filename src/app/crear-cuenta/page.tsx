import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AuthPage } from '@/components/auth-page'
import { redirectIfSignedIn } from '@/lib/auth/destination'
import { SIGN_IN_PATH } from '@/lib/auth/return-path'
import { SignUpForm } from './sign-up-form'

export const metadata: Metadata = { title: 'Crear cuenta', robots: { index: false, follow: false } }

export default function SignUpPage() {
  return (
    <AuthPage title="Crear cuenta">
      <p>Para conductores: con tu cuenta vas a poder cargar tu perfil, tus tarifas y tus viajes.</p>
      {/* The form is in the static shell; only the signed-in check waits for the request. */}
      <Suspense fallback={null}>
        <SignedInRedirect />
      </Suspense>
      <SignUpForm />
      <p>
        ¿Ya tenés cuenta?{' '}
        <Link href={SIGN_IN_PATH} className="inline-flex min-h-11 items-center font-medium underline">
          Ingresar
        </Link>
      </p>
    </AuthPage>
  )
}

async function SignedInRedirect() {
  await redirectIfSignedIn(null)
  return null
}
