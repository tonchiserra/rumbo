import { fechaLarga, horaCorta } from './formato'
import { esCelularAR } from './telefono'

export function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? ''
}

export function linkLlamada(e164: string): string {
  return `tel:${e164}`
}

export function linkWhatsApp(e164: string, mensaje: string): string {
  return `https://wa.me/${e164.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`
}

export function mensajeContacto({ nombreConductor, nombreApp }: { nombreConductor: string; nombreApp: string }): string {
  return `Hola ${primerNombre(nombreConductor)}, te escribo desde ${nombreApp}. Necesito un remis.`
}

export function mensajeReservaViaje({
  nombreConductor,
  destino,
  saleAt,
  lugares,
  zonaHoraria,
}: {
  nombreConductor: string
  destino: string
  saleAt: Date
  lugares: number
  zonaHoraria: string
}): string {
  const textoLugares = lugares === 1 ? '1 lugar' : `${lugares} lugares`
  return (
    `Hola ${primerNombre(nombreConductor)}, quiero reservar ${textoLugares} para el viaje a ${destino} ` +
    `del ${fechaLarga(saleAt, zonaHoraria)} a las ${horaCorta(saleAt, zonaHoraria)}.`
  )
}

/** Número para WhatsApp: el cargado o, si no hay, el teléfono cuando es celular. Un fijo no tiene WhatsApp. */
export function numeroWhatsApp({ telefono, whatsapp }: { telefono: string; whatsapp: string | null }): string | null {
  if (whatsapp) return whatsapp
  return esCelularAR(telefono) ? telefono : null
}
