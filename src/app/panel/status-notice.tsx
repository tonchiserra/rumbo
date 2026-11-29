import type { DriverStatus } from '@/lib/auth/driver'

const NOTICES = {
  pending: {
    title: 'Tu perfil está en revisión',
    text: 'Cuando la administración lo apruebe, vas a aparecer en el sitio. Mientras tanto podés completar tus datos y tus tarifas.',
  },
  suspended: {
    title: 'Tu cuenta está suspendida',
    text: 'No aparecés en el sitio y no podés hacer cambios. Hablá con la administración.',
  },
  hidden: {
    title: 'Tu perfil no está publicado',
    text: 'Por ahora no aparecés en el sitio. Hablá con la administración para publicarlo.',
  },
} as const

/** Why the driver does not show up on the public site, if that is the case (spec 8.5 and 9.4). */
export function StatusNotice({ status, visible }: { status: DriverStatus; visible: boolean }) {
  const notice = status === 'active' ? (visible ? null : NOTICES.hidden) : NOTICES[status]
  if (!notice) return null
  return (
    <div role="status" className="mt-4 rounded-2xl border border-accent/30 bg-accent/5 p-4">
      <p className="font-semibold">{notice.title}</p>
      <p className="mt-1 text-sm">{notice.text}</p>
    </div>
  )
}
