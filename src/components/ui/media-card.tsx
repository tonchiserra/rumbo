import Image, { type StaticImageData } from 'next/image'
import type { ComponentProps, ReactNode } from 'react'
import { CardLink } from './card'
import { cn } from './cn'

/**
 * A card with a photo on top that leads somewhere ("Más formas de moverte" on the home page).
 * The photo is decorative (alt=""): the title says where the link goes. Pass `sizes` for the width
 * the card really gets, so the browser downloads the right variant. The photo zooms a little on hover.
 */
export function MediaCardLink({
  image,
  sizes,
  title,
  description,
  className,
  ...props
}: {
  /** A static import (`import road from '@/assets/photos/…'`): it brings its size and blur placeholder. */
  image: StaticImageData
  sizes: string
  title: ReactNode
  description?: ReactNode
} & Omit<ComponentProps<typeof CardLink>, 'children' | 'title'>) {
  return (
    <CardLink {...props} padding="none" className={cn('group flex h-full flex-col overflow-hidden', className)}>
      <span className="relative block aspect-[16/10] overflow-hidden bg-line/70">
        <Image
          src={image}
          alt=""
          fill
          sizes={sizes}
          placeholder="blur"
          className="object-cover transition-[scale] duration-300 ease-snappy motion-safe:group-hover:scale-[1.03]"
        />
      </span>
      <span className="flex flex-1 flex-col gap-1 p-4">
        <span className="font-display text-lg leading-snug font-semibold">{title}</span>
        {description ? <span className="text-sm text-muted">{description}</span> : null}
      </span>
    </CardLink>
  )
}
