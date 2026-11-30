import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AuthPage } from '@/components/auth-page'
import { Skeleton } from '@/components/ui/skeleton'
import { NEW_PASSWORD_PATH } from '@/lib/auth/return-path'
import { requireUser } from '@/lib/auth/session'
import { NewPasswordForm } from './new-password-form'

export const metadata: Metadata = { title: 'Contraseña nueva', robots: { index: false, follow: false } }

export default function NewPasswordPage() {
  return (
    <AuthPage title="Contraseña nueva">
      <Suspense fallback={<Skeleton className="h-64" />}>
        <NewPassword />
      </Suspense>
    </AuthPage>
  )
}

// The recovery link signs the user in (/auth/confirmar) and lands here. Without a session: /ingresar.
async function NewPassword() {
  const user = await requireUser(NEW_PASSWORD_PATH)
  return (
    <>
      <p>{user.email ? `Elegí una contraseña nueva para ${user.email}.` : 'Elegí una contraseña nueva.'}</p>
      <NewPasswordForm />
    </>
  )
}
