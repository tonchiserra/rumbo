import { buttonStyles, type ButtonVariant } from '@/components/ui/button'

export type Tone = 'primary' | 'neutral' | 'danger'

/** Admin tones on top of the UI kit button (src/components/ui/button.tsx). */
export const TONE_VARIANT: Record<Tone, ButtonVariant> = { primary: 'primary', neutral: 'secondary', danger: 'danger' }

/** Classes of a small UI kit button in an admin tone, for elements that are not a <Button>. */
export function buttonClass(tone: Tone): string {
  return buttonStyles({ variant: TONE_VARIANT[tone], size: 'sm' })
}
