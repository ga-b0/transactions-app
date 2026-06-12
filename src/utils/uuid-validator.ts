import { AbstractControl, ValidationErrors } from '@angular/forms'
import { UUID_REGEX } from './uuid-regex'

export function uuidValidator(control: AbstractControl): ValidationErrors | null {
  const value = ((control.value as string | null) ?? '').trim()
  if (!value) return null
  return UUID_REGEX.test(value) ? null : { invalidUuid: true }
}
