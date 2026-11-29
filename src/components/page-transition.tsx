import { ViewTransition } from 'react'

/** Tipos para <Link transitionTypes>. Solo para navegación jerárquica: lista → detalle (adelante) y vuelta (atrás). */
export const HACIA_ADELANTE = ['nav-forward']
export const HACIA_ATRAS = ['nav-back']

/**
 * Deslizamiento direccional entre páginas (spec 10.2). Va en cada page.tsx, nunca en un layout:
 * los layouts persisten entre navegaciones y ahí enter/exit no se disparan.
 * Sin tipo (navegación lateral entre secciones) no anima: default="none".
 */
export function TransicionPagina({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition
      enter={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }}
      exit={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }}
      default="none"
    >
      <div>{children}</div>
    </ViewTransition>
  )
}
