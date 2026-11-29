import type { Destino } from '@/lib/datos/tipos'
import { formatearPrecio, textoAntiguedad } from '@/lib/dominio/formato'
import { antiguedadTarifa, type TarifaParaDestino } from '@/lib/dominio/tarifas'

/**
 * Precio por destino con su antigüedad (spec 8.3). `referencia` es la hora de referencia cacheada (ISO):
 * alcanza para contar días sin volver dinámica la página.
 */
export function ListaTarifas({
  destinos,
  filas,
  referencia,
  marcarReferencia,
}: {
  destinos: Destino[]
  filas: TarifaParaDestino[]
  referencia: string
  /** En el perfil se aclara cuál es la tarifa base; en la página de tarifas todas lo son. */
  marcarReferencia: boolean
}) {
  const nombres = new Map(destinos.map((destino) => [destino.id, destino.nombre]))
  const ahora = new Date(referencia)
  return (
    <dl className="flex flex-col divide-y divide-black/10 rounded-2xl border border-black/10">
      {filas.map(({ destinoId, tarifa, esReferencia }) => {
        const antiguedad = tarifa ? antiguedadTarifa(tarifa.actualizadoAt, ahora) : null
        return (
          <div key={destinoId} className="flex items-start justify-between gap-3 px-4 py-3">
            <dt className="font-medium">{nombres.get(destinoId)}</dt>
            <dd className="text-right">
              {tarifa && antiguedad ? (
                <>
                  <span className="font-semibold">{formatearPrecio(tarifa.precio)}</span>
                  <span className="block text-xs opacity-80">
                    {marcarReferencia && esReferencia ? 'Tarifa de referencia · ' : ''}
                    {textoAntiguedad(antiguedad.dias)}
                  </span>
                  {antiguedad.desactualizada ? (
                    <span className="block text-xs font-medium">Puede estar desactualizada</span>
                  ) : null}
                </>
              ) : (
                <span className="text-sm opacity-80">Consultar</span>
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
