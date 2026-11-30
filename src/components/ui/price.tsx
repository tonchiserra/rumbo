import { formatPrice } from '@/lib/domain/format'
import { cn } from './cn'

const SIZES = { sm: 'text-base', md: 'text-lg', lg: 'text-2xl' } as const

/** A price in pesos ("$ 48.000"), in the display face. `suffix` for "por persona". */
export function Price({
  pesos,
  size = 'md',
  suffix,
  className,
}: {
  pesos: number
  size?: keyof typeof SIZES
  suffix?: string
  className?: string
}) {
  return (
    <span className={cn('whitespace-nowrap', className)}>
      <span className={cn('font-display font-bold', SIZES[size])}>{formatPrice(pesos)}</span>
      {suffix ? <span className="text-sm text-muted"> {suffix}</span> : null}
    </span>
  )
}
