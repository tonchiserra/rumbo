import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { expect, test, type Page } from '@playwright/test'
import type { Database } from '../src/lib/supabase/database.types'
import { signIn, TEST_USER_EMAILS, testUserPassword } from './support/session'

// Ana Pérez (ana@test.local, seed) edits her profile and photo in /panel/perfil (spec 8.5 and 12),
// and the public profile shows the change. Serial: the tests share Ana's row. They read and clean up
// with Ana's own session (RLS and the Storage policies allow her folder), and afterAll puts back her
// bio and photo, so no uploaded photo stays behind in the bucket (the seed does not empty Storage).
test.describe.configure({ mode: 'serial' })

const PUBLIC_PROFILE = '/totoras/conductores/ana-perez'
const BUCKET = 'driver-photos'
const PICKER = /^(Subir una foto|Cambiar la foto)$/

type AnaState = { driverId: string; bio: string | null; photoPath: string | null; files: string[] }

let supabase: SupabaseClient<Database>
let userId: string
let before: AnaState

async function readAna(): Promise<AnaState> {
  const { data, error } = await supabase.from('drivers').select('id, bio, photo_path').eq('user_id', userId).single()
  if (error) throw new Error(`Could not read Ana's driver: ${error.message}`)
  const listed = await supabase.storage.from(BUCKET).list(data.id)
  if (listed.error) throw new Error(`Could not list Ana's photos: ${listed.error.message}`)
  return { driverId: data.id, bio: data.bio, photoPath: data.photo_path, files: listed.data.map((file) => `${data.id}/${file.name}`) }
}

/**
 * Opens Ana's public profile until `check` passes. Measured with next 16.4.6 (`next start`): right
 * after a Server Action calls updateTag, the first request to the prerendered profile can still be
 * rendered with the old data (Next regenerates it in the background and the next request is fresh),
 * so a single visit would make these tests flaky.
 */
async function expectOnPublicProfile(page: Page, check: () => Promise<void>) {
  await expect(async () => {
    await page.goto(PUBLIC_PROFILE)
    await check()
  }).toPass({ timeout: 20_000 })
}

/** A landscape PNG drawn in the browser: the upload has to crop it to a square and shrink it. */
async function landscapePng(page: Page, color: string): Promise<Buffer> {
  const base64 = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 800
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No canvas')
    context.fillStyle = fill
    context.fillRect(0, 0, 1200, 800)
    context.fillStyle = '#ffffff'
    context.fillRect(500, 300, 200, 200)
    return canvas.toDataURL('image/png').split(',')[1] ?? ''
  }, color)
  return Buffer.from(base64, 'base64')
}

test.beforeAll(async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for the E2E')
  supabase = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await supabase.auth.signInWithPassword({ email: TEST_USER_EMAILS.ana, password: testUserPassword() })
  if (error) throw new Error(`Could not sign in ${TEST_USER_EMAILS.ana}: ${error.message}`)
  userId = data.user.id
  before = await readAna()
})

test.afterAll(async () => {
  if (!before) return
  const now = await readAna()
  const uploaded = now.files.filter((file) => !before.files.includes(file))
  if (uploaded.length > 0) {
    const removed = await supabase.storage.from(BUCKET).remove(uploaded)
    if (removed.error) throw new Error(`Could not delete the test photos: ${removed.error.message}`)
  }
  // Replacing the photo deletes the previous one: only point back to it if it is still there.
  const photoPath = before.photoPath && now.files.includes(before.photoPath) ? before.photoPath : null
  if (now.bio !== before.bio || now.photoPath !== photoPath) {
    const { error } = await supabase.from('drivers').update({ bio: before.bio, photo_path: photoPath }).eq('id', now.driverId)
    if (error) throw new Error(`Could not restore Ana's profile: ${error.message}`)
  }
  // Local scope: a global sign-out would end Ana's sessions in the other tests too.
  await supabase.auth.signOut({ scope: 'local' })
})

test.beforeEach(async ({ page }) => {
  await signIn(page, 'ana')
})

test('the data saved in the profile shows on the public profile', async ({ page }) => {
  await page.goto('/panel/perfil')
  const bioField = page.getByLabel('Presentación (opcional)')
  const original = await bioField.inputValue()
  const bio = `Viajes en el pueblo y a Rosario (${Date.now().toString(36)}).`

  await bioField.fill(bio)
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Guardamos tus datos.')).toBeVisible()
  await expect(page.getByLabel('Presentación (opcional)')).toHaveValue(bio)

  await expectOnPublicProfile(page, () => expect(page.getByText(bio)).toBeVisible({ timeout: 5_000 }))

  // Back to how it was, through the same form (it also invalidates the public cache).
  await page.goto('/panel/perfil')
  await page.getByLabel('Presentación (opcional)').fill(original)
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Guardamos tus datos.')).toBeVisible()
  await expectOnPublicProfile(page, async () => {
    await expect(page.getByRole('heading', { level: 1, name: 'Ana Pérez' })).toBeVisible({ timeout: 5_000 })
    await expect(page.getByText(bio)).toHaveCount(0)
  })
})

test('a validation error keeps what the driver typed', async ({ page }) => {
  await page.goto('/panel/perfil')
  await page.getByLabel('Presentación (opcional)').fill('Texto que no se tiene que perder.')
  await page.getByLabel('Teléfono', { exact: true }).fill('123')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Revisá los datos marcados.')).toBeVisible()
  await expect(page.getByLabel('Teléfono', { exact: true })).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByLabel('Presentación (opcional)')).toHaveValue('Texto que no se tiene que perder.')
  expect((await readAna()).bio).toBe(before.bio)
})

test('a photo is shrunk in the browser, shows on the public profile and replaces the previous one', async ({ page }) => {
  await page.goto('/panel/perfil')
  const section = page.getByRole('region', { name: 'Foto' })
  await section.getByLabel(PICKER).setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: await landscapePng(page, '#0b7285') })
  await expect(section.getByText('Listo, actualizamos tu foto.')).toBeVisible()
  await expect(section.getByLabel('Cambiar la foto')).toBeVisible()

  const first = (await readAna()).photoPath
  expect(first).toMatch(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/)

  const photo = page.locator(`img[src$="/${BUCKET}/${first}"]`)
  await expectOnPublicProfile(page, () => expect(photo).toBeVisible({ timeout: 5_000 }))
  // Cropped to a square and shrunk to 512 px (spec 12).
  await expect
    .poll(() => photo.evaluate((image: HTMLImageElement) => `${image.naturalWidth}x${image.naturalHeight}`))
    .toBe('512x512')

  await page.goto('/panel/perfil')
  await section.getByLabel('Cambiar la foto').setInputFiles({ name: 'otra.png', mimeType: 'image/png', buffer: await landscapePng(page, '#c2255c') })
  await expect(section.getByText('Listo, actualizamos tu foto.')).toBeVisible()

  const now = await readAna()
  expect(now.photoPath).not.toBe(first)
  expect(now.files).toContain(now.photoPath)
  expect(now.files).not.toContain(first)
})

test('a file that is not a photo is rejected without uploading anything', async ({ page }) => {
  await page.goto('/panel/perfil')
  const previous = await readAna()
  const section = page.getByRole('region', { name: 'Foto' })
  await section.getByLabel(PICKER).setInputFiles({ name: 'tarifas.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n') })
  await expect(section.getByText('Elegí una foto en JPG, PNG o WebP.')).toBeVisible()
  expect(await readAna()).toEqual(previous)
})
