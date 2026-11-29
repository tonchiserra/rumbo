import { NOMBRE_APP } from '@/lib/config/app'

export default function Portada() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-2 p-6">
      <h1 className="text-2xl font-semibold">{NOMBRE_APP}</h1>
      <p>En construcción.</p>
    </main>
  )
}
