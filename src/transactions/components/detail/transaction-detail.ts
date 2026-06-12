import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core'
import { Router } from '@angular/router'
import { DatePipe, JsonPipe } from '@angular/common'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner'
import { MatDialog } from '@angular/material/dialog'
import { MatSnackBar } from '@angular/material/snack-bar'
import { TransactionsService } from '../../services/Transactions'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { TransactionStatus } from '../../enums/transaction-status.enum'
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog'
import { catchError, EMPTY, tap } from 'rxjs'

@Component({
  selector: 'app-transaction-detail',
  imports: [DatePipe, JsonPipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './transaction-detail.html',
  styleUrl: './transaction-detail.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionDetail {
  private readonly _destroyRef = inject(DestroyRef)
  private readonly _transactionService = inject(TransactionsService)
  private readonly _router = inject(Router)
  private readonly _dialog = inject(MatDialog)
  private readonly _snackBar = inject(MatSnackBar)

  readonly id = input.required<string>()
  readonly transaction = this._transactionService.getTransaction(this.id)
  readonly events = this._transactionService.getTransactionEvents(this.id)
  readonly isReprocessing = signal(false)
  readonly TransactionStatus = TransactionStatus
  readonly statusClasses: Record<TransactionStatus, string> = {
    PENDING: 'status-badge status-pending',
    COMPLETED: 'status-badge status-completed',
    FAILED: 'status-badge status-failed',
    REPROCESSING: 'status-badge status-reprocessing',
  }

  goBack(): void {
    this._router.navigate(['/'])
  }

  confirmReprocess(): void {
    const dialogRef = this._dialog.open(ConfirmDialog, {
      data: {
        title: 'Confirmar reproceso',
        message: '¿Desea enviar esta transacción a reproceso?',
      },
    })
    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((confirmed) => {
        if (confirmed) this._reprocess()
      })
  }

  private _reprocess(): void {
    const transaction = this.transaction.value()
    if (!transaction || this.isReprocessing()) return

    this.isReprocessing.set(true)
    this._transactionService
      .reprocessTransaction(transaction.id)
      .pipe(
        takeUntilDestroyed(this._destroyRef),
        tap(() => {
          this.isReprocessing.set(false)
          this._snackBar.open('Transacción enviada a reproceso', 'Cerrar', { duration: 4000 })
          this.transaction.reload()
          this.events.reload()
        }),
        catchError(() => {
          this.isReprocessing.set(false)
          this._snackBar.open('Error al reprocesar la transacción', 'Cerrar', { duration: 5000 })
          return EMPTY
        })
      )
      .subscribe()
  }
}
