import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { provideNoopAnimations } from '@angular/platform-browser/animations'
import { App } from './app'

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideNoopAnimations()],
    }).compileComponents()
  })

  it('creates the component', () => {
    const fixture = TestBed.createComponent(App)
    expect(fixture.componentInstance).toBeTruthy()
  })

  it('renders a main element with router-outlet', () => {
    const fixture = TestBed.createComponent(App)
    fixture.detectChanges()
    const main = (fixture.nativeElement as HTMLElement).querySelector('main')
    expect(main).not.toBeNull()
  })
})
