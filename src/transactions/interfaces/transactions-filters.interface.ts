export interface TransactionFilters {
  status: string | null
  type: string | null
  sourceSystem: string | null
  search: string | null
  dateFrom: Date | null
  dateTo: Date | null
  limit: number
  offset: number
}
