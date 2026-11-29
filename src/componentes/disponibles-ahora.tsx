'use client'

import Link from 'next/link'
import { startTransition, useEffect, useMemo, useState, ViewTransition } from 'react'
import { AvatarConductor } from '@/componentes/avatar-conductor'
import { BotonesContacto } from '@/componentes/botones-contacto'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { HACIA_ADELANTE } from '@/componentes/transicion-pagina'
import { NOMBRE_APP } from '@/lib/config/app'
import { aDisponibilidad } from '@/lib/datos/mapeos'
import type { ConductorResumen, Disponibilidad } from '@/lib/datos/tipos'
import { mensajeContacto } from '@/lib/dominio/contacto'
import {
  aplicarCambio,
  idsVigentes,
  interpretarEvento,
  mapaDesde,
  msHastaProximoVencimiento,
  type MapaDisponibles,
} from '@/lib/dominio/disponibles'
import { horaCorta } from '@/lib/dominio/formato'
import { crearClienteNavegador } from '@/lib/supabase/navegador'

type Conexion = 'conectando' | 'conectado' | 'reconectando'

const REFRESCO_SIN_CONEXION_MS = 30_000
const MAXIMO_TEMPORIZADOR_MS = 2_147_483_647

type Props = {
  localidadId: string
  localidadSlug: string
  zonaHoraria: string
  /** Conductores visibles de la localidad: para mostrar a quien se marca disponible después del render. */
  conductores: ConductorResumen[]
  iniciales: Disponibilidad[]
}

export function DisponiblesAhora({ localidadId, localidadSlug, zonaHoraria, conductores, iniciales }: Props) {
  const [mapa, setMapa] = useState<MapaDisponibles>(() => mapaDesde(iniciales))
  // null hasta el primer tick: durante el render no se puede leer la hora.
  const [ahora, setAhora] = useState<number | null>(null)
  const [conexion, setConexion] = useState<Conexion>('conectando')
  const porId = useMemo(() => new Map(conductores.map((conductor) => [conductor.id, conductor])), [conductores])

  // Realtime (spec, sección 5). Los cambios entran con startTransition para que animen las altas y bajas.
  useEffect(() => {
    const supabase = crearClienteNavegador()
    let intervalo: ReturnType<typeof setInterval> | undefined

    async function refrescar() {
      const { data, error } = await supabase
        .from('disponibilidades')
        .select('conductor_id, hasta')
        .eq('localidad_id', localidadId)
        .gt('hasta', new Date().toISOString())
      if (error || !data) return
      startTransition(() => setMapa(mapaDesde(data.map(aDisponibilidad))))
    }

    const canal = supabase
      .channel(`disponibilidades:${localidadId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'disponibilidades', filter: `localidad_id=eq.${localidadId}` },
        (evento) => {
          const cambio = interpretarEvento(evento)
          if (cambio) startTransition(() => setMapa((actual) => aplicarCambio(actual, cambio)))
        },
      )
      .subscribe((estado) => {
        if (estado === 'SUBSCRIBED') {
          setConexion('conectado')
          clearInterval(intervalo)
          intervalo = undefined
          // Cubre lo que cambió entre el render del servidor (o la caída) y la suscripción.
          void refrescar()
        } else if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT') {
          setConexion('reconectando')
          intervalo ??= setInterval(() => void refrescar(), REFRESCO_SIN_CONEXION_MS)
        }
      })

    return () => {
      clearInterval(intervalo)
      void supabase.removeChannel(canal)
    }
  }, [localidadId])

  // El vencimiento por tiempo no genera eventos: se programa un temporizador al próximo "hasta".
  useEffect(() => {
    const espera = ahora === null ? 0 : msHastaProximoVencimiento(mapa, Date.now())
    if (espera === null) return
    const temporizador = setTimeout(
      () => startTransition(() => setAhora(Date.now())),
      Math.min(espera + 50, MAXIMO_TEMPORIZADOR_MS),
    )
    return () => clearTimeout(temporizador)
  }, [mapa, ahora])

  const ids = ahora === null ? Object.keys(mapa) : idsVigentes(mapa, ahora)
  const visibles = ids
    .flatMap((id) => {
      const conductor = porId.get(id)
      const hasta = mapa[id]
      return conductor && hasta ? [{ conductor, hasta }] : []
    })
    .sort((a, b) => a.conductor.nombre.localeCompare(b.conductor.nombre, 'es'))

  return (
    <section aria-labelledby="titulo-disponibles" data-conexion={conexion} className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="titulo-disponibles" className="text-lg font-semibold">
          Disponibles ahora
        </h2>
        {conexion === 'reconectando' ? (
          <p role="status" className="text-sm opacity-80">
            Reconectando…
          </p>
        ) : null}
      </div>

      {visibles.length === 0 ? (
        <EstadoVacio titulo="Nadie se marcó disponible por ahora">Probá con quien está de guardia.</EstadoVacio>
      ) : (
        <ul aria-live="polite" className="flex flex-col gap-3">
          {visibles.map(({ conductor, hasta }) => (
            <ViewTransition key={conductor.id} enter="aparecer" exit="desaparecer">
              <li className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
                <div className="flex items-center gap-3">
                  <AvatarConductor nombre={conductor.nombre} fotoPath={conductor.fotoPath} />
                  <div className="min-w-0">
                    <p className="font-semibold">
                      <Link href={`/${localidadSlug}/conductores/${conductor.slug}`} transitionTypes={HACIA_ADELANTE}>
                        {conductor.nombre}
                      </Link>
                    </p>
                    <p className="text-sm opacity-80">
                      Disponible hasta las {horaCorta(new Date(hasta), zonaHoraria)}
                      {conductor.vehiculo ? ` · ${conductor.vehiculo}` : ''}
                    </p>
                  </div>
                </div>
                <BotonesContacto
                  nombre={conductor.nombre}
                  telefono={conductor.telefono}
                  whatsapp={conductor.whatsapp}
                  mensaje={mensajeContacto({ nombreConductor: conductor.nombre, nombreApp: NOMBRE_APP })}
                />
              </li>
            </ViewTransition>
          ))}
        </ul>
      )}
    </section>
  )
}
