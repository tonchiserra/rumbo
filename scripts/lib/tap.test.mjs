import { describe, expect, it } from 'vitest'
import { analizarTap, extraerLineasTap, verificarAislamiento } from './tap.mjs'

describe('analizarTap', () => {
  it('da ok cuando pasan todos los tests del plan', () => {
    const resumen = analizarTap(['1..2', 'ok 1 - uno', 'ok 2 - dos'])
    expect(resumen).toEqual({ plan: 2, pasaron: 2, fallaron: [], diagnosticos: [], ok: true })
  })

  it('junta los tests que fallan con su número y descripción', () => {
    const resumen = analizarTap(['1..2', 'ok 1 - uno', 'not ok 2 - dos', '# Failed test 2: "dos"'])
    expect(resumen.ok).toBe(false)
    expect(resumen.fallaron).toEqual([{ numero: 2, descripcion: 'dos' }])
    expect(resumen.diagnosticos).toEqual(['# Failed test 2: "dos"'])
  })

  it('no da ok si corrieron menos tests que los planeados', () => {
    const resumen = analizarTap(['1..3', 'ok 1 - uno', 'ok 2 - dos', '# Looks like you planned 3 tests but ran 2'])
    expect(resumen.ok).toBe(false)
    expect(resumen.pasaron).toBe(2)
  })

  it('no da ok si no hay plan', () => {
    expect(analizarTap(['ok 1 - uno']).ok).toBe(false)
  })

  it('acepta tests sin descripción', () => {
    expect(analizarTap(['1..1', 'ok 1']).ok).toBe(true)
  })

  it('ignora líneas que no son TAP', () => {
    expect(analizarTap(['1..1', '{"role":"anon"}', 'ok 1 - uno']).ok).toBe(true)
  })
})

describe('extraerLineasTap', () => {
  it('toma los textos de todas las filas de todos los resultados y separa las líneas', () => {
    const resultados = [
      { rows: [] },
      { rows: [{ plan: '1..2' }] },
      { rows: [{ is: 'ok 1 - uno' }] },
      { rows: [{ set_config: '{"role":"anon"}' }] },
      { rows: [{ results_eq: 'not ok 2 - dos\n# Failed test 2' }] },
      { rows: [{ finish: '# Looks like you failed 1 test of 2' }] },
    ]
    expect(extraerLineasTap(resultados)).toEqual([
      '1..2',
      'ok 1 - uno',
      '{"role":"anon"}',
      'not ok 2 - dos',
      '# Failed test 2',
      '# Looks like you failed 1 test of 2',
    ])
  })

  it('acepta un único resultado (archivo con una sola sentencia)', () => {
    expect(extraerLineasTap({ rows: [{ plan: '1..0' }] })).toEqual(['1..0'])
  })

  it('ignora valores que no son texto', () => {
    expect(extraerLineasTap([{ rows: [{ n: 3, nada: null }] }])).toEqual([])
  })
})

describe('verificarAislamiento', () => {
  it('acepta un archivo que empieza con begin y termina con rollback', () => {
    expect(verificarAislamiento('begin;\nselect 1;\nrollback;\n')).toBeNull()
  })

  it('ignora comentarios y mayúsculas', () => {
    expect(verificarAislamiento('-- comentario\nBEGIN;\nselect 1;\nROLLBACK;')).toBeNull()
  })

  it('rechaza un archivo sin begin', () => {
    expect(verificarAislamiento('select 1;\nrollback;')).toMatch(/begin/)
  })

  it('rechaza un archivo sin rollback al final', () => {
    expect(verificarAislamiento('begin;\nselect 1;')).toMatch(/rollback/)
  })

  it('rechaza un archivo con commit', () => {
    expect(verificarAislamiento('begin;\ncommit;\nbegin;\nrollback;')).toMatch(/commit/)
  })
})
