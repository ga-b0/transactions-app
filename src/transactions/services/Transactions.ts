import { httpResource, HttpClient } from '@angular/common/http'
import { inject, Injectable, Signal } from '@angular/core'
import { catchError, map, Observable, of } from 'rxjs'
import { environment } from '../../environments/environment'
import { TransactionFilters } from '../interfaces/transactions-filters.interface'
import { TransactionEvent } from '../interfaces/transaction-event.interface'
import { Transaction } from '../interfaces/transactions.interface'
import { UUID_REGEX } from '../../utils/uuid-regex'

@Injectable({ providedIn: 'root' })
export class TransactionsService {
  private readonly _http = inject(HttpClient)
  private readonly _url = environment.supabase.url
  private readonly _key = environment.supabase.apiKey

  private _filterQuery(filters: TransactionFilters): string {
    const params = new URLSearchParams()
    if (filters.status) params.append('status', `eq.${filters.status}`)
    if (filters.type) params.append('type', `eq.${filters.type}`)
    if (filters.sourceSystem) params.append('source_system', `eq.${filters.sourceSystem}`)
    if (filters.dateFrom) {
      params.append('received_at', `gte.${filters.dateFrom.toISOString().split('T')[0]}`)
    }
    if (filters.dateTo) {
      params.append('received_at', `lte.${filters.dateTo.toISOString().split('T')[0]}`)
    }
    const parts = params.toString() ? [params.toString()] : []
    if (filters.search) {
      const trimmed = filters.search.trim()
      if (UUID_REGEX.test(trimmed)) {
        parts.push(`external_id=eq.${encodeURIComponent(trimmed)}`)
      }
    }
    return parts.join('&')
  }

  getTransactions(filtersValues: () => TransactionFilters | null) {
    return httpResource<Transaction[]>(() => {
      const filters = filtersValues()
      if (!filters) return undefined
      const filterQuery = this._filterQuery(filters)
      const paginationParams = new URLSearchParams()
      paginationParams.append('select', '*')
      paginationParams.append('order', 'created_at.desc')
      paginationParams.append('limit', filters.limit.toString())
      paginationParams.append('offset', filters.offset.toString())
      const query = filterQuery ? `${filterQuery}&${paginationParams}` : paginationParams.toString()
      return {
        url: `${this._url}/rest/v1/transactions?${query}`,
        headers: { apikey: this._key },
      }
    })
  }

  getTransactionsCount(filters: TransactionFilters): Observable<number> {
    const query = this._filterQuery(filters)
    return this._http
      .head<void>(`${this._url}/rest/v1/transactions?${query}`, {
        headers: { apikey: this._key, Prefer: 'count=exact' },
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const contentRange = response.headers.get('content-range')
          if (!contentRange) return 0
          const total = parseInt(contentRange.split('/')[1], 10)
          return isNaN(total) ? 0 : total
        }),
        catchError(() => of(0))
      )
  }

  getTransaction(id: Signal<string>) {
    return httpResource<Transaction>(() => ({
      url: `${this._url}/rest/v1/transactions?id=eq.${id()}&select=*`,
      headers: {
        apikey: this._key,
        Accept: 'application/vnd.pgrst.object+json',
      },
    }))
  }

  getTransactionEvents(transactionId: Signal<string>) {
    return httpResource<TransactionEvent[]>(() => ({
      url: `${this._url}/rest/v1/transaction_events?transaction_id=eq.${transactionId()}&select=*&order=timestamp.asc`,
      headers: { apikey: this._key },
    }))
  }

  reprocessTransaction(id: string): Observable<void> {
    return this._http.patch<void>(
      `${this._url}/rest/v1/transactions?id=eq.${id}`,
      { status: 'REPROCESSING' },
      {
        headers: {
          apikey: this._key,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
      }
    )
  }
}
