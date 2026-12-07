/**
 * What a new password needs. Shared: the forms show these as a live
 * checklist, and the server checks them again (see auth config), so a
 * weak password can't slip in by skipping the form.
 */
export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (value: string) => value.length >= 8 },
  { id: 'capital', label: 'A capital letter', test: (value: string) => /\p{Lu}/u.test(value) },
  { id: 'number', label: 'A number', test: (value: string) => /\d/.test(value) },
] as const

export const PASSWORD_HINT = 'Use at least 8 characters, with a capital letter and a number.'

export const isStrongPassword = (value: string) => PASSWORD_RULES.every((rule) => rule.test(value))
