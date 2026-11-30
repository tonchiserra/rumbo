import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthPage } from '@/components/auth-page'
import { SIGN_IN_PATH } from '@/lib/auth/return-path'
import { PasswordResetForm } from './password-reset-form'

export const metadata: Metadata = { title: 'Olvidé mi contraseña', robots: { index: false, follow: false } }

export default function PasswordResetPage() {
  return (
    <AuthPage title="Olvidé mi contraseña">
      <p>Escribí el email de tu cuenta y te mandamos un enlace para elegir una contraseña nueva.</p>
      <PasswordResetForm />
      <p>
        <Link href={SIGN_IN_PATH} className="inline-flex min-h-11 items-center font-semibold text-accent-ink">
          Volver a Ingresar
        </Link>
      </p>
    </AuthPage>
  )
}
