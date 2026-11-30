import { ButtonAnchor } from '@/components/ui/button'
import { IconAnchor, type IconButtonVariant } from '@/components/ui/icon-button'
import { callLink, whatsAppLink, whatsAppNumber } from '@/lib/domain/contact'

/**
 * One-tap call and WhatsApp (spec 8.6). WhatsApp is the main action when there is a number;
 * otherwise calling is. Default button height (48 px), like the other actions in cards ("Reservar").
 * Works in Server and Client Components.
 */
export function ContactButtons({
  name,
  phone,
  whatsapp,
  message,
}: {
  name: string
  phone: string
  whatsapp: string | null
  message: string
}) {
  const number = whatsAppNumber({ phone, whatsapp })
  return (
    <div className="flex gap-2">
      {number ? (
        <ButtonAnchor
          href={whatsAppLink(number, message)}
          target="_blank"
          rel="noopener noreferrer"
          icon="whatsapp"
          className="flex-[2]"
        >
          WhatsApp<span className="sr-only"> a {name}</span>
        </ButtonAnchor>
      ) : null}
      <ButtonAnchor href={callLink(phone)} icon="phone" variant={number ? 'dark' : 'primary'} className="flex-1">
        Llamar<span className="sr-only"> a {name}</span>
      </ButtonAnchor>
    </div>
  )
}

const ICON_TONES = {
  strong: ['primary', 'dark'],
  quiet: ['soft', 'neutral'],
  raised: ['secondary', 'secondary'],
} as const satisfies Record<string, readonly [IconButtonVariant, IconButtonVariant]>

/**
 * The compact form for lists where every row has a driver (the duty shift calendar): WhatsApp and
 * call as round icon-only buttons. `tone`: `strong` (orange and dark) for the row that matters now,
 * `quiet` (tinted) for the rest, `raised` (white) on a colored card. The accessible names say who you contact.
 */
export function ContactIconButtons({
  name,
  phone,
  whatsapp,
  message,
  tone = 'quiet',
}: {
  name: string
  phone: string
  whatsapp: string | null
  message: string
  tone?: keyof typeof ICON_TONES
}) {
  const number = whatsAppNumber({ phone, whatsapp })
  const [whatsAppVariant, callVariant] = ICON_TONES[tone]
  return (
    <div className="flex shrink-0 gap-2">
      {number ? (
        <IconAnchor
          href={whatsAppLink(number, message)}
          target="_blank"
          rel="noopener noreferrer"
          icon="whatsapp"
          label={`WhatsApp a ${name}`}
          variant={whatsAppVariant}
        />
      ) : null}
      <IconAnchor href={callLink(phone)} icon="phone" label={`Llamar a ${name}`} variant={callVariant} />
    </div>
  )
}
