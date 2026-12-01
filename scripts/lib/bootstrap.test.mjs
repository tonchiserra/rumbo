import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path) => readFileSync(new URL(`../../supabase/${path}`, import.meta.url), 'utf8')

/** The VALUES rows of the `insert into public.services` statement of a SQL file. */
function serviceRows(sql) {
  const match = /insert into public\.services \(slug, name, icon\) values\s*([\s\S]*?)(?:\s*on conflict[\s\S]*?)?;/.exec(sql)
  if (!match) throw new Error('No insert into public.services found')
  return match[1]
    .split('\n')
    .map((line) => line.trim().replace(/,$/, ''))
    .filter(Boolean)
}

describe('production bootstrap', () => {
  it('loads the same services catalog as the development seed', () => {
    const production = serviceRows(read('production/bootstrap.sql'))
    expect(production).toHaveLength(7)
    expect(production).toEqual(serviceRows(read('seed.sql')))
  })

  it('never loads people, drivers or their data', () => {
    const sql = read('production/bootstrap.sql').toLowerCase()
    for (const table of [
      'drivers',
      'driver_services',
      'profiles',
      'fares',
      'duty_shifts',
      'shared_rides',
      'availabilities',
      'invitations',
      'carpools',
      'ride_requests',
      'driver_ratings',
    ]) {
      expect(sql).not.toContain(`insert into public.${table}`)
    }
    expect(sql).not.toContain('auth.users')
  })

  it('promotes the first admin only when exactly one user exists', () => {
    const sql = read('production/first-admin.sql')
    expect(sql).toContain('if v_users <> 1 then')
    expect(sql).toContain("update public.profiles set role = 'admin'")
  })
})
