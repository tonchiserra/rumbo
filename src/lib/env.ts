import { z } from 'zod'

const esquemaEnvPublico = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
})

export type EnvPublico = z.infer<typeof esquemaEnvPublico>

export function leerEnvPublico(fuente: Record<string, string | undefined>): EnvPublico {
  const resultado = esquemaEnvPublico.safeParse(fuente)
  if (!resultado.success) {
    const variables = resultado.error.issues.map((issue) => issue.path.join('.')).join(', ')
    throw new Error(`Variables de entorno inválidas o faltantes: ${variables}`)
  }
  return resultado.data
}

/**
 * Se lee de forma diferida (no al importar) para no romper el build si faltan variables.
 * Los accesos a process.env.NEXT_PUBLIC_* deben ser literales para que Next los incruste en el cliente.
 */
export function envPublico(): EnvPublico {
  return leerEnvPublico({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  })
}
