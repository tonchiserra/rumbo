import { linkLlamada, linkWhatsApp, numeroWhatsApp } from '@/lib/dominio/contacto'

/** Llamar y WhatsApp con un toque (spec 8.6). Sirve en Server y en Client Components. */
export function BotonesContacto({
  nombre,
  telefono,
  whatsapp,
  mensaje,
}: {
  nombre: string
  telefono: string
  whatsapp: string | null
  mensaje: string
}) {
  const numero = numeroWhatsApp({ telefono, whatsapp })
  return (
    <div className="flex gap-2">
      <a
        href={linkLlamada(telefono)}
        className="flex h-11 flex-1 items-center justify-center rounded-lg bg-acento px-4 font-medium text-white"
      >
        Llamar<span className="sr-only"> a {nombre}</span>
      </a>
      {numero ? (
        <a
          href={linkWhatsApp(numero, mensaje)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 flex-1 items-center justify-center rounded-lg border border-acento px-4 font-medium text-acento"
        >
          WhatsApp<span className="sr-only"> a {nombre}</span>
        </a>
      ) : null}
    </div>
  )
}
