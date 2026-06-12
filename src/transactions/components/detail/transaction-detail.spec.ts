import { ComponentFixture, TestBed } from '@angular/core/testing'
import { Router } from '@angular/router'
import { signal, Signal } from '@angular/core'
import { of, throwError } from 'rxjs'
import { MatDialog } from '@angular/material/dialog'
import { MatSnackBar } from '@angular/material/snack-bar'
import { TransactionDetail } from './transaction-detail'
import { TransactionsService } from '../../services/Transactions'
import { Transaction } from '../../interfaces/transactions.interface'
import { TransactionEvent } from '../../interfaces/transaction-event.interface'
import { TransactionStatus } from '../../enums/transaction-status.enum'
import { TransactionType } from '../../enums/transaction-type.enum'
import { SourceSystem } from '../../enums/source-system.enum'

interface ResourceMock<T> {
  value: Signal<T | undefined>
  isLoading: Signal<boolean>
  error: Signal<unknown>
  hasValue: () => boolean
  reload: ReturnType<typeof vi.fn>
}

function makeTransactionResource(tx?: Transaction): ResourceMock<Transaction> {
  const valueSig = signal<Transaction | undefined>(tx)
  return {
    value: valueSig.asReadonly(),
    isLoading: signal(false).asReadonly(),
    error: signal<unknown>(undefined).asReadonly(),
    hasValue: () => valueSig() !== undefined,
    reload: vi.fn(),
  }
}

function makeEventsResource(events: TransactionEvent[] = []): ResourceMock<TransactionEvent[]> {
  const valueSig = signal<TransactionEvent[] | undefined>(events)
  return {
    value: valueSig.asReadonly(),
    isLoading: signal(false).asReadonly(),
    error: signal<unknown>(undefined).asReadonly(),
    hasValue: () => valueSig() !== undefined,
    reload: vi.fn(),
  }
}

function makeLoadingResource<T>(): ResourceMock<T> {
  return {
    value: signal<T | undefined>(undefined).asReadonly(),
    isLoading: signal(true).asReadonly(),
    error: signal<unknown>(undefined).asReadonly(),
    hasValue: () => false,
    reload: vi.fn(),
  }
}

function makeErrorResource<T>(err: unknown = new Error('failed')): ResourceMock<T> {
  return {
    value: signal<T | undefined>(undefined).asReadonly(),
    isLoading: signal(false).asReadonly(),
    error: signal<unknown>(err).asReadonly(),
    hasValue: () => false,
    reload: vi.fn(),
  }
}

const MOCK_TX: Transaction = {
  id: 'tx-abc-001',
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

const FAILED_TX: Transaction = { ...MOCK_TX, status: TransactionStatus.Failed }

interface SetupResult {
  fixture: ComponentFixture<TransactionDetail>
  component: TransactionDetail
  routerSpy: { navigate: ReturnType<typeof vi.fn> }
  reprocessSpy: ReturnType<typeof vi.fn>
  dialogSpy: { open: ReturnType<typeof vi.fn> }
  snackBarSpy: { open: ReturnType<typeof vi.fn> }
  txResource: ResourceMock<Transaction>
  eventsResource: ResourceMock<TransactionEvent[]>
}

async function setup(
  options: {
    transaction?: Transaction
    events?: TransactionEvent[]
    reprocessResult?: 'success' | 'error'
    dialogConfirmed?: boolean
    txLoading?: boolean
    txError?: boolean
    eventsLoading?: boolean
    eventsError?: boolean
  } = {}
): Promise<SetupResult> {
  const {
    transaction = MOCK_TX,
    events = [],
    reprocessResult = 'success',
    dialogConfirmed = true,
    txLoading = false,
    txError = false,
    eventsLoading = false,
    eventsError = false,
  } = options

  const txResource: ResourceMock<Transaction> = txLoading
    ? makeLoadingResource<Transaction>()
    : txError
      ? makeErrorResource<Transaction>()
      : makeTransactionResource(transaction)

  const eventsResource: ResourceMock<TransactionEvent[]> = eventsLoading
    ? makeLoadingResource<TransactionEvent[]>()
    : eventsError
      ? makeErrorResource<TransactionEvent[]>()
      : makeEventsResource(events)
  const reprocessSpy = vi
    .fn()
    .mockReturnValue(
      reprocessResult === 'success' ? of(undefined) : throwError(() => new Error('Server error'))
    )
  const dialogSpy = {
    open: vi.fn().mockReturnValue({ afterClosed: () => of(dialogConfirmed) }),
  }
  const snackBarSpy = { open: vi.fn() }
  const routerSpy = { navigate: vi.fn() }

  await TestBed.configureTestingModule({
    imports: [TransactionDetail],
    providers: [
      { provide: Router, useValue: routerSpy },
      { provide: MatDialog, useValue: dialogSpy },
      { provide: MatSnackBar, useValue: snackBarSpy },
      {
        provide: TransactionsService,
        useValue: {
          getTransaction: vi.fn().mockReturnValue(txResource),
          getTransactionEvents: vi.fn().mockReturnValue(eventsResource),
          reprocessTransaction: reprocessSpy,
        },
      },
    ],
  }).compileComponents()

  const fixture = TestBed.createComponent(TransactionDetail)
  fixture.componentRef.setInput('id', 'tx-abc-001')
  fixture.detectChanges()
  await fixture.whenStable()

  return {
    fixture,
    component: fixture.componentInstance,
    routerSpy,
    reprocessSpy,
    dialogSpy,
    snackBarSpy,
    txResource,
    eventsResource,
  }
}

describe('TransactionDetail', () => {
  it('creates the component', async () => {
    const { component } = await setup()
    expect(component).toBeTruthy()
  })

  it('renders transaction details when loaded', async () => {
    const { fixture } = await setup()
    const text = (fixture.nativeElement as HTMLElement).textContent
    expect(text).toContain('Detalle de Transacción')
  })

  it('navigates back on goBack()', async () => {
    const { component, routerSpy } = await setup()
    component.goBack()
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/'])
  })

  it('shows reprocess button only for FAILED transactions', async () => {
    const { fixture } = await setup({ transaction: FAILED_TX })
    fixture.detectChanges()
    const btn = (fixture.nativeElement as HTMLElement).querySelector(
      '[aria-label="Reprocesar transacción"]'
    )
    expect(btn).not.toBeNull()
  })

  it('hides reprocess button for non-FAILED transactions', async () => {
    const { fixture } = await setup({ transaction: MOCK_TX })
    fixture.detectChanges()
    const btn = (fixture.nativeElement as HTMLElement).querySelector(
      '[aria-label="Reprocesar transacción"]'
    )
    expect(btn).toBeNull()
  })

  it('opens confirm dialog on confirmReprocess()', async () => {
    const { component, dialogSpy } = await setup({ transaction: FAILED_TX })
    component.confirmReprocess()
    expect(dialogSpy.open).toHaveBeenCalled()
  })

  it('calls reprocessTransaction when dialog is confirmed', async () => {
    const { component, reprocessSpy } = await setup({
      transaction: FAILED_TX,
      dialogConfirmed: true,
    })
    component.confirmReprocess()
    expect(reprocessSpy).toHaveBeenCalledWith('tx-abc-001')
  })

  it('does not call reprocessTransaction when dialog is canceled', async () => {
    const { component, reprocessSpy } = await setup({
      transaction: FAILED_TX,
      dialogConfirmed: false,
    })
    component.confirmReprocess()
    expect(reprocessSpy).not.toHaveBeenCalled()
  })

  it('shows success snackbar after successful reprocess', async () => {
    const { component, snackBarSpy } = await setup({
      transaction: FAILED_TX,
      reprocessResult: 'success',
    })
    component.confirmReprocess()
    expect(snackBarSpy.open).toHaveBeenCalledWith(
      expect.stringContaining('reproceso'),
      expect.any(String),
      expect.any(Object)
    )
  })

  it('shows error snackbar after failed reprocess', async () => {
    const { component, snackBarSpy } = await setup({
      transaction: FAILED_TX,
      reprocessResult: 'error',
    })
    component.confirmReprocess()
    expect(snackBarSpy.open).toHaveBeenCalledWith(
      expect.stringContaining('Error'),
      expect.any(String),
      expect.any(Object)
    )
  })

  it('resets isReprocessing to false after successful reprocess', async () => {
    const { component } = await setup({ transaction: FAILED_TX, reprocessResult: 'success' })
    component.confirmReprocess()
    expect(component.isReprocessing()).toBe(false)
  })

  it('resets isReprocessing to false after failed reprocess', async () => {
    const { component } = await setup({ transaction: FAILED_TX, reprocessResult: 'error' })
    component.confirmReprocess()
    expect(component.isReprocessing()).toBe(false)
  })

  it('reloads transaction and events after successful reprocess', async () => {
    const { component, txResource, eventsResource } = await setup({
      transaction: FAILED_TX,
      reprocessResult: 'success',
    })
    component.confirmReprocess()
    expect(txResource.reload).toHaveBeenCalled()
    expect(eventsResource.reload).toHaveBeenCalled()
  })

  it('renders event list when events exist', async () => {
    const events: TransactionEvent[] = [
      {
        id: 'ev-1',
        transaction_id: 'tx-abc-001',
        status: TransactionStatus.Completed,
        message: 'Procesado correctamente',
        timestamp: '2024-01-15T10:05:00Z',
        actor: 'sistema',
      },
    ]
    const { fixture } = await setup({ events })
    fixture.detectChanges()
    const text = (fixture.nativeElement as HTMLElement).textContent
    expect(text).toContain('Procesado correctamente')
  })

  it('renders error message card when transaction has error_message', async () => {
    const tx: Transaction = { ...MOCK_TX, error_message: 'Connection timeout error' }
    const { fixture } = await setup({ transaction: tx })
    fixture.detectChanges()
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Connection timeout error')
  })

  it('renders payload card when transaction has payload', async () => {
    const tx: Transaction = { ...MOCK_TX, payload: { amount: 100, currency: 'USD' } }
    const { fixture } = await setup({ transaction: tx })
    fixture.detectChanges()
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Payload')
  })

  it('renders event actor when present', async () => {
    const events: TransactionEvent[] = [
      {
        id: 'ev-2',
        transaction_id: 'tx-abc-001',
        status: TransactionStatus.Completed,
        message: 'Procesado',
        timestamp: '2024-01-15T10:05:00Z',
        actor: 'sistema-automatico',
      },
    ]
    const { fixture } = await setup({ events })
    fixture.detectChanges()
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('sistema-automatico')
  })

  it('shows loading spinner for events while loading', async () => {
    const { fixture } = await setup({ eventsLoading: true })
    fixture.detectChanges()
    const spinner = (fixture.nativeElement as HTMLElement).querySelector(
      'mat-progress-spinner[diameter="32"]'
    )
    expect(spinner).not.toBeNull()
  })

  it('shows events error message when events fail to load', async () => {
    const { fixture } = await setup({ eventsError: true })
    fixture.detectChanges()
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Error al cargar eventos')
  })

  it('shows transaction loading spinner', async () => {
    const { fixture } = await setup({ txLoading: true })
    fixture.detectChanges()
    const spinner = (fixture.nativeElement as HTMLElement).querySelector(
      'mat-progress-spinner[diameter="48"]'
    )
    expect(spinner).not.toBeNull()
  })

  it('shows transaction error state', async () => {
    const { fixture } = await setup({ txError: true })
    fixture.detectChanges()
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Error al cargar la transacción'
    )
  })

  it('navigates back when back button is clicked', async () => {
    const { fixture, routerSpy } = await setup()
    ;(fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.back-btn')?.click()
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/'])
  })

  it('calls transaction.reload when retry button is clicked in error state', async () => {
    const { fixture, txResource } = await setup({ txError: true })
    fixture.detectChanges()
    ;(fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('[mat-stroked-button]')
      ?.click()
    expect(txResource.reload).toHaveBeenCalled()
  })
})
