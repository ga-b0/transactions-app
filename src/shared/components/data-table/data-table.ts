import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator'
import { MatProgressBarModule } from '@angular/material/progress-bar'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { ColumnDef } from '../../interfaces/column-def.interface'

@Component({
  selector: 'app-data-table',
  imports: [MatPaginatorModule, MatProgressBarModule, MatButtonModule, MatIconModule],
  templateUrl: './data-table.html',
  styleUrl: './data-table.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DataTable<T> {
  readonly rows = input<T[]>([])
  readonly columns = input.required<ColumnDef<T>[]>()
  readonly loading = input(false)
  readonly hasError = input(false)
  readonly total = input(0)
  readonly pageIndex = input(0)
  readonly pageSize = input(10)
  readonly pageSizeOptions = input<number[]>([10, 25, 50])
  readonly emptyMessage = input('No se encontraron resultados')
  readonly ariaLabel = input('Tabla de datos')
  readonly showActions = input(false)

  readonly pageChange = output<PageEvent>()
  readonly rowAction = output<T>()
  readonly retry = output<void>()
  readonly clearFilters = output<void>()

  cellValue(row: T, col: ColumnDef<T>): string {
    const value = this.getColumnValue(row, col)

    return value != null ? String(value) : '—'
  }

  private getColumnValue(row: T, col: ColumnDef<T>): unknown {
    if (col.cell) {
      return col.cell(row)
    }

    if (!col.field) {
      return null
    }

    return row[col.field as keyof T]
  }
}
