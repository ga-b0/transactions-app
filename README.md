# Monitor de Transacciones

Panel de monitoreo de transacciones financieras para equipos de operaciones. Permite consultar, filtrar y ver el detalle de transacciones financieras, incluyendo su historial de eventos y la capacidad de enviarlas a reproceso.

## Capturas de pantalla

### Listado de transacciones
![Listado de transacciones](public/transactions.png)

### Detalle de transacción
![Detalle de transacción](public/details.png)

## Stack tecnológico

| Tecnología | Versión | Rol |
|---|---|---|
| Angular | 22 | Framework principal, standalone components con Signals |
| Angular Material | 22 | Componentes de UI (tablas, formularios, diálogos) |
| Tailwind CSS | v4 | Utilidades de espaciado y layout |
| Supabase (PostgREST) | — | Backend y base de datos vía REST API |
| Vitest | 4.x | Pruebas unitarias |

## Requisitos previos

| Herramienta | Versión mínima |
|---|---|
| Node.js | 20 LTS |
| pnpm | 11.x |

Para instalar pnpm si no lo tienes:

```bash
npm install -g pnpm
```

## Instalación

```bash
git clone https://github.com/ga-b0/transactions-app.git
cd transactions-app
pnpm install
```

## Configuración

Los archivos de entorno no están en el repositorio (están en `.gitignore`). Copia las plantillas incluidas y rellena tus credenciales de Supabase:

```bash
cp src/environments/environment.example.ts src/environments/environment.ts
cp src/environments/environment.development.example.ts src/environments/environment.development.ts
```

Edita ambos archivos con tu URL y tu **anon key** de Supabase:

```typescript
export const environment = {
  production: false,          // true en environment.ts
  supabase: {
    url: 'https://<tu-proyecto>.supabase.co',
    apiKey: '<tu-anon-key>',
  },
}
```

> La `apiKey` es la **anon key** (clave publicable) de Supabase. No requiere ocultarse como variable de entorno del sistema operativo.

> Si recibiste las credenciales por otro canal, úsalas directamente en los archivos copiados.

## Comandos

```bash
pnpm start        # Servidor de desarrollo en http://localhost:4200
pnpm build        # Build de producción (salida en dist/)
pnpm test         # Ejecutar pruebas con cobertura
pnpm lint         # Análisis estático con ESLint
pnpm format       # Formatear código con Prettier
```

Para ejecutar un archivo de prueba específico:

```bash
pnpm vitest run src/ruta/al/archivo.spec.ts
```

## Pantallas y flujo

### Pantalla 1 — Listado (`/`)

Punto de entrada de la aplicación. Muestra una tabla paginada de transacciones con los siguientes controles:

- **Filtros**: estado, tipo, sistema origen, búsqueda por ID externo (UUID), rango de fechas y botón "Limpiar"
- **Tabla**: columnas ID, ID externo, tipo, sistema origen, estado (badge de color), fechas y acción de ver detalle
- **Paginación**: selector de filas por página (10 / 25 / 50), contador total y botones primera/anterior/siguiente/última página

**Flujo de filtros:** los cambios en el formulario disparan automáticamente una nueva petición HTTP (con debounce de 300 ms). Si el UUID es inválido o el rango de fechas está invertido, la petición no se realiza y se muestra el error correspondiente. Los filtros activos sobreviven la navegación hacia el detalle y de vuelta al listado.

**Estados de la tabla:** cargando (barra de progreso), error con botón reintentar, vacío con botón limpiar filtros, y datos normales.

### Pantalla 2 — Detalle (`/transactions/:id`)

Vista de detalle de una transacción individual. Muestra:

- **Cabecera**: botón volver, UUID de la transacción, badge de estado y — si el estado es `FAILED` — botón "Reprocesar"
- **Información general**: ID externo, tipo, sistema origen y tres fechas (recibido, última actualización, creado)
- **Error** *(solo si existe)*: mensaje de error con borde rojo lateral
- **Payload** *(solo si existe)*: JSON formateado en bloque `<pre>`
- **Historial de eventos**: lista cronológica de los eventos asociados a la transacción

**Flujo de reproceso:** al pulsar "Reprocesar" se abre un diálogo de confirmación. Si el usuario confirma, se realiza un `PATCH` a Supabase para cambiar el estado a `REPROCESSING`. El resultado se comunica con un snackbar (éxito o error) y los recursos de transacción y eventos se recargan automáticamente.

## Arquitectura

### Consumo de datos (PostgREST)

Supabase se consume directamente vía su **API REST** (PostgREST) — el cliente JS de Supabase no está instalado. Los servicios construyen las URLs manualmente con `URLSearchParams` y pasan el header `apikey`:

```typescript
data = httpResource<Transaction[]>(() => ({
  url: `${baseUrl}/rest/v1/transactions?${params}`,
  headers: { apikey: environment.supabase.apiKey },
}))
```

Cuando la función factory devuelve `undefined`, `httpResource` queda inactivo (no realiza ninguna petición), lo que se aprovecha para cancelar peticiones con filtros inválidos.

### Estado reactivo sin NgRx

El estado vive en Signals. El flujo de la pantalla de listado es:

```
FormGroup
  → toSignal(valueChanges.pipe(debounceTime(300)))
  → computed<Filters | null>   ← devuelve null si hay validación fallida
  → httpResource                ← se re-ejecuta automáticamente
```

Los filtros activos se persisten en `TransactionFiltersState` (servicio root-level) para sobrevivir la navegación.

### Estructura del proyecto

```
src/
├── app/                    # Componente raíz, rutas y configuración
├── environments/           # Variables de entorno por ambiente
├── shared/                 # Componentes reutilizables
│   ├── data-table/         # Tabla genérica paginada (DataTable<T>)
│   └── confirm-dialog/     # Diálogo de confirmación desacoplado
├── transactions/           # Feature principal
│   ├── detail/             # Vista de detalle
│   ├── enums/              # TransactionStatus, TransactionType, SourceSystem
│   ├── interfaces/         # Contratos del dominio
│   ├── list/               # Vista de listado con filtros
│   └── services/           # TransactionsService, TransactionFiltersState
└── utils/                  # Validadores reutilizables (uuid, date-range)
```

## Decisiones técnicas

**`httpResource` en lugar de `HttpClient` directo** — Angular 19+ introduce `httpResource`, que integra el ciclo de vida del recurso (isLoading, hasValue, error, reload) directamente con Signals. Eliminar la necesidad de observables y suscripciones manuales simplifica los componentes y hace el estado más predecible.

**PostgREST directo sin cliente Supabase** — El cliente JS de Supabase añade abstracciones (realtime, auth, storage) que esta aplicación no necesita. Usar la API REST directamente mantiene la dependencia mínima y el código explícito.

**`computed<Filters | null>`** — Devolver `null` desde el signal de filtros (en lugar de un objeto con valores vacíos) aprovecha el comportamiento de `httpResource`: cuando la factory devuelve `undefined`/`null`, la petición no se realiza. Es la forma idiomática de cancelar peticiones reactivamente sin condicionales imperativos.

**Contador de resultados con `HEAD` + `content-range`** — PostgREST devuelve el total de registros en el header `content-range` de una petición `HEAD`. Esto evita una segunda query `SELECT COUNT(*)` y es la forma estándar de paginación en PostgREST.

**`TransactionFiltersState` (servicio root)** — El estado de filtros se persiste en un servicio en lugar de en el componente para que sobreviva la navegación hacia el detalle y de regreso. La alternativa (parámetros de URL o `localStorage`) añade complejidad sin beneficio claro en este scope.

**`DataTable<T>` genérico** — La tabla acepta `ColumnDef<T>[]` para ser reutilizable con cualquier tipo de dato. `cssClass` y `cell` son funciones en lugar de valores fijos, lo que permite lógica dinámica por fila sin acoplar el componente al dominio.

## Supuestos

- La autenticación está fuera del scope; se usa directamente la `anon key` de Supabase.
- Las fechas de filtro se interpretan como días completos en UTC: `dateFrom` filtra con `gte`, `dateTo` con `lte`. Transacciones con timestamp intradiario en UTC pueden quedar fuera del rango si la zona horaria local difiere.
- El campo `external_id` es el identificador de negocio con formato UUID; la búsqueda por texto libre es exclusivamente por este campo.
- La acción de reproceso actualiza `status` a `REPROCESSING` vía `PATCH`; la lógica de procesamiento real es responsabilidad del backend.
- La tabla `transaction_events` es de solo lectura desde la aplicación; el backend es el responsable de insertar eventos.
- El número de columnas y la estructura de la tabla se asumen estables; no hay soporte para columnas configurables por el usuario.

## Pendientes y mejoras futuras

| Área | Descripción |
|---|---|
| Autenticación | Integrar login y tokens de usuario; usar RLS en Supabase en lugar de anon key |
| Ordenación | Permitir ordenar por columna haciendo clic en el header de la tabla |
| Búsqueda de texto libre | Ampliar el filtro de búsqueda a campos como `type` o `source_system` además del UUID |
| Exportación | Añadir exportación de resultados a CSV |
| Realtime | Suscribirse a cambios vía Supabase Realtime para actualizar la tabla sin recargar manualmente |
| Accesibilidad | Auditoría completa con axe-core y ajustes para WCAG AA |
