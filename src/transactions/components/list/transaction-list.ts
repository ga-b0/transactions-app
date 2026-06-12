import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core'
import { toObservable, toSignal } from '@angular/core/rxjs-interop'
import { Router } from '@angular/router'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatSelectModule } from '@angular/material/select'
import { MatDatepickerModule } from '@angular/material/datepicker'
import { MatButtonModule } from '@angular/material/button'
import { MatInputModule } from '@angular/material/input'
import { MatNativeDateModule, ShowOnDirtyErrorStateMatcher } from '@angular/material/core'
import { MatIconModule } from '@angular/material/icon'
import { PageEvent } from '@angular/material/paginator'
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms'
import { DatePipe, DecimalPipe } from '@angular/common'
import { debounceTime, of, switchMap } from 'rxjs'
import { TransactionsService } from '../../services/Transactions'
import { TransactionFiltersState } from '../../services/TransactionFiltersState'
import { TransactionFilters } from '../../interfaces/transactions-filters.interface'
import { ColumnDef } from '../../../shared/interfaces/column-def.interface'
import { DataTable } from '../../../shared/components/data-table/data-table'
import { Transaction } from '../../interfaces/transactions.interface'
import { TransactionStatus } from '../../enums/transaction-status.enum'
import { dateRangeValidator } from '../../../utils/date-range-valitador'
import { uuidValidator } from '../../../utils/uuid-validator'
import { UUID_REGEX } from '../../../utils/uuid-regex'

@Component({
  selector: 'app-transaction-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatIconModule,
    MatButtonModule,
    ReactiveFormsModule,
    DecimalPipe,
    DataTable,
  ],
  providers: [DatePipe],
  templateUrl: './transaction-list.html',
  styleUrl: './transaction-list.css',
})
export class TransactionList {
  private readonly _transactionsService = inject(TransactionsService)
  private readonly _router = inject(Router)
  private readonly _datePipe = inject(DatePipe)
  private readonly _filtersState = inject(TransactionFiltersState)

  private readonly _statusClasses: Record<TransactionStatus, string> = {
    PENDING: 'status-badge status-pending',
    COMPLETED: 'status-badge status-completed',
    FAILED: 'status-badge status-failed',
    REPROCESSING: 'status-badge status-reprocessing',
  }

  readonly columnDefs: ColumnDef<Transaction>[] = [
    {
      header: 'ID',
      cell: (row) => row.id.slice(0, 8),
      cssClass: () => 'cell-id',
    },
    {
      header: 'ID Externo',
      field: 'external_id',
      cssClass: () => 'cell-id',
    },
    { header: 'Tipo', field: 'type' },
    { header: 'Sistema Origen', field: 'source_system' },
    {
      header: 'Estado',
      field: 'status',
      cssClass: (row) => this._statusClasses[row.status as TransactionStatus] ?? 'status-badge',
    },
    {
      header: 'Recibido',
      field: 'received_at',
      cell: (row) => this._datePipe.transform(row.received_at, 'dd/MM/yy, HH:mm') ?? '—',
      cssClass: () => 'cell-date',
    },
    {
      header: 'Última actualización',
      field: 'last_updated',
      cell: (row) => this._datePipe.transform(row.last_updated, 'dd/MM/yy, HH:mm') ?? '—',
      cssClass: () => 'cell-date',
    },
  ]

  readonly uuidErrorMatcher = new ShowOnDirtyErrorStateMatcher()
  readonly TransactionStatus = TransactionStatus
  readonly pageSizeOptions = [10, 25, 50]
  readonly filtersForm = new FormGroup(
    {
      status: new FormControl(this._filtersState.snapshot()?.status ?? ''),
      type: new FormControl(this._filtersState.snapshot()?.type ?? ''),
      sourceSystem: new FormControl(this._filtersState.snapshot()?.sourceSystem ?? ''),
      search: new FormControl(this._filtersState.snapshot()?.search ?? '', uuidValidator),
      dateFrom: new FormControl<Date | null>(this._filtersState.snapshot()?.dateFrom ?? null),
      dateTo: new FormControl<Date | null>(this._filtersState.snapshot()?.dateTo ?? null),
    },
    { validators: dateRangeValidator }
  )

  private readonly _formValue = toSignal(this.filtersForm.valueChanges.pipe(debounceTime(300)), {
    initialValue: this.filtersForm.value,
  })

  readonly pageSize = signal(10)
  readonly pageIndex = signal(0)

  private readonly _baseFilters = computed(() => {
    const form = this._formValue()
    const search = (form.search ?? '').trim()
    if (search && !UUID_REGEX.test(search)) return null
    const dateFrom = form.dateFrom ?? null
    const dateTo = form.dateTo ?? null
    if (dateFrom && dateTo && dateFrom > dateTo) return null
    return {
      status: form.status ?? '',
      type: form.type ?? '',
      sourceSystem: form.sourceSystem ?? '',
      search,
      dateFrom,
      dateTo,
    }
  })

  private readonly _filtersSignal = computed<TransactionFilters | null>(() => {
    const base = this._baseFilters()
    if (!base) return null
    return { ...base, limit: this.pageSize(), offset: this.pageIndex() * this.pageSize() }
  })

  private readonly _filterOnlySignal = computed<TransactionFilters | null>(() => {
    const base = this._baseFilters()
    if (!base) return null
    return { ...base, limit: 0, offset: 0 }
  })

  readonly transactions = this._transactionsService.getTransactions(this._filtersSignal)

  readonly transactionsCount = toSignal(
    toObservable(this._filterOnlySignal).pipe(
      switchMap((filters) =>
        filters ? this._transactionsService.getTransactionsCount(filters) : of(0)
      )
    ),
    { initialValue: 0 }
  )

  constructor() {
    effect(() => {
      this._formValue()
      untracked(() => this.pageIndex.set(0))
    })

    effect(() => {
      const form = this._formValue()
      untracked(() => {
        this._filtersState.save({
          status: form.status ?? '',
          type: form.type ?? '',
          sourceSystem: form.sourceSystem ?? '',
          search: form.search ?? '',
          dateFrom: form.dateFrom ?? null,
          dateTo: form.dateTo ?? null,
        })
      })
    })
  }

  navigateToDetail(row: Transaction): void {
    this._router.navigate(['/transactions', row.id])
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize)
    this.pageIndex.set(event.pageIndex)
  }

  clearFilters(): void {
    this._filtersState.clear()
    this.filtersForm.reset({
      status: '',
      type: '',
      sourceSystem: '',
      search: '',
      dateFrom: null,
      dateTo: null,
    })
    this.pageIndex.set(0)
    this.pageSize.set(10)
  }
}
