import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactButtons } from '@/components/contact-buttons'
import { DriverCard } from '@/components/driver-card'
import { FareList } from '@/components/fare-list'
import { Field, SelectField, TextAreaField } from '@/components/forms/field'
import { SubmitButton } from '@/components/forms/submit-button'
import { Icon, ICON_NAMES } from '@/components/icon'
import { NAV_LINK_CLASS, NavIcon, type NavIconName } from '@/components/nav-icon'
import { DriverFilters } from '@/components/driver-filters'
import { NotificationToggle } from '@/components/notification-toggle'
import { RideRequestRoute } from '@/components/ride-request-route'
import { SharedRideCard } from '@/components/shared-ride-card'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, ButtonLink } from '@/components/ui/button'
import { Card, CardLink } from '@/components/ui/card'
import { Chip } from '@/components/ui/chip'
import { EmptyState } from '@/components/ui/empty-state'
import { IconAnchor, IconButton } from '@/components/ui/icon-button'
import { IconTile } from '@/components/ui/icon-tile'
import { ListRow, ListRowButton, ListRowLink } from '@/components/ui/list-row'
import { MediaCardLink } from '@/components/ui/media-card'
import { Notice } from '@/components/ui/notice'
import { Price } from '@/components/ui/price'
import { Reveal } from '@/components/ui/reveal'
import { PageHeader, Section } from '@/components/ui/section'
import { ShortcutLink } from '@/components/ui/shortcut'
import { Skeleton } from '@/components/ui/skeleton'
import { StarRating } from '@/components/ui/star-rating'
import { Spinner } from '@/components/ui/spinner'
import { APP_NAME, DEFAULT_TIME_ZONE, DEFAULT_TOWN } from '@/lib/config/app'
import type { Destination, PublicDriver, PublicSharedRide, Service } from '@/lib/data/types'
import type { DestinationFare } from '@/lib/domain/fares'
import countryRoad from '@/assets/photos/country-road.jpg'
import { ThemePicker } from '@/components/theme-picker'
import { TownPicker } from '@/components/town-picker'
import { ControlsDemo, OverlaysDemo } from './demos'

export const metadata: Metadata = {
  title: 'UI kit',
  description: 'Colores, tipografía, íconos y componentes de la app.',
  robots: { index: false, follow: false },
}

/*
 * Internal reference page: the app's real components with fixed sample data (no database reads),
 * so it renders the same everywhere and stays static.
 */

/** `hex` is the light theme, `dark` the dark one (globals.css, :root[data-theme='dark']). */
const COLORS = [
  { name: 'Acento', token: 'accent', swatch: 'bg-accent', hex: '#D43B06', dark: '#D43B06', use: 'Rellenos con texto blanco' },
  { name: 'Acento texto', token: 'accent-ink', swatch: 'bg-accent-ink', hex: '#C43A05', dark: '#FF7A45', use: 'Links y textos naranjas' },
  { name: 'Acento suave', token: 'accent-soft', swatch: 'bg-accent-soft', hex: '#FFE9E0', dark: '#3A1A0E', use: 'Fondos e iniciales' },
  { name: 'Marca', token: 'brand', swatch: 'bg-brand', hex: '#FA4A0C', dark: '#FA4A0C', use: 'Solo decoración' },
  { name: 'Texto', token: 'foreground', swatch: 'bg-foreground', hex: '#0F0F12', dark: '#F2F2F5', use: 'Texto y botón oscuro' },
  { name: 'Secundario', token: 'muted', swatch: 'bg-muted', hex: '#5C5C66', dark: '#A1A1AB', use: 'Texto secundario' },
  { name: 'Fondo', token: 'background', swatch: 'bg-background', hex: '#F2F2F5', dark: '#0D0D10', use: 'Fondo de página' },
  { name: 'Superficie', token: 'surface', swatch: 'bg-surface', hex: '#FFFFFF', dark: '#1B1B20', use: 'Tarjetas y barras' },
  { name: 'Línea', token: 'line', swatch: 'bg-line', hex: '#E3E3EA', dark: '#2E2E36', use: 'Divisores y bordes' },
] as const

const SERVICES: Service[] = [
  { slug: 'dentro-del-pueblo', name: 'Dentro del pueblo' },
  { slug: 'larga-distancia', name: 'Larga distancia' },
]

const DRIVER: PublicDriver = {
  id: 'ui-kit-driver',
  slug: 'ana-perez',
  name: 'Ana Pérez',
  photoPath: null,
  phone: '+5493476000101',
  whatsapp: null,
  bio: null,
  vehicle: { make: 'Toyota', model: 'Etios', color: 'Gris', seats: 4 },
  services: SERVICES,
}

const RIDE: PublicSharedRide = {
  id: 'ui-kit-ride',
  origin: 'Totoras',
  destination: 'Rosario',
  departsAt: '2026-12-02T10:00:00.000Z',
  totalSeats: 4,
  availableSeats: 2,
  pricePerPerson: 12000,
  meetingPoint: 'Plaza San Martín',
  notes: null,
  driver: { id: 'ui-kit-driver', name: 'Ana Pérez', slug: 'ana-perez', photoPath: null, phone: '+5493476000101', whatsapp: null },
}

const REFERENCE_TIME = '2026-11-30T15:00:00.000Z'

const DESTINATIONS: Destination[] = [
  { id: 'town', name: 'Dentro del pueblo' },
  { id: 'rosario', name: 'Rosario' },
  { id: 'canada', name: 'Cañada de Gómez' },
]

const FARES: DestinationFare[] = [
  { destinationId: 'town', fare: { destinationId: 'town', driverId: null, price: 3000, updatedAt: REFERENCE_TIME }, isReference: true },
  {
    destinationId: 'rosario',
    fare: { destinationId: 'rosario', driverId: null, price: 48000, updatedAt: '2026-08-01T15:00:00.000Z' },
    isReference: true,
  },
  { destinationId: 'canada', fare: null, isReference: false },
]

const NAV_PREVIEW: { label: string; icon: NavIconName; current?: boolean }[] = [
  { label: 'Inicio', icon: 'house', current: true },
  { label: 'Guardias', icon: 'calendar' },
  { label: 'Conductores', icon: 'users' },
  { label: 'Viajes', icon: 'car' },
  { label: 'Tarifas', icon: 'banknote' },
]

const SECTIONS = [
  { id: 'color', title: 'Color' },
  { id: 'tipografia', title: 'Tipografía' },
  { id: 'movimiento', title: 'Movimiento' },
  { id: 'iconos', title: 'Íconos' },
  { id: 'botones', title: 'Botones' },
  { id: 'campos', title: 'Campos' },
  { id: 'controles', title: 'Controles' },
  { id: 'superposiciones', title: 'Diálogos' },
  { id: 'estados', title: 'Estados' },
  { id: 'tarjetas', title: 'Tarjetas y filas' },
  { id: 'dominio', title: 'Componentes de Rumbo' },
  { id: 'navegacion', title: 'Navegación' },
] as const

export default function UiKitPage() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded focus:bg-surface focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="flex h-16 items-center px-5">
        <Link href="/" className="font-display text-lg font-bold tracking-tight">
          {APP_NAME}
          <span className="font-normal text-muted"> · UI kit</span>
        </Link>
      </header>

      <main id="contenido" className="flex flex-col gap-12 px-5 pb-16">
        <div className="flex flex-col gap-4 pt-4">
          <PageHeader
            title="Tu remis, a un toque."
            lead="Los colores, la tipografía, el movimiento y los componentes de la app. Todo lo que ves acá son los componentes reales de src/components/ui, con datos de ejemplo."
          />
          <nav aria-label="Secciones del UI kit">
            <ul className="flex flex-wrap gap-2">
              {SECTIONS.map(({ id, title }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="inline-flex h-11 items-center rounded-full bg-surface px-4 text-sm font-medium shadow-row transition-[scale] duration-150 ease-snappy motion-safe:active:scale-95"
                  >
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <Section id="color" title="Color">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {COLORS.map((color) => (
              <li key={color.token}>
                <Card elevation="row" padding="none" className="flex flex-col gap-3 p-3">
                  <span aria-hidden="true" className={`h-20 rounded-2xl ring-1 ring-line ring-inset ${color.swatch}`} />
                  <span className="flex flex-col gap-0.5 px-1 pb-1">
                    <span className="font-semibold">{color.name}</span>
                    <code className="text-xs text-muted">
                      {color.token} · {color.hex} · oscuro {color.dark}
                    </code>
                    <span className="text-sm text-muted">{color.use}</span>
                  </span>
                </Card>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted">
            Con texto blanco, el acento da 4.7:1. El naranja de marca da 3.5:1, por eso nunca lleva texto encima.
          </p>
        </Section>

        <Section id="tipografia" title="Tipografía">
          <Card padding="none" className="flex flex-col divide-y divide-line">
            <TypeRow spec="Rubik 700 · 36 · títulos de página (PageHeader)">
              <span className="font-display text-4xl font-bold tracking-tight">Guardia de hoy</span>
            </TypeRow>
            <TypeRow spec="Rubik 600 · 20 · secciones (Section)">
              <span className="font-display text-xl font-semibold">Viajes compartidos</span>
            </TypeRow>
            <TypeRow spec="Inter 600 · 16 · nombres y botones">
              <span className="font-semibold">Ana Pérez · Toyota Etios gris</span>
            </TypeRow>
            <TypeRow spec="Inter 400 · 16 · texto">
              <span>Sale a las 7:00 desde la plaza. Quedan 2 lugares.</span>
            </TypeRow>
            <TypeRow spec="Inter 400 · 14 · secundario">
              <span className="text-sm text-muted">Actualizado hace 5 días</span>
            </TypeRow>
            <TypeRow spec="Rubik 700 · precios (Price)">
              <Price pesos={48000} suffix="por persona" />
            </TypeRow>
          </Card>
        </Section>

        <Section id="movimiento" title="Movimiento">
          <Card className="flex flex-col gap-3 text-sm">
            <p>
              Solo se anima <strong>transform</strong> y <strong>opacity</strong>, entre 150 y 300 ms, con la curva{' '}
              <code>ease-snappy</code> para entrar y <code>ease-exit</code> para salir.
            </p>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-muted">
              <li>Presionar: botones, chips y filas se achican un poco (escala).</li>
              <li>Pasar el mouse: las tarjetas que son links se elevan 2 px.</li>
              <li>Aparecer: avisos y errores suben y se funden (animate-rise).</li>
              <li>Diálogos y hojas: entran y salen animados, también en Safari y Firefox.</li>
              <li>Con «reducir movimiento» no hay desplazamientos ni escalas: solo fundidos cortos.</li>
            </ul>
          </Card>
          <Reveal>
            <Notice tone="info" live={false} title="Reveal">
              Este aviso sube a su lugar mientras entra en pantalla, solo con CSS (animation-timeline: view()).
            </Notice>
          </Reveal>
        </Section>

        <Section id="iconos" title="Íconos">
          <p className="text-sm text-muted">
            De <a href="https://coolicons.cool/icons" className="font-semibold text-accent-ink underline">coolicons</a>{' '}
            (licencia MIT): línea redondeada en reposo y relleno en la sección activa.
          </p>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {ICON_NAMES.map((name) => (
              <li key={name}>
                <Card elevation="row" padding="sm" className="flex flex-col items-center gap-3">
                  <span className="flex gap-3">
                    <Icon name={name} />
                    <Icon name={name} filled className="size-6 text-brand" />
                  </span>
                  <code className="text-xs text-muted">{name}</code>
                </Card>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="botones" title="Botones">
          <Card className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              <Button>Primario</Button>
              <Button variant="dark">Oscuro</Button>
              <Button variant="secondary">Secundario</Button>
              <Button variant="soft">Suave</Button>
              <Button variant="ghost">Fantasma</Button>
              <Button variant="danger">Peligro</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm">Chico</Button>
              <Button size="md">Mediano</Button>
              <Button size="lg">Grande</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button icon="whatsapp">Con ícono</Button>
              <ButtonLink href="#botones" variant="ghost" iconEnd="arrowRight">
                Link con flecha
              </ButtonLink>
              <Button loading>Guardando…</Button>
              <Button disabled>Deshabilitado</Button>
            </div>
            <div className="flex items-center gap-2">
              <IconButton icon="arrowLeft" label="Volver" />
              <IconButton icon="phone" label="Llamar" variant="dark" />
              <IconButton icon="plus" label="Agregar" variant="primary" />
              <IconButton icon="close" label="Cerrar" variant="ghost" />
              <Spinner className="ml-2 text-accent-ink" />
            </div>
            <div className="flex items-center gap-2">
              <IconAnchor href="tel:+5493476000000" icon="whatsapp" label="WhatsApp (suave)" variant="soft" />
              <IconAnchor href="tel:+5493476000000" icon="phone" label="Llamar (neutro)" variant="neutral" />
              <span className="ml-2 text-sm text-muted">IconAnchor: tel: y WhatsApp en listas</span>
            </div>
            <SubmitButton fullWidth>SubmitButton (dentro de un form)</SubmitButton>
          </Card>
        </Section>

        <Section id="campos" title="Campos">
          <Card className="flex flex-col gap-4">
            <Field label="Nombre" name="ui-kit-name" defaultValue="Ana Pérez" />
            <Field label="Teléfono" name="ui-kit-phone" type="tel" hint="Con código de área, sin el 15." />
            <Field label="Lugares libres" name="ui-kit-seats" defaultValue="0" error="Tiene que haber al menos 1 lugar." />
            <SelectField label="Destino" name="ui-kit-destination" defaultValue="rosario">
              <option value="town">Dentro del pueblo</option>
              <option value="rosario">Rosario</option>
              <option value="canada">Cañada de Gómez</option>
            </SelectField>
            <TextAreaField label="Sobre vos" name="ui-kit-bio" rows={3} defaultValue="Viajes en el pueblo y a Rosario." />
          </Card>
        </Section>

        <Section id="controles" title="Controles">
          <Card>
            <ControlsDemo />
          </Card>
        </Section>

        <Section id="superposiciones" title="Diálogos y hojas">
          <p className="text-sm text-muted">
            Dialog para confirmar, Sheet para elegir (en el teléfono sube desde abajo). Se cierran con Esc, el gesto de
            volver o tocando afuera.
          </p>
          <OverlaysDemo />
        </Section>

        <Section id="estados" title="Estados">
          <div className="flex flex-wrap gap-2">
            <Badge>Neutral</Badge>
            <Badge tone="positive" dot>
              Activo
            </Badge>
            <Badge tone="positive" live>
              De guardia ahora
            </Badge>
            <Badge tone="warning">Pendiente</Badge>
            <Badge tone="info">Turno noche</Badge>
            <Badge tone="accent" size="xs">
              Ahora
            </Badge>
          </div>
          <Notice tone="success" live={false}>
            Guardamos los cambios.
          </Notice>
          <Notice tone="error" live={false}>
            No pudimos guardar los cambios. Probá de nuevo.
          </Notice>
          <Notice tone="warning" live={false} title="Tu cuenta está suspendida">
            No aparecés en el sitio y no podés hacer cambios.
          </Notice>
          <Notice tone="info" live={false} title="Tu perfil está en revisión">
            Cuando la administración lo apruebe, vas a aparecer en el sitio.
          </Notice>
          <EmptyState
            icon="car"
            title="Todavía no hay viajes"
            action={
              <ButtonLink href="#estados" variant="soft" size="sm">
                Ver guardias
              </ButtonLink>
            }
          >
            Cuando un conductor publique uno, lo vas a ver acá.
          </EmptyState>
          <Skeleton className="h-24" />
        </Section>

        <Section id="tarjetas" title="Tarjetas y filas">
          <div className="flex items-end gap-3">
            <Avatar name="Ana Pérez" size="sm" />
            <Avatar name="Bruno Gómez" size="md" />
            <Avatar name="Diego Ruiz" size="lg" />
            <Avatar name="Marta Ruiz" size="xl" />
          </div>
          <div className="flex flex-col gap-2">
            <StarRating average={4.8} count={8} />
            <StarRating average={3.5} count={2} />
            <StarRating average={5} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip>Dentro del pueblo</Chip>
            <Chip>Larga distancia</Chip>
          </div>
          <Card as="article" aria-labelledby="ui-kit-card-title" className="flex flex-col gap-2">
            <h3 id="ui-kit-card-title" className="font-display text-lg font-semibold">
              Card
            </h3>
            <p className="text-sm text-muted">Superficie blanca, radio grande y sombra suave. Nunca un borde.</p>
          </Card>
          <Card tone="accent" className="flex flex-col gap-1">
            <p className="font-semibold">Card tone=&quot;accent&quot;</p>
            <p className="text-sm text-muted">El único elemento que es &quot;ahora&quot; en una lista: hoy, en las guardias.</p>
          </Card>
          <CardLink href="#tarjetas" className="flex items-center justify-between gap-3">
            <span className="font-semibold">CardLink: se eleva al pasar el mouse</span>
            <Icon name="chevronRight" className="size-5 text-muted" />
          </CardLink>
          <ul className="flex flex-col gap-2">
            <li>
              <ListRowLink
                href="#tarjetas"
                leading={<Avatar name="Ana Pérez" size="sm" />}
                title="Ana Pérez"
                description="Disponible hasta las 14:00"
              />
            </li>
            <li>
              <ListRowLink href="#tarjetas" title="Rosario" trailing={<Price pesos={48000} size="sm" />} />
            </li>
            <li>
              <ListRow title="Sábado · noche" description="De 22 a 6" trailing={<Badge tone="info">Guardia</Badge>} />
            </li>
            <li>
              <ListRowButton leading={<IconTile icon="share" />} title="ListRowButton" description="Una acción en el lugar: compartir, copiar" />
            </li>
          </ul>
          <div className="flex items-center gap-3">
            <IconTile icon="bus" />
            <IconTile icon="mapPin" tone="accent" />
            <IconTile icon="banknote" size="md" />
            <IconTile icon="calendar" tone="accent" size="md" />
          </div>
          <ul className="grid grid-cols-4 gap-3">
            <li>
              <ShortcutLink href="#tarjetas" icon="users" label="Conductores" />
            </li>
            <li>
              <ShortcutLink href="#tarjetas" icon="calendar" label="Guardias" />
            </li>
            <li>
              <ShortcutLink href="#tarjetas" icon="banknote" label="Tarifas" />
            </li>
            <li>
              <ShortcutLink href="#tarjetas" icon="plus" label="Publicar viaje" />
            </li>
          </ul>
          <div className="max-w-64">
            <MediaCardLink
              href="#tarjetas"
              image={countryRoad}
              sizes="16rem"
              title="MediaCardLink"
              description="Una foto arriba, un título y a dónde lleva."
            />
          </div>
        </Section>

        <Section id="dominio" title="Componentes de Rumbo">
          <p className="text-sm text-muted">Armados con las piezas de arriba.</p>
          <DriverFilters base="/ui-kit" services={SERVICES.map((service, i) => ({ ...service, count: i + 2 }))} active={null} total={5} />
          <ContactButtons name="Ana Pérez" phone="+5493476000101" whatsapp="+5493476000101" message="Hola Ana, te escribo desde Rumbo." />
          <DriverCard town={DEFAULT_TOWN} driver={DRIVER} rating={{ average: 4.8, count: 8 }} />
          <SharedRideCard ride={RIDE} town={DEFAULT_TOWN} timeZone={DEFAULT_TIME_ZONE} showDate />
          <Card className="flex flex-col gap-4">
            <Badge tone="accent" live>
              Nuevo
            </Badge>
            <RideRequestRoute origin="San Martín 450" destination="Hospital" />
            <p className="text-sm text-muted">2 pasajeros</p>
            <Button size="lg" icon="check" fullWidth>
              Aceptar viaje
            </Button>
          </Card>
          <NotificationToggle label="Avisarme de pedidos nuevos" enabled="Te avisamos de cada pedido nuevo." />
          <FareList destinations={DESTINATIONS} rows={FARES} referenceTime={REFERENCE_TIME} markReference />
          <ThemePicker />
          <TownPicker towns={[{ slug: DEFAULT_TOWN, name: 'Totoras', province: 'Santa Fe' }]} current={DEFAULT_TOWN} />
        </Section>

        <Section id="navegacion" title="Navegación">
          <p className="text-sm text-muted">La barra inferior flota sobre el contenido. Acá, de muestra y sin fijar.</p>
          <Card padding="none">
            <ul className="grid grid-cols-5">
              {NAV_PREVIEW.map(({ label, icon, current }) => (
                <li key={label}>
                  <Link href="#navegacion" aria-current={current ? 'page' : undefined} className={NAV_LINK_CLASS}>
                    <NavIcon name={icon} />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      </main>
    </div>
  )
}

function TypeRow({ spec, children }: { spec: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 px-5 py-4">
      {children}
      <span className="text-xs text-muted">{spec}</span>
    </div>
  )
}
