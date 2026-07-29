# Modelo de datos inicial

## Identidad y configuración

- `Account`, `Profile`, `Preference`, `Consent`, `Invitation`.
- Perfil confirmado e `Inference` permanecen separados.

## Organización

- `Area` → resultado trimestral → `Project` (Objetivo/Goal) → `Habit`.
- Tasks y Calendar ya no forman parte del producto activo.
- `AreaQuarterPlan` conserva el estado deseado de un área por trimestre.
- `Milestone` se conserva sólo como tabla histórica de compatibilidad; Dexie v5 lo convierte en objetivo con el mismo ID.
- Proyectos multitrimestrales usan `quarterIds`.

## Progreso por áreas

- El nivel de 0 a 10 es `progresoPonderado / 10`; no admite entrada subjetiva.
- `completedAt`, `endDate` y `originalEndDate` sostienen cálculo e historial.
- Cada objetivo activo pesa `100 / cantidad de objetivos activos`; `weight` queda como campo derivado de compatibilidad.
- `MonthlyLifeReview` y `MonthlyAreaRating` se conservan para snapshots históricos anteriores y compatibilidad; la interfaz no permite editarlos.
- `AreaProgressSnapshot` consolida progreso real/esperado, estado y conteos mensuales para que ediciones o eliminaciones posteriores no reescriban meses ya observados.

## Salud

- `WorkoutRoutine`, `ExerciseSession`, `SleepLog`, `NutritionLog` y `WellbeingLog` permanecen en Dexie por compatibilidad.
- La interfaz Salud fue retirada en R3. La migración v4 no elimina ni modifica esos registros.

## Finanzas

- `FinancialTransaction` usa `amountMinor` entero para evitar errores decimales.
- `classification` admite `fixed`, `variable`, `smallExpense` u `occasional`, validado según ingreso o gasto.
- `FinancialCategory`, `Budget` y `FinancialGoal` conservan relaciones históricas y estados archivados.
- No existen credenciales bancarias ni movimientos reales de dinero.

## Migración v3

- Es aditiva y conserva tablas, registros e IDs anteriores.
- Asigna año a áreas existentes.
- Asigna `quarterIds` a proyectos según su fecha final.
- Copia `dueDate` a `scheduledDate` cuando la fecha de ejecución anterior estaba implícita.
- Asigna trimestre a tareas con fecha sin borrar `dueDate`.
- No modifica `Profile.onboardingDone`.

## Migración v4

- Agrega el índice y campo opcional `classification` a movimientos financieros.
- Solamente clasifica como `fixed` movimientos anteriores marcados como recurrentes.
- Cuando no existe inferencia segura, mantiene la clasificación vacía para revisión.
- Conserva movimientos, evaluaciones, áreas, relaciones y todas las tablas históricas de Salud.

## Ejecución

## Migración v6

- Conserva íntegramente `tasks` y `calendarEvents`, incluidos IDs y vínculos históricos.
- Ninguna de esas tablas se consulta desde la interfaz ni se incluye en la exportación activa.
- Redistribuye `weight` por igual entre objetivos activos de área y trimestre.
- No modifica `completedAt`, snapshots mensuales ni onboarding.

## Migración v5

- Convierte cada `Milestone` histórico en `Project` compatible si su ID todavía no existe.
- Conserva ID, área, trimestre, fecha prevista, estado, `completedAt` y creación.
- Distribuye pesos iguales sólo cuando ningún objetivo del área tenía peso.
- Añade origen local/Google e índices compuestos por cuenta e ID remoto.
- No elimina tablas, snapshots ni modifica `Profile.onboardingDone`.

- `Habit`, `HabitLog`, `FocusSession`, `UnexpectedEvent`, `AutomationRule`, `Suggestion`, `Decision`.

## Importación

- `ImportedFile`, `FileVersion`, `ImportJob`, `InterpretedItem`, `InterpretationDoubt`, `GroupedOperation`.

## Plataforma

- `SyncOperation`, `SyncConflict`, `NotificationPreference`, `AnalyticsEvent`, `Survey`, `Feedback`, `AdminAudit`, `ExportRequest`, `DeletionRequest`.

## Reglas transversales

- UUID generado en cliente.
- Tiempos almacenados como ISO 8601 UTC y zona IANA conservada para recurrencias.
- Borrado lógico solo cuando se requiera sincronización o deshacer; eliminación definitiva disponible.
- Contenido personal no se incluye en eventos analíticos.
- Toda inferencia tiene `pending`, `confirmed`, `rejected` o `corrected`.

## Sincronización single-user preparada

- `SyncRecord` envuelve cada entidad con `id`, `ownerId`, `entityType`, `payload`, `createdAt`, `updatedAt`, `deletedAt` y `syncStatus`.
- La identidad no depende de título, fecha ni importe; los UUID del cliente evitan colisiones.
- La última escritura válida prevalece. Un `deletedAt` posterior prevalece sobre una copia activa y evita resurrecciones.
- `productivity_migrations` registra `owner:dexie-vN` para que la carga inicial sea idempotente.
- El esquema remoto está en `docs/backend/supabase.sql`. La escritura remota y migración no se activan hasta disponer de autenticación y RLS verificadas.

## Migración v8

- `UsdHoldings` conserva el ahorro manual en USD y su fecha de actualización.
- `UsdInvestment` conserva nombre, categoría opcional, capital invertido, valor actual, fecha de actualización y nota opcional.
- Ambas entidades permanecen separadas de `FinancialTransaction`; no existe conversión automática entre ARS y USD.
- La migración es aditiva y conserva todos los movimientos existentes.
