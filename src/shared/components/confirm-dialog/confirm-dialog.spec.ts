import { ComponentFixture, TestBed } from '@angular/core/testing'
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog'
import { provideNoopAnimations } from '@angular/platform-browser/animations'
import { vi } from 'vitest'
import { ConfirmDialog } from './confirm-dialog'
import { ConfirmDialogData } from '../../interfaces/confirm-dialog.interface'

const mockDialogRef = { close: vi.fn() }

async function setup(data: ConfirmDialogData): Promise<ComponentFixture<ConfirmDialog>> {
  await TestBed.configureTestingModule({
    imports: [ConfirmDialog],
    providers: [
      provideNoopAnimations(),
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: MatDialogRef, useValue: mockDialogRef },
    ],
  }).compileComponents()
  const fixture = TestBed.createComponent(ConfirmDialog)
  fixture.detectChanges()
  return fixture
}

describe('ConfirmDialog', () => {
  beforeEach(() => mockDialogRef.close.mockReset())

  it('renders the title', async () => {
    const f = await setup({ title: 'Confirmar acción', message: 'msg' })
    expect(f.nativeElement.textContent).toContain('Confirmar acción')
  })

  it('renders the message', async () => {
    const f = await setup({ title: 't', message: '¿Desea continuar con el reproceso?' })
    expect(f.nativeElement.textContent).toContain('¿Desea continuar con el reproceso?')
  })

  it('shows default cancel label when not provided', async () => {
    const f = await setup({ title: 't', message: 'm' })
    expect(f.nativeElement.textContent).toContain('Cancelar')
  })

  it('shows default confirm label when not provided', async () => {
    const f = await setup({ title: 't', message: 'm' })
    expect(f.nativeElement.textContent).toContain('Confirmar')
  })

  it('shows custom cancel label', async () => {
    const f = await setup({ title: 't', message: 'm', cancelLabel: 'No, volver' })
    expect(f.nativeElement.textContent).toContain('No, volver')
  })

  it('shows custom confirm label', async () => {
    const f = await setup({ title: 't', message: 'm', confirmLabel: 'Sí, proceder' })
    expect(f.nativeElement.textContent).toContain('Sí, proceder')
  })

  it('exposes injected dialog data', async () => {
    const data: ConfirmDialogData = {
      title: 'T',
      message: 'M',
      confirmLabel: 'OK',
      cancelLabel: 'NO',
    }
    const f = await setup(data)
    expect(f.componentInstance.data).toEqual(data)
  })

  it('closes the dialog when cancel is clicked', async () => {
    const f = await setup({ title: 't', message: 'm' })
    const buttons: NodeListOf<HTMLButtonElement> = f.nativeElement.querySelectorAll('button')
    buttons[0].click()
    expect(mockDialogRef.close).toHaveBeenCalled()
    expect(mockDialogRef.close.mock.calls[0][0]).toBeFalsy()
  })

  it('closes the dialog with true when confirm is clicked', async () => {
    const f = await setup({ title: 't', message: 'm' })
    const buttons: NodeListOf<HTMLButtonElement> = f.nativeElement.querySelectorAll('button')
    buttons[1].click()
    expect(mockDialogRef.close).toHaveBeenCalledWith(true)
  })
})
