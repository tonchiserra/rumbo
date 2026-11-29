/** Text of a field: '' when it is missing or is a file. */
export function formText(form: FormData, name: string): string {
  const value = form.get(name)
  return typeof value === 'string' ? value : ''
}

/** A checkbox without a `value` attribute sends "on" when it is checked and nothing when it is not. */
export function formChecked(form: FormData, name: string): boolean {
  return form.get(name) === 'on'
}

/** Every text value of a repeated field (checkboxes with the same name). */
export function formTexts(form: FormData, name: string): string[] {
  return form.getAll(name).filter((value): value is string => typeof value === 'string')
}
