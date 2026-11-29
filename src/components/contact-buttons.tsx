import { callLink, whatsAppLink, whatsAppNumber } from '@/lib/domain/contact'

/** One-tap call and WhatsApp (spec 8.6). Works in Server and Client Components. */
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
      <a
        href={callLink(phone)}
        className="flex h-11 flex-1 items-center justify-center rounded-lg bg-accent px-4 font-medium text-white"
      >
        Llamar<span className="sr-only"> a {name}</span>
      </a>
      {number ? (
        <a
          href={whatsAppLink(number, message)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 flex-1 items-center justify-center rounded-lg border border-accent px-4 font-medium text-accent"
        >
          WhatsApp<span className="sr-only"> a {name}</span>
        </a>
      ) : null}
    </div>
  )
}
