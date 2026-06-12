# Uso de Inteligencia Artificial

Se utilizaron dos herramientas de IA durante el desarrollo: **Google Stitch** para el diseño de la interfaz y **Minimax 2.7 con OpenCode** para asistencia en código. En ambos casos la IA fue una herramienta de apoyo; las decisiones de arquitectura, la revisión del output y la integración final fueron responsabilidad mia.

---

## Google Stitch — Diseño de la interfaz

### Para qué se utilizó

Para generar un mockup visual de alta fidelidad de las dos pantallas de la aplicación antes de comenzar a codificar. El objetivo era tener una referencia concreta de layout, paleta de colores, tipografía y estados de la UI (carga, error, vacío).

### Prompt utilizado

```
Design a minimal, clean, professional web application called "Monitor de Transacciones"
(Transaction Monitor). The app is used internally by operations teams to query, filter,
and manage financial transactions.
Style: clean enterprise UI, white/light gray backgrounds, blue primary color,
subtle shadows, no gradients, no decorative illustrations.

---
## GLOBAL LAYOUT
- Sticky top navigation bar, full width, primary blue background (#1976d2 or similar)
  - Left: wallet icon + app title "Monitor de Transacciones" in white, 18px semibold
  - Height: 64px
- Main content area: light gray background (#f5f5f5), full height below navbar
- Max content width: 1400px, centered, horizontal padding 24px

## SCREEN 1 — Transaction List
...
[prompt completo detallando columnas de tabla, filtros, paginación, estados y badges]

## SCREEN 2 — Transaction Detail
...
[prompt completo detallando cards, historial de eventos, diálogo de reproceso y snackbar]

## DESIGN TOKENS
- Primary color: #1976d2
- Surface: #ffffff
- Background: #f5f5f5
- Error: #d32f2f
- Font family: Roboto
```

### Resultado obtenido

Stitch generó los mockups que se incluyen en este repositorio:

**Pantalla de listado**
![Listado de transacciones](public/transaction_list_monitor.png)

**Pantalla de detalle**
![Detalle de transacción](public/transaction_detail_view.png)

### Qué se aceptó, modificó y descartó

| Aspecto | Decisión |
|---|---|
| Layout general (navbar, fondo gris, cards) | Aceptado sin cambios |
| Paleta de colores y tokens de diseño | Aceptado; implementado como variables CSS (`--color-error`, clases globales de badge) |
| Badges de estado (colores, forma de píldora) | Aceptado; traducido directamente a clases Tailwind |
| Columnas y orden de la tabla | Aceptado |
| Diseño del detalle con cards | Aceptado; adaptado a dos columnas en desktop con Tailwind Grid |
| Indicadores de ordenación en columnas | Descartado (fuera del scope de esta entrega) |

### Cómo se validó

El mockup se usó como referencia visual durante el desarrollo. Al finalizar cada pantalla se comparó visualmente con el diseño generado para verificar la fidelidad de colores, espaciados y comportamiento de los estados.

---

## Minimax 2.7 con OpenCode — Asistencia en código

### Para qué se utilizó

Para acelerar la creación de código base (boilerplate) en áreas repetitivas, manteniendo el control sobre las decisiones de arquitectura.

---

### 1. Interfaces del dominio

**Prompt utilizado:**

```
Given this Supabase table schema for a transaction monitoring system:

transactions: id (uuid), external_id (uuid), type (text), source_system (text),
status (text), received_at (timestamptz), last_updated (timestamptz),
created_at (timestamptz), error_message (text nullable), payload (jsonb nullable)

transaction_events: id (uuid), transaction_id (uuid), timestamp (timestamptz),
status (text), message (text), actor (text nullable)

Generate TypeScript interfaces for both tables. Use strict types where possible.
Keep it minimal — only the fields above, no extra utility types.
```

**Qué se aceptó:** la estructura base de `Transaction` y `TransactionEvent`.

**Qué se modificó:** se añadieron las interfaces de filtros (`TransactionFilters`, `FiltersSnapshot`) y la interfaz del diálogo (`ConfirmDialogData`) de forma manual, ya que son contratos propios de la aplicación, no del esquema de base de datos.

**Cómo se validó:** se comparó con el esquema real de Supabase y se verificó que los tipos encajaran con los datos reales recibidos de la API.

---

### 2. Componente `DataTable<T>` reutilizable

**Prompt utilizado:**

```
Create a minimal generic Angular 22 standalone DataTable component.
Requirements:
- Accepts rows: T[], columns: ColumnDef<T>[], loading, hasError, total,
  pageIndex, pageSize, pageSizeOptions, showActions, ariaLabel, emptyMessage as inputs
- Emits: pageChange (PageEvent), rowAction (T), retry, clearFilters as outputs
- Uses Angular Material MatPaginator and MatProgressBar
- Uses ChangeDetectionStrategy.OnPush
- Shows a progress bar when loading, an error state with retry button,
  an empty state with clear-filters button, and the table otherwise
- Do NOT include any domain-specific logic (no Transaction type references)
- Keep the template simple — render cell values via a cellValue(row, col) method
```

**Qué se aceptó:** la estructura del componente, el tipo `ColumnDef<T>` y el template base.

**Qué se modificó:**
- Se separó `ColumnDef` a su propio archivo en `src/shared/interfaces/`
- Se ajustó el template para usar el control flow `@if / @for` en lugar de `*ngIf / *ngFor`
- Se corrigió la lógica de `cellValue` para manejar el caso `col.cell` vs `col.field`
- Se extrajo la lógica de celdas a un método privado `getColumnValue`

**Qué se descartó:** el componente de fila interno que Minimax generó en el mismo archivo; se eliminó y la lógica se integró directamente en el template.

**Cómo se validó:** se escribieron pruebas unitarias para el componente cubriendo los cuatro estados (loading, error, empty, data) y la emisión de eventos.

---

### 3. Peticiones HTTP con `httpResource` y PostgREST

**Prompt utilizado:**

```
Show me how to use Angular's httpResource (Angular 19+) to call a Supabase PostgREST
REST API. Requirements:
- Build the URL manually using URLSearchParams (no Supabase JS client)
- Pass apikey header using a publishable key from an environment file
- The factory function should accept a Signal<Filters | null> and return undefined
  when filters is null (to prevent the request from firing)
- Show how to get the total count using a HEAD request and content-range header
- Use HttpClient for the HEAD request since httpResource doesn't support HEAD
```

**Qué se aceptó:** el patrón general de construcción de URL con `URLSearchParams` y el uso de `httpResource` con factory que devuelve `undefined`.

**Qué se modificó:**
- La lógica de construcción de filtros (`_filterQuery`) se reescribió para manejar correctamente la búsqueda por UUID y el filtrado por rango de fechas
- El count se separó a un observable con `HttpClient` + `toSignal` para poder reaccionar al signal `_filterOnlySignal` (sin paginación) de forma independiente

**Cómo se validó:** se verificó en el inspector de red del navegador que las URLs generadas coincidieran con la sintaxis esperada de PostgREST (`eq.`, `gte.`, `lte.`) y que el conteo se leyera correctamente del header `content-range`.

---

### 4. Pruebas unitarias

**Prompt utilizado:**

```
Generate the skeleton of a Vitest unit test file for this Angular component.
I'll fill in the assertions myself. Focus on:
- Setting up TestBed with the minimum required providers and mocks
- A setup() helper function that returns the fixture, component, and spies
- One describe block with it() stubs for: creates component, renders content,
  handles loading state, handles error state, handles empty state
Do not write the actual test logic — just the structure and mock setup.
```

**Qué se aceptó:** la estructura de `TestBed.configureTestingModule`, el patrón de función `setup()` y los nombres de los casos de prueba.

**Qué se modificó:**
- Los mocks de `httpResource` requirieron un patrón específico (`WritableSignal` que simula `.value()`, `.isLoading()`, `.error()`) que la IA no generó correctamente en el primer intento
- Se añadieron casos de prueba adicionales para validación de filtros (UUID inválido, fechas invertidas), que no estaban en el esqueleto original
- Los mocks de `MatDialog` y `Router` se ajustaron para que los spies fueran accesibles desde los tests

**Qué se descartó:** el uso de `jasmine.createSpy` (Minimax generó código Jasmine); se reemplazó completamente con `vi.fn()` de Vitest.

**Cómo se validó:** se ejecutó `pnpm test` y se revisó la cobertura de ramas para identificar rutas no cubiertas. La cobertura final superó el 98% en statements y el 90% en branches.

---

### 5. Componente `ConfirmDialog`

**Prompt utilizado:**

```
Create a minimal Angular Material confirm dialog component.
- Standalone component in src/shared/confirm-dialog/
- Receives data via MAT_DIALOG_DATA: { title, message, confirmLabel?, cancelLabel? }
- Template: mat-dialog-title, mat-dialog-content, mat-dialog-actions with
  a cancel button (mat-dialog-close) and a confirm button ([mat-dialog-close]="true")
- Export the ConfirmDialogData interface separately
- No extra logic in the component class
```

**Qué se aceptó:** la estructura del componente y la separación de `ConfirmDialogData` a su propia interfaz.

**Qué se modificó:**
- Se añadió `ChangeDetectionStrategy.OnPush` (omitido en la propuesta original)
- Se añadió `type="button"` a ambos botones para evitar submit accidental en formularios
- La propuesta original incluía el template inline en la clase; se separó a `confirm-dialog.html`

**Cómo se validó:** se abrió el diálogo desde la pantalla de detalle en el navegador y se verificó el comportamiento de cancelar y confirmar. Se añadieron pruebas unitarias para cubrir ambos flujos de cierre.

---

## Decisiones técnicas propias 

Las siguientes decisiones no fueron sugeridas por ninguna herramienta de IA:

- **Elección de `httpResource`** en lugar de `HttpClient` + observables para todas las peticiones reactivas
- **Patrón `computed<Filters | null>`** para bloquear peticiones con filtros inválidos aprovechando el comportamiento de `httpResource` con `undefined`
- **`TransactionFiltersState` como servicio root** para persistir filtros entre navegaciones
- **Separación de `_baseFilters` / `_filtersSignal` / `_filterOnlySignal`** para eliminar duplicación de lógica de validación
- **Uso de `ShowOnDirtyErrorStateMatcher`** para mostrar el error de UUID mientras se escribe, sin esperar al blur
- **`subscriptSizing="fixed"` / `"dynamic"` por campo** para mantener alturas consistentes en la fila de filtros sin romper la alineación del botón "Limpiar"
- **Contador de resultados vía `HEAD` + `content-range`** en lugar de una segunda query de conteo
- Estructura de carpetas del proyecto y convenciones de nomenclatura de archivos
