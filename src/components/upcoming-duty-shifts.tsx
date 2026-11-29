'use client'

import { useEffect, useState } from 'react'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { capitalizar, fechaLarga, horaCorta } from '@/lib/dominio/formato'
import { etiquetaFranja, type GuardiaProxima } from '@/lib/dominio/guardias'

const MAXIMO = 5

/**
 * La lista viene de un caché que se renueva cada hora: al montar se descartan las guardias que ya terminaron.
 * La hora se lee en un temporizador (no durante el render ni con setState sincrónico en el efecto).
 */
export function ProximasGuardias({ guardias, zonaHoraria }: { guardias: GuardiaProxima[]; zonaHoraria: string }) {
  const [ahora, setAhora] = useState<number | null>(null)
  useEffect(() => {
    const temporizador = setTimeout(() => setAhora(Date.now()), 0)
    return () => clearTimeout(temporizador)
  }, [])

  const vigentes = (ahora === null ? guardias : guardias.filter((g) => Date.parse(g.fin) > ahora)).slice(0, MAXIMO)
  if (vigentes.length === 0) return <EstadoVacio titulo="No tiene guardias cargadas en los próximos días" />

  return (
    <ul className="flex flex-col gap-2">
      {vigentes.map((guardia) => (
        <li key={`${guardia.fecha}-${guardia.franja}`} className="rounded-xl border border-black/10 px-4 py-3">
          <p className="font-medium">{capitalizar(fechaLarga(new Date(guardia.inicio), zonaHoraria))}</p>
          <p className="text-sm opacity-80">
            Turno {etiquetaFranja(guardia.franja).toLowerCase()}, de {horaCorta(new Date(guardia.inicio), zonaHoraria)} a{' '}
            {horaCorta(new Date(guardia.fin), zonaHoraria)}
          </p>
        </li>
      ))}
    </ul>
  )
}
