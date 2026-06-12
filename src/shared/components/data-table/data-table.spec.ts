import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { MatPaginator, PageEvent } from '@angular/material/paginator'
import { DataTable } from './data-table'
import { ColumnDef } from '../../interfaces/column-def.interface'

interface Row {
  id: number
  name: string | null
}

const COLUMNS: ColumnDef<Row>[] = [
  { header: 'ID', field: 'id' },
  { header: 'Nombre', field: 'name' },
]

const ROWS: Row[] = [
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
]

describe('DataTable', () => {
  let fixture: ComponentFixture<DataTable<Row>>
  let component: DataTable<Row>
  let el: HTMLElement

  function render(
    overrides: Partial<{
      rows: Row[]
      loading: boolean
      hasError: boolean
      showActions: boolean
      emptyMessage: string
    }> = {}
  ) {
    fixture.componentRef.setInput('columns', COLUMNS)
    fixture.componentRef.setInput('rows', overrides.rows ?? ROWS)
    fixture.componentRef.setInput('loading', overrides.loading ?? false)
    fixture.componentRef.setInput('hasError', overrides.hasError ?? false)
    if (overrides.showActions !== undefined) {
      fixture.componentRef.setInput('showActions', overrides.showActions)
    }
    if (overrides.emptyMessage !== undefined) {
      fixture.componentRef.setInput('emptyMessage', overrides.emptyMessage)
    }
    fixture.detectChanges()
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DataTable],
      providers: [],
    }).compileComponents()
    fixture = TestBed.createComponent(DataTable<Row>)
    component = fixture.componentInstance
    el = fixture.nativeElement as HTMLElement
  })

  describe('cellValue()', () => {
    it('uses the cell function when provided', () => {
      const col: ColumnDef<Row> = { header: 'X', cell: (r) => `item-${r.id}` }
      expect(component.cellValue({ id: 5, name: 'Test' }, col)).toBe('item-5')
    })

    it('returns the field value when no cell function', () => {
      const col: ColumnDef<Row> = { header: 'X', field: 'name' }
      expect(component.cellValue({ id: 1, name: 'Alice' }, col)).toBe('Alice')
    })

    it('returns "—" for null field value', () => {
      const col: ColumnDef<Row> = { header: 'X', field: 'name' }
      expect(component.cellValue({ id: 1, name: null }, col)).toBe('—')
    })

    it('returns "—" when neither cell nor field is defined', () => {
      expect(component.cellValue({ id: 1, name: 'X' }, { header: 'X' })).toBe('—')
    })

    it('converts numeric field value to string', () => {
      const col: ColumnDef<Row> = { header: 'X', field: 'id' }
      expect(component.cellValue({ id: 42, name: null }, col)).toBe('42')
    })
  })

  describe('loading state', () => {
    it('shows progress bar when loading', () => {
      render({ loading: true })
      expect(el.querySelector('mat-progress-bar')).not.toBeNull()
    })

    it('hides progress bar when not loading', () => {
      render({ loading: false })
      expect(el.querySelector('mat-progress-bar')).toBeNull()
    })

    it('still renders table while loading if rows exist', () => {
      render({ loading: true, rows: ROWS })
      expect(el.querySelector('table')).not.toBeNull()
    })
  })

  describe('error state', () => {
    beforeEach(() => render({ hasError: true, rows: [] }))

    it('shows error message', () => {
      expect(el.textContent).toContain('Error al cargar los datos')
    })

    it('hides table', () => {
      expect(el.querySelector('table')).toBeNull()
    })
  })

  describe('empty state', () => {
    it('shows default empty message', () => {
      render({ rows: [] })
      expect(el.textContent).toContain('No se encontraron resultados')
    })

    it('shows custom empty message', () => {
      render({ rows: [], emptyMessage: 'Sin transacciones' })
      expect(el.textContent).toContain('Sin transacciones')
    })

    it('hides table when rows is empty', () => {
      render({ rows: [] })
      expect(el.querySelector('table')).toBeNull()
    })
  })

  describe('table rendering', () => {
    beforeEach(() => render())

    it('renders all column headers', () => {
      const texts = Array.from(el.querySelectorAll('th')).map((h) => h.textContent?.trim())
      expect(texts).toContain('ID')
      expect(texts).toContain('Nombre')
    })

    it('renders row cell values', () => {
      const texts = Array.from(el.querySelectorAll('td')).map((c) => c.textContent?.trim())
      expect(texts).toContain('Alice')
      expect(texts).toContain('Bob')
    })

    it('applies cssClass span wrapper to cells', () => {
      const cols: ColumnDef<Row>[] = [{ header: 'ID', field: 'id', cssClass: () => 'cell-id' }]
      fixture.componentRef.setInput('columns', cols)
      fixture.detectChanges()
      expect(el.querySelector('span.cell-id')).not.toBeNull()
    })

    it('renders Acciones header when showActions is true', () => {
      fixture.componentRef.setInput('showActions', true)
      fixture.detectChanges()
      const texts = Array.from(el.querySelectorAll('th')).map((h) => h.textContent?.trim())
      expect(texts).toContain('Acciones')
    })

    it('omits Acciones header when showActions is false', () => {
      fixture.componentRef.setInput('showActions', false)
      fixture.detectChanges()
      const texts = Array.from(el.querySelectorAll('th')).map((h) => h.textContent?.trim())
      expect(texts).not.toContain('Acciones')
    })
  })

  describe('events', () => {
    it('emits retry when retry button is clicked', () => {
      render({ hasError: true, rows: [] })
      const spy = vi.fn()
      component.retry.subscribe(spy)
      el.querySelector<HTMLButtonElement>('[mat-stroked-button]')!.click()
      expect(spy).toHaveBeenCalled()
    })

    it('emits clearFilters when clear button is clicked in empty state', () => {
      render({ rows: [] })
      const spy = vi.fn()
      component.clearFilters.subscribe(spy)
      el.querySelector<HTMLButtonElement>('[mat-stroked-button]')!.click()
      expect(spy).toHaveBeenCalled()
    })

    it('emits rowAction with the clicked row', () => {
      render({ showActions: true })
      const spy = vi.fn()
      component.rowAction.subscribe(spy)
      el.querySelector<HTMLButtonElement>('.action-btn')!.click()
      expect(spy).toHaveBeenCalledWith(ROWS[0])
    })

    it('emits pageChange when paginator fires page event', () => {
      fixture.componentRef.setInput('total', 100)
      render()
      const spy = vi.fn()
      component.pageChange.subscribe(spy)
      const paginator = fixture.debugElement.query(By.directive(MatPaginator))
        ?.componentInstance as MatPaginator
      paginator?.page.emit({ pageIndex: 1, pageSize: 10, length: 100 } as PageEvent)
      expect(spy).toHaveBeenCalled()
    })
  })
})
