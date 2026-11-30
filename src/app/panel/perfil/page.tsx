import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { requireDriver } from '@/lib/auth/driver'
import { listServices } from '@/lib/data/services'
import { formatPhone, isArMobile } from '@/lib/domain/phone'
import { PhotoUploader } from './photo-uploader'
import { ProfileForm } from './profile-form'

export const metadata: Metadata = { title: 'Perfil' }

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-6 py-4 @2xl:max-w-2xl">
      <h1 className="text-4xl font-bold tracking-tight">Mi perfil</h1>
      <Suspense fallback={<Skeleton className="h-[60rem]" />}>
        <Profile />
      </Suspense>
    </div>
  )
}

/** Pending drivers can already fill their profile; suspended ones see it disabled (plan 3, decision 13). */
async function Profile() {
  const { driver } = await requireDriver('/panel/perfil')
  const services = await listServices()
  const disabled = driver.status === 'suspended'
  return (
    <>
      {driver.status === 'active' && driver.visible ? (
        <Link
          href={`/${driver.town.slug}/conductores/${driver.slug}`}
          className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-accent-ink"
        >
          Ver mi perfil público
        </Link>
      ) : null}
      <PhotoUploader name={driver.name} photoPath={driver.photoPath} disabled={disabled} />
      <ProfileForm
        services={services}
        disabled={disabled}
        values={{
          name: driver.name,
          phone: formatPhone(driver.phone),
          phoneIsMobile: isArMobile(driver.phone),
          whatsapp: driver.whatsapp ? formatPhone(driver.whatsapp) : '',
          bio: driver.bio ?? '',
          vehicleMake: driver.vehicle.make ?? '',
          vehicleModel: driver.vehicle.model ?? '',
          vehicleColor: driver.vehicle.color ?? '',
          vehicleSeats: driver.vehicle.seats ? String(driver.vehicle.seats) : '',
          services: driver.services,
        }}
      />
    </>
  )
}
