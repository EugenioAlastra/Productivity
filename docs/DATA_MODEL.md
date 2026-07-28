# Modelo de datos inicial

## Identidad y configuración

- `Account`, `Profile`, `Preference`, `Consent`, `Invitation`.
- Perfil confirmado e `Inference` permanecen separados.

## Organización

- `Area` → `Project` → `Objective` → `Milestone` → `Task` → `TimeBlock`.
- Los niveles son opcionales y una tarea puede ser independiente.
- `InternalEvent`, `Calendar`, `ExternalEventLink` modelan eventos sin confundirlos con bloques flexibles.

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

