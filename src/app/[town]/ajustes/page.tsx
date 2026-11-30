import type { Metadata } from 'next'
import { Suspense, ViewTransition } from 'react'
import { NAV_FORWARD, PageTransition } from '@/components/page-transition'
import { ShareAppButton } from '@/components/share-app-button'
import { ThemePicker } from '@/components/theme-picker'
import { TownPicker } from '@/components/town-picker'
import { IconTile } from '@/components/ui/icon-tile'
import { ListRowLink } from '@/components/ui/list-row'
import { PageHeader, Section } from '@/components/ui/section'
import { Skeleton } from '@/components/ui/skeleton'
import { APP_NAME } from '@/lib/config/app'
import { getTownOrNotFound, listTowns } from '@/lib/data/towns'

export const metadata: Metadata = { title: 'Ajustes', robots: { index: false } }

type Props = PageProps<'/[town]/ajustes'>

export default function SettingsPage({ params }: Props) {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <div className="flex flex-col gap-8 py-4">
            <Skeleton className="h-10 w-40 rounded-2xl" />
            <Skeleton className="h-64" />
          </div>
        }
      >
        <ViewTransition enter="appear" default="none">
          <Settings params={params} />
        </ViewTransition>
      </Suspense>
    </PageTransition>
  )
}

/**
 * Settings of the public site, the last section of the bottom bar (no account needed): how it looks
 * (light, dark or like the device), which town, the way in for drivers, and sharing the app.
 * Everything is saved on the device.
 */
async function Settings({ params }: Pick<Props, 'params'>) {
  const { town: slug } = await params
  const [town, towns] = await Promise.all([getTownOrNotFound(slug), listTowns()])

  return (
    <div className="flex flex-col gap-8 py-4 @2xl:max-w-2xl">
      <PageHeader title="Ajustes" lead="Se guardan en este dispositivo." />

      <Section id="appearance" title="Apariencia">
        <ThemePicker />
      </Section>

      <Section id="town" title="Localidad">
        <TownPicker towns={towns} current={town.slug} />
      </Section>

      <Section id="drivers" title="Para conductores">
        <ul className="flex flex-col gap-2">
          <li>
            <ListRowLink
              href="/ingresar"
              transitionTypes={NAV_FORWARD}
              leading={<IconTile icon="logIn" />}
              title="Ingresar"
              description="Tu panel: disponibilidad, tarifas y viajes"
            />
          </li>
          <li>
            <ListRowLink
              href="/crear-cuenta"
              transitionTypes={NAV_FORWARD}
              leading={<IconTile icon="car" />}
              title="Sumarme como conductor"
              description={`Creá tu cuenta y tu perfil en ${APP_NAME}`}
            />
          </li>
        </ul>
      </Section>

      <Section id="about" title={APP_NAME}>
        <ShareAppButton
          path={`/${town.slug}`}
          title={APP_NAME}
          text={`Remises, guardias, colectivos y viajes compartidos de ${town.name}.`}
        />
        <p className="px-1 text-sm text-muted">
          {APP_NAME} reúne los remises, las guardias, los colectivos y los viajes compartidos de {town.name}, para que
          sepas a quién llamar a cualquier hora.
        </p>
      </Section>
    </div>
  )
}
