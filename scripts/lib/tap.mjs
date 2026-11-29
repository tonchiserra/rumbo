// Lee la salida de pgTAP (texto TAP) que devuelven los SELECT de cada archivo de test.

const PLAN = /^1\.\.(\d+)$/
const PRUEBA = /^(not )?ok (\d+)(?: - (.*))?$/

/**
 * @param {string[]} lineas
 * @returns {{ plan: number | null, pasaron: number, fallaron: { numero: number, descripcion: string }[], diagnosticos: string[], ok: boolean }}
 */
export function analizarTap(lineas) {
  let plan = null
  let pasaron = 0
  const fallaron = []
  const diagnosticos = []

  for (const linea of lineas) {
    const coincidePlan = PLAN.exec(linea)
    if (coincidePlan) {
      plan = Number(coincidePlan[1])
      continue
    }
    const coincidePrueba = PRUEBA.exec(linea)
    if (coincidePrueba) {
      if (coincidePrueba[1]) {
        fallaron.push({ numero: Number(coincidePrueba[2]), descripcion: coincidePrueba[3] ?? '' })
      } else {
        pasaron++
      }
      continue
    }
    if (linea.startsWith('#')) diagnosticos.push(linea)
  }

  return { plan, pasaron, fallaron, diagnosticos, ok: plan !== null && fallaron.length === 0 && pasaron === plan }
}

/**
 * `pg` devuelve un arreglo de resultados si la consulta tiene varias sentencias, o uno solo si tiene una.
 * @param {{ rows: Record<string, unknown>[] } | { rows: Record<string, unknown>[] }[]} resultados
 * @returns {string[]}
 */
export function extraerLineasTap(resultados) {
  const lista = Array.isArray(resultados) ? resultados : [resultados]
  const lineas = []
  for (const resultado of lista) {
    for (const fila of resultado.rows ?? []) {
      for (const valor of Object.values(fila)) {
        if (typeof valor === 'string') lineas.push(...valor.split('\n'))
      }
    }
  }
  return lineas
}

/**
 * Los tests vacían tablas: solo se corren si están envueltos en una transacción que se revierte.
 * @param {string} sql
 * @returns {string | null} el problema encontrado, o null si el archivo es seguro
 */
export function verificarAislamiento(sql) {
  const limpio = sql.replace(/--.*$/gm, '').trim().toLowerCase()
  if (!limpio.startsWith('begin;')) return 'el archivo debe empezar con "begin;"'
  if (!limpio.endsWith('rollback;')) return 'el archivo debe terminar con "rollback;"'
  if (/\bcommit\b/.test(limpio)) return 'el archivo no puede tener "commit"'
  return null
}
