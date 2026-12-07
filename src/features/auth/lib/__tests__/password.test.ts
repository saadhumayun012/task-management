import { describe, expect, it } from 'vitest'

import { isStrongPassword } from '../password'

describe('isStrongPassword', () => {
  it('needs 8 characters, a capital letter and a number', () => {
    expect(isStrongPassword('Abcd1234')).toBe(true)
    expect(isStrongPassword('pÄsswort9')).toBe(true)
  })

  it('refuses short, no-capital and no-number passwords', () => {
    expect(isStrongPassword('Abc123')).toBe(false)
    expect(isStrongPassword('abcd1234')).toBe(false)
    expect(isStrongPassword('Abcdefgh')).toBe(false)
    expect(isStrongPassword('12345678')).toBe(false)
    expect(isStrongPassword('')).toBe(false)
  })
})
