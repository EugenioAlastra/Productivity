# Modelo de datos inicial

## Identidad y configuración

- `Account`, `Profile`, `Preference`, `Consent`, `Invitation`.
- Perfil confirmado e `Inference` permanecen separados.

## Organización

- `Area` → `Project` → `Objective` → `Milestone` → `Task` → `TimeBlock`.
- Los niveles son opcionales y una tarea puede ser independiente.
- `InternalEvent`, `Calendar`, `ExternalEventLink` modelan eventos sin confundirlos con bloques flexibles.
- `AreaQuarterPlan` conserva el estado deseado de un área por trimestre.
- `Milestone` representa hitos explícitos asociados a trimestre.
- `Task.scheduledDate` y `Task.scheduledTime` representan ejecución; `dueDate` conserva el límite.
- Proyectos multitrimestrales usan `quarterIds`.

## Rueda de la vida

- `MonthlyLifeReview` identifica la fotografía mensual del perfil.
- `MonthlyAreaRating` guarda score entero, nota y snapshots históricos de nombre/descripción.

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
