import { TestBed } from '@angular/core/testing'
import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing'
import { signal } from '@angular/core'
import { TransactionsService } from './Transactions'
import { TransactionFilters } from '../interfaces/transactions-filters.interface'

const BASE_FILTERS: TransactionFilters = {
  status: '',
  type: '',
  sourceSystem: '',
  search: '',
  dateFrom: null,
  dateTo: null,
  limit: 10,
  offset: 0,
}

describe('TransactionsService', () => {
  let service: TransactionsService
  let httpMock: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
    service = TestBed.inject(TransactionsService)
    httpMock = TestBed.inject(HttpTestingController)
  })

  afterEach(() => httpMock.verify())

  describe('getTransactionsCount', () => {
    it('parses total from content-range header', () => {
      let result = -1
      service.getTransactionsCount(BASE_FILTERS).subscribe((n) => (result = n))
      const req = httpMock.expectOne((r) => r.url.includes('/rest/v1/transactions'))
      expect(req.request.method).toBe('HEAD')
      req.flush(null, { headers: { 'content-range': '0-9/42' } })
      expect(result).toBe(42)
    })

    it('returns 0 when content-range header is absent', () => {
      let result = -1
      service.getTransactionsCount(BASE_FILTERS).subscribe((n) => (result = n))
      const req = httpMock.expectOne((r) => r.url.includes('/rest/v1/transactions'))
      req.flush(null)
      expect(result).toBe(0)
    })

    it('returns 0 when total part of content-range is NaN', () => {
      let result = -1
      service.getTransactionsCount(BASE_FILTERS).subscribe((n) => (result = n))
      const req = httpMock.expectOne((r) => r.url.includes('/rest/v1/transactions'))
      req.flush(null, { headers: { 'content-range': '0-9/abc' } })
      expect(result).toBe(0)
    })

    it('returns 0 on HTTP error', () => {
      let result = -1
      service.getTransactionsCount(BASE_FILTERS).subscribe((n) => (result = n))
      const req = httpMock.expectOne((r) => r.url.includes('/rest/v1/transactions'))
      req.error(new ProgressEvent('network'))
      expect(result).toBe(0)
    })

    it('sends apikey header', () => {
      service.getTransactionsCount(BASE_FILTERS).subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('/rest/v1/transactions'))
      expect(req.request.headers.get('apikey')).toBeTruthy()
      req.flush(null, { headers: { 'content-range': '0-0/0' } })
    })

    it('sends Prefer: count=exact header', () => {
      service.getTransactionsCount(BASE_FILTERS).subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('/rest/v1/transactions'))
      expect(req.request.headers.get('Prefer')).toBe('count=exact')
      req.flush(null, { headers: { 'content-range': '0-0/0' } })
    })
  })

  describe('filter query construction (via getTransactionsCount URL)', () => {
    function flush(req: ReturnType<HttpTestingController['expectOne']>) {
      req.flush(null, { headers: { 'content-range': '0-0/0' } })
    }

    it('appends status filter', () => {
      service.getTransactionsCount({ ...BASE_FILTERS, status: 'PENDING' }).subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('status=eq.PENDING'))
      flush(req)
    })

    it('appends type filter', () => {
      service.getTransactionsCount({ ...BASE_FILTERS, type: 'PAYMENT' }).subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('type=eq.PAYMENT'))
      flush(req)
    })

    it('appends source_system filter', () => {
      service.getTransactionsCount({ ...BASE_FILTERS, sourceSystem: 'WALLET' }).subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('source_system=eq.WALLET'))
      flush(req)
    })

    it('appends dateFrom as ISO date (gte)', () => {
      service
        .getTransactionsCount({ ...BASE_FILTERS, dateFrom: new Date('2024-06-01') })
        .subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('received_at=gte.2024-06-01'))
      flush(req)
    })

    it('appends dateTo as ISO date (lte)', () => {
      service.getTransactionsCount({ ...BASE_FILTERS, dateTo: new Date('2024-06-30') }).subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('received_at=lte.2024-06-30'))
      flush(req)
    })

    it('appends external_id with eq operator for search', () => {
      service
        .getTransactionsCount({ ...BASE_FILTERS, search: 'e9f0a1b2-c3d4-5678-2345-789012345678' })
        .subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('external_id=eq.'))
      expect(req.request.url).toContain('external_id=eq.e9f0a1b2-c3d4-5678-2345-789012345678')
      flush(req)
    })

    it('omits search filter when search is not a valid UUID', () => {
      service.getTransactionsCount({ ...BASE_FILTERS, search: 'e9f' }).subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('/rest/v1/transactions'))
      expect(req.request.url).not.toContain('external_id')
      flush(req)
    })

    it('omits empty filter params', () => {
      service.getTransactionsCount(BASE_FILTERS).subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('/rest/v1/transactions'))
      expect(req.request.url).not.toContain('status=')
      expect(req.request.url).not.toContain('type=')
      expect(req.request.url).not.toContain('source_system=')
      flush(req)
    })

    it('combines multiple filters', () => {
      service
        .getTransactionsCount({ ...BASE_FILTERS, status: 'FAILED', type: 'REFUND' })
        .subscribe()
      const req = httpMock.expectOne(
        (r) => r.url.includes('status=eq.FAILED') && r.url.includes('type=eq.REFUND')
      )
      flush(req)
    })
  })

  describe('reprocessTransaction', () => {
    it('sends PATCH request to the correct URL', () => {
      service.reprocessTransaction('uuid-abc').subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('id=eq.uuid-abc'))
      expect(req.request.method).toBe('PATCH')
      req.flush(null)
    })

    it('sends { status: REPROCESSING } as body', () => {
      service.reprocessTransaction('uuid-abc').subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('id=eq.uuid-abc'))
      expect(req.request.body).toEqual({ status: 'REPROCESSING' })
      req.flush(null)
    })

    it('sends Prefer: return=minimal header', () => {
      service.reprocessTransaction('uuid-abc').subscribe()
      const req = httpMock.expectOne((r) => r.url.includes('id=eq.uuid-abc'))
      expect(req.request.headers.get('Prefer')).toBe('return=minimal')
      req.flush(null)
    })
  })

  describe('getTransactions', () => {
    it('fires request with pagination params on creation', () => {
      TestBed.runInInjectionContext(() => {
        service.getTransactions(() => ({ ...BASE_FILTERS, limit: 25, offset: 50 }))
      })
      TestBed.flushEffects()
      const req = httpMock.expectOne(
        (r) => r.url.includes('/rest/v1/transactions') && r.url.includes('select=*')
      )
      expect(req.request.url).toContain('limit=25')
      expect(req.request.url).toContain('offset=50')
      expect(req.request.headers.get('apikey')).toBeTruthy()
      req.flush([])
    })

    it('includes filter query when status filter is set', () => {
      TestBed.runInInjectionContext(() => {
        service.getTransactions(() => ({
          ...BASE_FILTERS,
          status: 'COMPLETED',
          limit: 10,
          offset: 0,
        }))
      })
      TestBed.flushEffects()
      const req = httpMock.expectOne(
        (r) => r.url.includes('status=eq.COMPLETED') && r.url.includes('select=*')
      )
      req.flush([])
    })
  })

  describe('getTransaction', () => {
    it('fetches single transaction by id with pgrst.object Accept header', () => {
      const idSig = signal('tx-unique-id')
      TestBed.runInInjectionContext(() => {
        service.getTransaction(idSig)
      })
      TestBed.flushEffects()
      const req = httpMock.expectOne(
        (r) => r.url.includes('id=eq.tx-unique-id') && r.url.includes('select=*')
      )
      expect(req.request.headers.get('Accept')).toContain('pgrst.object')
      req.flush({})
    })
  })

  describe('getTransactionEvents', () => {
    it('fetches events ordered by timestamp ascending', () => {
      const idSig = signal('tx-for-events')
      TestBed.runInInjectionContext(() => {
        service.getTransactionEvents(idSig)
      })
      TestBed.flushEffects()
      const req = httpMock.expectOne(
        (r) =>
          r.url.includes('transaction_id=eq.tx-for-events') && r.url.includes('order=timestamp.asc')
      )
      req.flush([])
    })
  })
})
