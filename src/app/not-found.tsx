import Link from 'next/link'

export default function GlobalNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-6">
      <h1 className="text-xl font-semibold">No encontramos esta página</h1>
      <p className="mt-2">Revisá el enlace o volvé al inicio.</p>
      <Link href="/" className="mt-4 underline font-semibold text-accent-ink">
        Volver al inicio
      </Link>
    </main>
  )
}
