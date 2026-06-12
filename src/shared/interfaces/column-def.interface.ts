export interface ColumnDef<T> {
  header: string
  field?: keyof T & string
  cell?: (row: T) => string | number
  cssClass?: (row: T) => string
}
