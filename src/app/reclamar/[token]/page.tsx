import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AuthPage } from '@/components/auth-page'
import { DriverAvatar } from '@/components/driver-avatar'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { getOwnDriver } from '@/lib/auth/driver'
import { ADMIN_HOME_PATH, PANEL_PATH, signInPath, signUpPath } from '@/lib/auth/return-path'
import { currentUser } from '@/lib/auth/session'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { isInvitationToken } from '@/lib/validation/claim'
import { ClaimForm } from './claim-form'

export const metadata: Metadata = { title: 'Tomar tu perfil', robots: { index: false, follow: false } }

type Props = PageProps<'/reclamar/[token]'>

const PRIMARY_LINK = 'flex h-11 items-center justify-center rounded-full bg-accent px-4 font-medium text-white'
const SECONDARY_LINK = 'flex h-11 items-center justify-center rounded-full border-2 border-accent px-4 font-medium text-accent-ink'
const TEXT_LINK = 'inline-flex min-h-11 items-center font-semibold text-accent-ink'

export default function ClaimPage({ params }: Props) {
  return (
    <AuthPage>
      <Suspense fallback={<Skeleton className="mt-4 h-64" />}>
        <Claim params={params} />
      </Suspense>
    </AuthPage>
  )
}

function InvalidInvitation() {
  return (
    <div className="flex flex-col gap-4 py-4">
      <h1 className="text-4xl font-bold tracking-tight">Esta invitación no sirve</h1>
      <EmptyState title="El enlace no es válido, ya se usó o venció">Pedile una invitación nueva a la administración.</EmptyState>
    </div>
  )
}

/**
 * Spec 9.3 and 9.4 A: "¿Sos {nombre}?", then sign in (or create an account), consent and claim.
 * Not cached: the preview depends on the token, and a token never ends up in a cache key or tag.
 * `Referrer-Policy: strict-origin-when-cross-origin` keeps the path out of the referrer sent to other sites.
 */
async function Claim({ params }: Pick<Props, 'params'>) {
  const { token } = await params
  // A malformed token never reaches the database.
  if (!isInvitationToken(token)) return <InvalidInvitation />

  // First: it awaits connection(), because supabase-js reads the clock (src/lib/auth/session.ts).
  const user = await currentUser()
  const supabase = await createServerSupabaseClient()
  const [preview, ownDriver] = await Promise.all([
    supabase.rpc('preview_invitation', { p_token: token }),
    user && user.role !== 'admin' ? getOwnDriver(user.id) : null,
  ])
  if (preview.error) throw new Error(`Could not preview the invitation: ${preview.error.code} ${preview.error.message}`)
  const invitation = preview.data[0]
  if (!invitation) return <InvalidInvitation />

  const claimPath = `/reclamar/${token}`

  return (
    <div className="flex flex-col gap-4 py-4">
      <div className="flex items-center gap-4">
        <DriverAvatar name={invitation.name} photoPath={invitation.photo_path ?? null} size="large" />
        <div className="min-w-0">
          <h1 className="text-4xl font-bold tracking-tight">¿Sos {invitation.name}?</h1>
          <p className="text-muted">Perfil de conductor en {invitation.town}</p>
        </div>
      </div>

      {!user ? (
        <>
          <p>
            Ingresá con tu cuenta, o creá una, para tomar tu perfil. Después vas a poder marcarte disponible, cargar tus
            tarifas y publicar viajes.
          </p>
          <div className="flex flex-col gap-2">
            <Link href={signInPath(claimPath)} className={PRIMARY_LINK}>
              Ingresar
            </Link>
            <Link href={signUpPath(claimPath)} className={SECONDARY_LINK}>
              Crear cuenta
            </Link>
          </div>
          <p className="text-sm text-muted">
            Si creás la cuenta ahora, el enlace del mail de confirmación te trae de vuelta a esta invitación.
          </p>
        </>
      ) : user.role === 'admin' ? (
        <EmptyState title="Entraste con la cuenta de administración">
          <p>Este enlace es para que {invitation.name} tome su perfil con su propia cuenta.</p>
          <Link href={ADMIN_HOME_PATH} className={TEXT_LINK}>
            Ir a la administración
          </Link>
        </EmptyState>
      ) : ownDriver ? (
        <EmptyState title="Tu cuenta ya tiene un perfil de conductor">
          <Link href={PANEL_PATH} className={TEXT_LINK}>
            Ir a mi panel
          </Link>
        </EmptyState>
      ) : (
        <ClaimForm token={token} />
      )}
    </div>
  )
}
