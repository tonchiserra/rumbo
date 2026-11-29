/** Bloque de carga. Darle el mismo tamaño que el contenido que reemplaza (evita saltos de layout). */
export function Esqueleto({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-black/5 ${className}`} />
}
