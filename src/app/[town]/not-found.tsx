import Link from 'next/link'

export default function TownNotFound() {
  return (
    <section className="py-10">
      <h1 className="text-xl font-semibold">No encontramos esta página</h1>
      <p className="mt-2">Puede que el enlace esté mal o que ese conductor ya no figure en el directorio.</p>
      <Link href="/" className="mt-4 inline-block underline font-semibold text-accent-ink">
        Volver al inicio
      </Link>
    </section>
  )
}
