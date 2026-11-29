import Link from 'next/link'
import { AvatarConductor } from '@/componentes/avatar-conductor'
import { BotonesContacto } from '@/componentes/botones-contacto'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { HACIA_ADELANTE } from '@/componentes/transicion-pagina'
import { NOMBRE_APP } from '@/lib/config/app'
import { obtenerTurnos } from '@/lib/datos/guardias'
import type { Localidad } from '@/lib/datos/tipos'
import { mensajeContacto } from '@/lib/dominio/contacto'
import { horaCorta } from '@/lib/dominio/formato'
import { buscarTurno, etiquetaFranja } from '@/lib/dominio/guardias'
import { formatearTelefono } from '@/lib/dominio/telefono'
import { rangoTurno, siguienteTurno, turnoActual } from '@/lib/dominio/turnos'
import { ahoraEnServidor } from '@/lib/tiempo'

/**
 * Turno vigente (spec 8.1), calculado en cada request con la hora local de la localidad
 * sobre turnos cacheados: cambia justo a la hora del cambio de turno. Va dentro de <Suspense>.
 */
export async function GuardiaAhora({ localidad }: { localidad: Localidad }) {
  const ahora = await ahoraEnServidor()
  const turno = turnoActual(ahora, localidad.config)
  const siguiente = siguienteTurno(turno)
  const turnos = await obtenerTurnos({ id: localidad.id, slug: localidad.slug }, turno.fecha, siguiente.fecha)
  const actual = buscarTurno(turnos, turno)
  const proximo = buscarTurno(turnos, siguiente)

  const zona = localidad.config.zonaHoraria
  const { inicio, fin } = rangoTurno(turno, localidad.config)
  const franja = `Turno ${etiquetaFranja(turno.franja).toLowerCase()}, de ${horaCorta(inicio, zona)} a ${horaCorta(fin, zona)}`

  if (!actual) {
    return (
      <EstadoVacio titulo="No hay guardia cargada para este turno">
        <p>{franja}. Mirá quién está disponible ahora.</p>
      </EstadoVacio>
    )
  }

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <p className="text-sm opacity-80">{franja}</p>
      <div className="flex items-center gap-3">
        <AvatarConductor nombre={actual.nombre} fotoPath={actual.fotoPath} />
        <div className="min-w-0">
          <p className="text-lg font-semibold">
            {actual.slug ? (
              <Link href={`/${localidad.slug}/conductores/${actual.slug}`} transitionTypes={HACIA_ADELANTE}>
                {actual.nombre}
              </Link>
            ) : (
              actual.nombre
            )}
          </p>
          <p className="text-sm">{formatearTelefono(actual.telefono)}</p>
        </div>
      </div>
      <BotonesContacto
        nombre={actual.nombre}
        telefono={actual.telefono}
        whatsapp={actual.whatsapp}
        mensaje={mensajeContacto({ nombreConductor: actual.nombre, nombreApp: NOMBRE_APP })}
      />
      {proximo ? (
        <p className="text-sm opacity-80">
          Después: {proximo.nombre} (turno {etiquetaFranja(siguiente.franja).toLowerCase()})
        </p>
      ) : null}
    </article>
  )
}
