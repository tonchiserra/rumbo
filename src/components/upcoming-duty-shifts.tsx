'use client'

import { useEffect, useState } from 'react'
import { EmptyState } from '@/components/ui/empty-state'
import { periodLabel, type UpcomingDutyShift } from '@/lib/domain/duty-shifts'
import { capitalize, longDate, shortTime } from '@/lib/domain/format'

const MAX_ITEMS = 5

/**
 * The list comes from a cache renewed every hour: on mount, the duty shifts that already ended are dropped.
 * The time is read in a timer (not during render nor with a synchronous setState in the effect).
 */
export function UpcomingDutyShifts({ shifts, timeZone }: { shifts: UpcomingDutyShift[]; timeZone: string }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const timer = setTimeout(() => setNow(Date.now()), 0)
    return () => clearTimeout(timer)
  }, [])

  const current = (now === null ? shifts : shifts.filter((s) => Date.parse(s.end) > now)).slice(0, MAX_ITEMS)
  if (current.length === 0) return <EmptyState title="No tiene guardias cargadas en los próximos días" />

  return (
    <ul className="flex flex-col gap-2">
      {current.map((shift) => (
        <li key={`${shift.date}-${shift.period}`} className="rounded-2xl bg-surface shadow-row px-4 py-3">
          <p className="font-medium">{capitalize(longDate(new Date(shift.start), timeZone))}</p>
          <p className="text-sm text-muted">
            Turno {periodLabel(shift.period).toLowerCase()}, de {shortTime(new Date(shift.start), timeZone)} a{' '}
            {shortTime(new Date(shift.end), timeZone)}
          </p>
        </li>
      ))}
    </ul>
  )
}
