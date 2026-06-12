import { TransactionFilters } from './transactions-filters.interface'

export type FiltersSnapshot = Omit<TransactionFilters, 'limit' | 'offset'>
