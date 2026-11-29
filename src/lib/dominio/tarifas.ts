export const DIAS_TARIFA_DESACTUALIZADA = 60
const DIA_MS = 86_400_000

export function antiguedadTarifa(actualizadoAt: Date | string, ahora: Date): { dias: number; desactualizada: boolean } {
  const instante = typeof actualizadoAt === 'string' ? Date.parse(actualizadoAt) : actualizadoAt.getTime()
  if (!Number.isFinite(instante)) throw new Error('Fecha de actualización inválida')
  const dias = Math.max(0, Math.floor((ahora.getTime() - instante) / DIA_MS))
  return { dias, desactualizada: dias > DIAS_TARIFA_DESACTUALIZADA }
}

export type Tarifa = {
  destinoId: string
  /** null = tarifa base de la localidad. */
  conductorId: string | null
  precio: number
  actualizadoAt: string
}

export type TarifaParaDestino = {
  destinoId: string
  tarifa: Tarifa | null
  /** true cuando se muestra la tarifa base porque el conductor no cargó la suya. */
  esReferencia: boolean
}

/** Para cada destino, la tarifa del conductor o, si no tiene, la base de la localidad (spec 8.3). */
export function resolverTarifas(
  destinoIds: readonly string[],
  propias: readonly Tarifa[],
  base: readonly Tarifa[],
): TarifaParaDestino[] {
  const propiasPorDestino = new Map(propias.map((t) => [t.destinoId, t]))
  const basePorDestino = new Map(base.filter((t) => t.conductorId === null).map((t) => [t.destinoId, t]))
  return destinoIds.map((destinoId) => {
    const propia = propiasPorDestino.get(destinoId)
    if (propia) return { destinoId, tarifa: propia, esReferencia: false }
    const referencia = basePorDestino.get(destinoId)
    return { destinoId, tarifa: referencia ?? null, esReferencia: referencia !== undefined }
  })
}
