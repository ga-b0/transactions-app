export interface FiltersSnapshot {
  status: string
  type: string
  sourceSystem: string
  search: string
  dateFrom: Date | null
  dateTo: Date | null
}