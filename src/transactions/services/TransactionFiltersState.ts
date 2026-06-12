import { Injectable, Signal, signal } from '@angular/core'
import { FiltersSnapshot } from '../interfaces/filter-snapshot.interface'

@Injectable({ providedIn: 'root' })
export class TransactionFiltersState {
  private readonly _snapshot = signal<FiltersSnapshot | null>(null)
  readonly snapshot: Signal<FiltersSnapshot | null> = this._snapshot.asReadonly()

  save(snapshot: FiltersSnapshot): void {
    this._snapshot.set(snapshot)
  }

  clear(): void {
    this._snapshot.set(null)
  }
}
