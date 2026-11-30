import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AuthPage } from '@/components/auth-page'
import { Skeleton } from '@/components/ui/skeleton'
import { requireUnregisteredUser } from '@/lib/auth/driver'
import { REGISTRATION_PATH } from '@/lib/auth/return-path'
import { listServices } from '@/lib/data/services'
import { SignupForm } from './signup-form'

export const metadata: Metadata = { title: 'Registrarme como conductor', robots: { index: false, follow: false } }

export default function SignupPage() {
  return (
    <AuthPage title="Registrate como conductor">
      <p>Completá tus datos. La administración revisa cada perfil antes de publicarlo en el sitio.</p>
      <Suspense fallback={<Skeleton className="h-[48rem]" />}>
        <Signup />
      </Suspense>
    </AuthPage>
  )
}

async function Signup() {
  await requireUnregisteredUser(REGISTRATION_PATH)
  const services = await listServices()
  return <SignupForm services={services} />
}
