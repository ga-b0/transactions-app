import { FormControl, FormGroup } from '@angular/forms'
import { dateRangeValidator } from './date-range-valitador'

function makeGroup(dateFrom: Date | null, dateTo: Date | null) {
  return new FormGroup(
    {
      dateFrom: new FormControl(dateFrom),
      dateTo: new FormControl(dateTo),
    },
    { validators: dateRangeValidator },
  )
}

describe('dateRangeValidator', () => {
  it('returns null when both dates are null', () => {
    expect(makeGroup(null, null).errors).toBeNull()
  })

  it('returns null when only dateFrom is set', () => {
    expect(makeGroup(new Date('2024-01-01'), null).errors).toBeNull()
  })

  it('returns null when only dateTo is set', () => {
    expect(makeGroup(null, new Date('2024-01-01')).errors).toBeNull()
  })

  it('returns null when dateFrom equals dateTo', () => {
    const d = new Date('2024-06-15')
    expect(makeGroup(d, d).errors).toBeNull()
  })

  it('returns null when dateFrom is before dateTo', () => {
    expect(
      makeGroup(new Date('2024-01-01'), new Date('2024-12-31')).errors,
    ).toBeNull()
  })

  it('returns { dateRange: true } when dateFrom is after dateTo', () => {
    expect(
      makeGroup(new Date('2024-12-31'), new Date('2024-01-01')).errors,
    ).toEqual({ dateRange: true })
  })
})
