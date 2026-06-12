import { ComponentFixture, TestBed } from '@angular/core/testing'
import { provideNoopAnimations } from '@angular/platform-browser/animations'
import { Router } from '@angular/router'
import { signal, WritableSignal } from '@angular/core'
import { of } from 'rxjs'
import { PageEvent } from '@angular/material/paginator'
import { TransactionList } from './transaction-list'
import { TransactionsService } from '../../services/Transactions'
import { TransactionFiltersState } from '../../services/TransactionFiltersState'
import { FiltersSnapshot } from '../../interfaces/filter-snapshot.interface'
import { Transaction } from '../../interfaces/transactions.interface'
import { TransactionFilters } from '../../interfaces/transactions-filters.interface'
import { TransactionStatus } from '../../enums/transaction-status.enum'
import { TransactionType } from '../../enums/transaction-type.enum'
import { SourceSystem } from '../../enums/source-system.enum'

const MOCK_TX: Transaction = {
  id: 'uuid-001-abc',
  external_id: 'EXT-001',
  type: TransactionType.Payment,
  source_system: SourceSystem.CoreBanking,
  status: TransactionStatus.Completed,
  received_at: '2024-01-15T10:00:00Z',
  last_updated: '2024-01-15T10:05:00Z',
  created_at: '2024-01-15T09:59:00Z',
  error_message: null,
  payload: null,
}

function makeMockResource(rows: Transaction[] = []) {
  return {
    value: signal<Transaction[] | undefined>(rows).asReadonly(),
    isLoading: signal(false).asReadonly(),
    error: signal<unknown>(undefined).asReadonly(),
    hasValue: () => rows.length > 0,
    reload: vi.fn(),
  }
}

interface SetupResult {
  fixture: ComponentFixture<TransactionList>
  component: TransactionList
  routerSpy: { navigate: ReturnType<typeof vi.fn> }
  snapshotSig: WritableSignal<FiltersSnapshot | null>
  saveSpy: ReturnType<typeof vi.fn>
  clearSpy: ReturnType<typeof vi.fn>
  getFiltersFromFactory: () => TransactionFilters | null
}

async function setup(snapshot: FiltersSnapshot | null = null): Promise<SetupResult> {
  const snapshotSig = signal<FiltersSnapshot | null>(snapshot)
  const saveSpy = vi.fn()
  const clearSpy = vi.fn()
  const routerSpy = { navigate: vi.fn() }
  let capturedFactory: (() => TransactionFilters | null) | null = null

  await TestBed.configureTestingModule({
    imports: [TransactionList],
    providers: [
      provideNoopAnimations(),
      { provide: Router, useValue: routerSpy },
      {
        provide: TransactionsService,
        useValue: {
          getTransactions: vi
            .fn()
            .mockImplementation((factory: () => TransactionFilters | null) => {
              capturedFactory = factory
              factory()
              return makeMockResource([MOCK_TX])
            }),
          getTransactionsCount: vi.fn().mockReturnValue(of(1)),
        },
      },
      {
        provide: TransactionFiltersState,
        useValue: { snapshot: snapshotSig.asReadonly(), save: saveSpy, clear: clearSpy },
      },
    ],
  }).compileComponents()

  const fixture = TestBed.createComponent(TransactionList)
  fixture.detectChanges()
  await fixture.whenStable()
  fixture.detectChanges()

  return {
    fixture,
    component: fixture.componentInstance,
    routerSpy,
    snapshotSig,
    saveSpy,
    clearSpy,
    getFiltersFromFactory: () => capturedFactory!(),
  }
}

describe('TransactionList', () => {
  it('creates the component', async () => {
    const { component } = await setup()
    expect(component).toBeTruthy()
  })

  it('initializes form with empty values when no snapshot', async () => {
    const { component } = await setup(null)
    expect(component.filtersForm.value.status).toBe('')
    expect(component.filtersForm.value.type).toBe('')
    expect(component.filtersForm.value.sourceSystem).toBe('')
    expect(component.filtersForm.value.search).toBe('')
    expect(component.filtersForm.value.dateFrom).toBeNull()
    expect(component.filtersForm.value.dateTo).toBeNull()
  })

  it('initializes form from saved snapshot', async () => {
    const snapshot: FiltersSnapshot = {
      status: 'FAILED',
      type: 'REFUND',
      sourceSystem: 'CRM',
      search: 'ext-007',
      dateFrom: null,
      dateTo: null,
    }
    const { component } = await setup(snapshot)
    expect(component.filtersForm.value.status).toBe('FAILED')
    expect(component.filtersForm.value.type).toBe('REFUND')
    expect(component.filtersForm.value.sourceSystem).toBe('CRM')
    expect(component.filtersForm.value.search).toBe('ext-007')
  })

  it('persists filter state on construction via effect', async () => {
    const { saveSpy } = await setup()
    expect(saveSpy).toHaveBeenCalled()
  })

  it('navigates to detail on row action', async () => {
    const { component, routerSpy } = await setup()
    component.navigateToDetail(MOCK_TX)
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/transactions', 'uuid-001-abc'])
  })

  it('updates pageSize and pageIndex on page change', async () => {
    const { component } = await setup()
    component.onPageChange({ pageIndex: 2, pageSize: 25, length: 100 } as PageEvent)
    expect(component.pageSize()).toBe(25)
    expect(component.pageIndex()).toBe(2)
  })

  it('resets form to defaults on clearFilters', async () => {
    const { component } = await setup()
    component.filtersForm.patchValue({ status: 'PENDING', search: 'test' })
    component.clearFilters()
    expect(component.filtersForm.value.status).toBe('')
    expect(component.filtersForm.value.search).toBe('')
  })

  it('resets page to first page on clearFilters', async () => {
    const { component } = await setup()
    component.onPageChange({ pageIndex: 3, pageSize: 25, length: 100 } as PageEvent)
    component.clearFilters()
    expect(component.pageIndex()).toBe(0)
    expect(component.pageSize()).toBe(10)
  })

  it('calls _filtersState.clear() on clearFilters', async () => {
    const { component, clearSpy } = await setup()
    component.clearFilters()
    expect(clearSpy).toHaveBeenCalled()
  })

  it('marks form invalid when dateFrom is after dateTo', async () => {
    const { component } = await setup()
    component.filtersForm.patchValue({
      dateFrom: new Date('2024-06-30'),
      dateTo: new Date('2024-06-01'),
    })
    expect(component.filtersForm.errors?.['dateRange']).toBeTruthy()
  })

  it('marks form valid when dateFrom equals dateTo', async () => {
    const { component } = await setup()
    const date = new Date('2024-06-15')
    component.filtersForm.patchValue({ dateFrom: date, dateTo: date })
    expect(component.filtersForm.errors?.['dateRange']).toBeFalsy()
  })

  it('marks form valid when dates are null', async () => {
    const { component } = await setup()
    component.filtersForm.patchValue({ dateFrom: null, dateTo: null })
    expect(component.filtersForm.errors?.['dateRange']).toBeFalsy()
  })

  it('renders date range error message in DOM when dateFrom is after dateTo', async () => {
    const { component, fixture } = await setup()
    component.filtersForm.patchValue({
      dateFrom: new Date('2024-06-30'),
      dateTo: new Date('2024-06-01'),
    })
    fixture.detectChanges()
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('La fecha')
  })

  it('returns null from filters signal when date range is invalid', async () => {
    const snapshot: FiltersSnapshot = {
      status: '',
      type: '',
      sourceSystem: '',
      search: '',
      dateFrom: new Date('2024-06-30'),
      dateTo: new Date('2024-06-01'),
    }
    const { getFiltersFromFactory } = await setup(snapshot)
    expect(getFiltersFromFactory()).toBeNull()
  })

  it('shows transaction count subtitle when count is greater than zero', async () => {
    const { fixture } = await setup()
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('resultados')
  })

  it('clears filters when the clear button is clicked', async () => {
    const { component, fixture } = await setup()
    const spy = vi.spyOn(component, 'clearFilters')
    const clearBtn = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.h-14'
    )
    clearBtn?.click()
    expect(spy).toHaveBeenCalled()
  })

  it('search control has invalidUuid error for partial UUID', async () => {
    const { component } = await setup()
    component.filtersForm.controls.search.setValue('e9f')
    expect(component.filtersForm.controls.search.errors?.['invalidUuid']).toBeTruthy()
  })

  it('search control has no error for a complete valid UUID', async () => {
    const { component } = await setup()
    component.filtersForm.controls.search.setValue('e9f0a1b2-c3d4-5678-2345-789012345678')
    expect(component.filtersForm.controls.search.errors).toBeNull()
  })

  it('search control has no error when search is empty', async () => {
    const { component } = await setup()
    component.filtersForm.controls.search.setValue('')
    expect(component.filtersForm.controls.search.errors).toBeNull()
  })

  it('search control is invalid and dirty when partial UUID is entered', async () => {
    const { component } = await setup()
    const ctrl = component.filtersForm.controls.search
    ctrl.setValue('e9f')
    ctrl.markAsDirty()
    expect(ctrl.invalid).toBe(true)
    expect(ctrl.dirty).toBe(true)
    expect(ctrl.errors?.['invalidUuid']).toBeTruthy()
  })
})
