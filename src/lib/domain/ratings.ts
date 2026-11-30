const SCORE = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export const MAX_STARS = 5

/** "4,8": the average with one decimal, as it is written in Argentina. */
export function scoreText(average: number): string {
  return SCORE.format(average)
}

/** "1 calificación", "8 calificaciones". */
export function ratingCountText(count: number): string {
  return count === 1 ? '1 calificación' : `${count} calificaciones`
}

/** What a screen reader hears for the stars: "4,8 de 5 estrellas, 8 calificaciones". */
export function ratingLabel(average: number, count?: number): string {
  const stars = `${scoreText(average)} de ${MAX_STARS} estrellas`
  return count === undefined ? stars : `${stars}, ${ratingCountText(count)}`
}

/** How much of the five stars is filled, from 0 to 100 (the average is clamped to 0–5). */
export function starFillPercent(average: number): number {
  return (Math.min(Math.max(average, 0), MAX_STARS) / MAX_STARS) * 100
}
