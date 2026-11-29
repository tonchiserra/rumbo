import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { Esqueleto } from '@/componentes/esqueleto'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerTurnos } from '@/lib/datos/guardias'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import type { TurnoPublico } from '@/lib/datos/tipos'
import { diasDelMes, esMesValido, mesDeFecha, nombreDelMes, rangoDelMes, sumarMeses } from '@/lib/dominio/calendario'
import { linkLlamada } from '@/lib/dominio/contacto'
import { capitalizar } from '@/lib/dominio/formato'
import { etiquetaFranja } from '@/lib/dominio/guardias'
import { turnoActual, type Franja, type Turno } from '@/lib/dominio/turnos'
import { ahoraEnServidor } from '@/lib/tiempo'

export const metadata: Metadata = { title: 'Guardias' }

type Props = PageProps<'/[localidad]/guardias'>

export default function PaginaGuardias({ params, searchParams }: Props) {
  return (
    <TransicionPagina>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Guardias</h1>
        <Suspense fallback={<Esqueleto className="h-[32rem]" />}>
          <Agenda params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  )
}

const DIA_SEMANA = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'UTC' })

async function Agenda({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const [{ localidad: slug }, busqueda] = await Promise.all([params, searchParams])
  const localidad = await obtenerLocalidadOFallar(slug)

  const ahora = await ahoraEnServidor()
  const vigente = turnoActual(ahora, localidad.config)
  const mes = esMesValido(busqueda.mes) ? busqueda.mes : mesDeFecha(vigente.fecha)

  const { desde, hasta } = rangoDelMes(mes)
  const turnos = await obtenerTurnos({ id: localidad.id, slug: localidad.slug }, desde, hasta)
  const dias = diasDelMes(mes, turnos)
  const base = `/${localidad.slug}/guardias`

  return (
    <section aria-labelledby="titulo-mes" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Link href={`${base}?mes=${sumarMeses(mes, -1)}`} scroll={false} className="px-2 py-2 text-sm underline">
          <span aria-hidden="true">← </span>
          <span className="sr-only">Mes anterior: </span>
          {capitalizar(nombreDelMes(sumarMeses(mes, -1)))}
        </Link>
        <h2 id="titulo-mes" className="text-lg font-semibold">
          {capitalizar(nombreDelMes(mes))}
        </h2>
        <Link href={`${base}?mes=${sumarMeses(mes, 1)}`} scroll={false} className="px-2 py-2 text-sm underline">
          <span className="sr-only">Mes siguiente: </span>
          {capitalizar(nombreDelMes(sumarMeses(mes, 1)))}
          <span aria-hidden="true"> →</span>
        </Link>
      </div>

      {turnos.length === 0 ? (
        <EstadoVacio titulo="Todavía no se cargaron las guardias de este mes" />
      ) : (
        <ol className="flex flex-col divide-y divide-black/10 rounded-2xl border border-black/10">
          {dias.map(({ fecha, dia, turnos: delDia }) => (
            <li key={fecha} className="flex gap-3 px-3 py-2">
              <p className="w-12 shrink-0 text-sm">
                <span className="block capitalize opacity-80">{DIA_SEMANA.format(new Date(`${fecha}T12:00:00Z`))}</span>
                <span className="text-lg font-semibold">{dia}</span>
              </p>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <RenglonFranja turno={delDia.dia} franja="dia" fecha={fecha} vigente={vigente} />
                <RenglonFranja turno={delDia.noche} franja="noche" fecha={fecha} vigente={vigente} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function RenglonFranja({
  turno,
  franja,
  fecha,
  vigente,
}: {
  turno: TurnoPublico | null
  franja: Franja
  fecha: string
  vigente: Turno
}) {
  const esVigente = vigente.fecha === fecha && vigente.franja === franja
  return (
    <p
      aria-current={esVigente ? 'true' : undefined}
      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm aria-[current=true]:bg-acento/10 aria-[current=true]:font-semibold"
    >
      <span className="min-w-0">
        <span className="opacity-80">{etiquetaFranja(franja)}: </span>
        {turno ? turno.nombre : 'Sin cargar'}
        {esVigente ? <span className="ml-2 rounded bg-acento px-1.5 text-white">Ahora</span> : null}
      </span>
      {turno ? (
        <a href={linkLlamada(turno.telefono)} className="shrink-0 rounded-md border border-acento bg-fondo px-2 py-1 text-acento">
          Llamar<span className="sr-only"> a {turno.nombre}</span>
        </a>
      ) : null}
    </p>
  )
}
