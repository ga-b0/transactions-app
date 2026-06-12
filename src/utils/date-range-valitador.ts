import { AbstractControl, ValidationErrors } from '@angular/forms'

export function dateRangeValidator(control: AbstractControl): ValidationErrors | null {
  const from = control.get('dateFrom')?.value as Date | null
  const to = control.get('dateTo')?.value as Date | null
  return from && to && from > to ? { dateRange: true } : null
}
