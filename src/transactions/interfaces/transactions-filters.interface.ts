export interface TransactionFilters {
  status: string
  type: string
  sourceSystem: string
  search: string
  dateFrom: Date | null
  dateTo: Date | null
  limit: number
  offset: number
}
