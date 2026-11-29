export const LARGO_MAXIMO_SLUG = 60

/** Debe producir valores que cumplan el CHECK de la base: ^[a-z0-9]+(-[a-z0-9]+)*$ */
export function slugify(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, LARGO_MAXIMO_SLUG)
    .replace(/-+$/g, '')
}

export function slugUnico(base: string, existentes: ReadonlySet<string>): string {
  if (!existentes.has(base)) return base
  for (let n = 2; ; n++) {
    const sufijo = `-${n}`
    const candidato = `${base.slice(0, LARGO_MAXIMO_SLUG - sufijo.length).replace(/-+$/g, '')}${sufijo}`
    if (!existentes.has(candidato)) return candidato
  }
}

const FORMATO_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** Mismo formato que el CHECK de la base. Se usa para descartar URLs inválidas antes de consultar (y de crear entradas de caché). */
export function esSlugValido(texto: string): boolean {
  return texto.length <= LARGO_MAXIMO_SLUG && FORMATO_SLUG.test(texto)
}
