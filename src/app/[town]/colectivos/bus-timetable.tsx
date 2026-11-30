'use client'

import { useState } from 'react'
import { cardStyles } from '@/components/ui/card'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { type BusConnection, SERVICE_DAY_LABELS, SERVICE_DAYS, type ServiceDay } from '@/lib/domain/bus-schedules'
import { DepartureRow } from './departure-row'

/**
 * The full timetable of one direction, by day type. It opens on today's type, where the
 * departures that already left are muted; the others are the plain list.
 */
export function BusTimetable({
  timetables,
  today,
  nowMinutes,
}: {
  timetables: Record<ServiceDay, BusConnection[]>
  today: ServiceDay
  nowMinutes: number
}) {
  const [day, setDay] = useState<ServiceDay>(today)
  const list = timetables[day]
  return (
    <div className="flex flex-col gap-3">
      <SegmentedControl
        label="Tipo de día"
        name="dia"
        value={day}
        onChange={setDay}
        options={SERVICE_DAYS.map((value) => ({ value, label: value === 'sunday' ? 'Domingos' : SERVICE_DAY_LABELS[value] }))}
      />
      {day === 'sunday' ? <p className="px-1 text-xs text-muted">Los feriados tienen el horario de los domingos.</p> : null}
      {list.length === 0 ? (
        <p className="rounded-3xl bg-surface px-5 py-6 text-center text-sm text-muted shadow-row">No hay salidas este tipo de día.</p>
      ) : (
        <ul key={day} className={cardStyles({ padding: 'none', elevation: 'row', className: 'divide-y divide-line motion-safe:animate-rise' })}>
          {list.map((departure) => (
            <DepartureRow key={departure.id} departure={departure} gone={day === today && departure.from.minutes < nowMinutes} />
          ))}
        </ul>
      )}
    </div>
  )
}
