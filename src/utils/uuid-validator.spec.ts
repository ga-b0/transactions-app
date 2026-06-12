import { FormControl } from '@angular/forms'
import { uuidValidator } from './uuid-validator'

describe('uuidValidator', () => {
  const valid = (value: string) =>
    uuidValidator(new FormControl(value))

  it('returns null for empty string', () => {
    expect(valid('')).toBeNull()
  })

  it('returns null for whitespace-only input', () => {
    expect(valid('   ')).toBeNull()
  })

  it('returns null for a valid UUID', () => {
    expect(valid('550e8400-e29b-41d4-a716-446655440000')).toBeNull()
  })

  it('returns null for a valid UUID with uppercase letters', () => {
    expect(valid('550E8400-E29B-41D4-A716-446655440000')).toBeNull()
  })

  it('returns { invalidUuid: true } for a non-UUID string', () => {
    expect(valid('not-a-uuid')).toEqual({ invalidUuid: true })
  })

  it('returns { invalidUuid: true } for a UUID missing one segment', () => {
    expect(valid('550e8400-e29b-41d4-a716')).toEqual({ invalidUuid: true })
  })

  it('returns { invalidUuid: true } for a UUID with wrong segment lengths', () => {
    expect(valid('550e8400-e29b-41d4-a716-4466554400')).toEqual({ invalidUuid: true })
  })
})
