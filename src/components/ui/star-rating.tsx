import { Icon } from '@/components/icon'
import { MAX_STARS, ratingLabel, scoreText, starFillPercent } from '@/lib/domain/ratings'
import { cn } from './cn'

const STARS = Array.from({ length: MAX_STARS }, (_, index) => index)

/**
 * Five stars filled up to the average (partial stars included), the score ("4,8") and, if given,
 * the count in parentheses. One image for screen readers: "4,8 de 5 estrellas, 8 calificaciones".
 * Read-only; there is no way to rate yet (stage 2).
 */
export function StarRating({ average, count, className }: { average: number; count?: number; className?: string }) {
  const empty = 100 - starFillPercent(average)
  return (
    <span role="img" aria-label={ratingLabel(average, count)} className={cn('inline-flex items-center gap-1.5 text-sm', className)}>
      <span aria-hidden="true" className="relative inline-flex">
        <span className="flex gap-0.5 text-line">
          {STARS.map((star) => (
            <Icon key={star} name="star" filled className="size-4" />
          ))}
        </span>
        <span className="absolute inset-0 flex gap-0.5 text-amber-400" style={{ clipPath: `inset(0 ${empty}% 0 0)` }}>
          {STARS.map((star) => (
            <Icon key={star} name="star" filled className="size-4" />
          ))}
        </span>
      </span>
      <span aria-hidden="true" className="font-semibold tabular-nums">
        {scoreText(average)}
      </span>
      {count === undefined ? null : (
        <span aria-hidden="true" className="text-muted tabular-nums">
          ({count})
        </span>
      )}
    </span>
  )
}
