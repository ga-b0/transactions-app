import { TestBed } from '@angular/core/testing'
import { TransactionFiltersState } from './TransactionFiltersState'
import { FiltersSnapshot } from '../interfaces/filter-snapshot.interface'

const BASE: FiltersSnapshot = {
  status: 'COMPLETED',
  type: 'PAYMENT',
  sourceSystem: 'WALLET',
  search: 'ext-001',
  dateFrom: new Date('2024-01-01'),
  dateTo: new Date('2024-12-31'),
}

describe('TransactionFiltersState', () => {
  let service: TransactionFiltersState

  beforeEach(() => {
    TestBed.configureTestingModule({})
    service = TestBed.inject(TransactionFiltersState)
  })

  it('starts with null snapshot', () => {
    expect(service.snapshot()).toBeNull()
  })

  it('saves a snapshot', () => {
    service.save(BASE)
    expect(service.snapshot()).toEqual(BASE)
  })

  it('overwrites previous snapshot on save', () => {
    service.save(BASE)
    service.save({ ...BASE, status: 'FAILED', type: 'REFUND' })
    expect(service.snapshot()?.status).toBe('FAILED')
    expect(service.snapshot()?.type).toBe('REFUND')
  })

  it('resets to null on clear', () => {
    service.save(BASE)
    service.clear()
    expect(service.snapshot()).toBeNull()
  })

  it('clear after clear stays null', () => {
    service.clear()
    expect(service.snapshot()).toBeNull()
  })

  it('preserves all fields correctly', () => {
    service.save(BASE)
    const snap = service.snapshot()!
    expect(snap.status).toBe('COMPLETED')
    expect(snap.type).toBe('PAYMENT')
    expect(snap.sourceSystem).toBe('WALLET')
    expect(snap.search).toBe('ext-001')
    expect(snap.dateFrom).toEqual(new Date('2024-01-01'))
    expect(snap.dateTo).toEqual(new Date('2024-12-31'))
  })

  it('stores null date fields', () => {
    service.save({ ...BASE, dateFrom: null, dateTo: null })
    expect(service.snapshot()?.dateFrom).toBeNull()
    expect(service.snapshot()?.dateTo).toBeNull()
  })

  it('exposes snapshot as read-only signal (no set method)', () => {
    const snap = service.snapshot as unknown as Record<string, unknown>
    expect(typeof snap['set']).toBe('undefined')
  })
})
