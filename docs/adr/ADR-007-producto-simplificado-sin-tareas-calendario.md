# ADR-007 — Producto simplificado sin Tasks ni Calendar

## Estado

Aceptada el 2026-07-28.

## Decisión

Productivity se concentra en Today, Goals, Habits, Finance, Progress y Settings. Tasks, Calendar, Google Calendar, Google Tasks e importación de cronogramas dejan de ser funciones del producto.

Today resume hábitos programados, finanzas del mes y progreso general. Cada objetivo activo tiene el mismo peso. El estado general promedia áreas con igual peso y usa brechas configurables de 5 y 20 puntos.

## Persistencia

Dexie v6 no elimina tareas ni eventos históricos. Conserva sus tablas para evitar pérdida irreversible, pero ningún componente las consulta y la exportación activa las excluye. Los pesos persistidos se normalizan sólo como compatibilidad.

## Consecuencias

- No se solicitan permisos Google ni quedan adaptadores o dependencias OCR/PDF.
- Completar un objetivo es la única fuente de progreso real.
- Añadir, archivar, restaurar o eliminar objetivos redistribuye pesos automáticamente.
- Recuperar funciones históricas requeriría una nueva decisión de producto.

## Revisión (R-116)

Las tareas vuelven sólo como pasos de un objetivo; ver ADR-050.
