import { Routes } from '@angular/router'

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('../transactions/list/transaction-list').then((c) => c.TransactionList),
  },
  {
    path: 'transactions/:id',
    loadComponent: () =>
      import('../transactions/detail/transaction-detail').then((c) => c.TransactionDetail),
  },
]
