# ADR-022 — Días específicos en hábitos semanales

## Contexto

La frecuencia `weekly-count` definía una cantidad objetivo, pero mostraba el hábito todos los días y no permitía indicar en cuáles debía cumplirse.

## Decisión

El formulario ofrece, sólo para `weekly-count`, siete botones bilingües de lunes a domingo. La selección es opcional y nunca puede superar `weeklyTarget`. Si el objetivo disminuye, se conservan únicamente los primeros días seleccionados hasta el nuevo límite.

`daysOfWeek` se persiste únicamente cuando hay una selección. La regla central `isHabitScheduled` limita Today y el historial a esos días. Los hábitos existentes o nuevos sin días elegidos conservan el comportamiento semanal flexible anterior.

## Consecuencias

- El cambio es compatible con los registros existentes y no requiere migración de Dexie.
- Today, Habits y las estadísticas comparten la misma regla de calendario.
- El denominador diario de `Habit completion` incluye exclusivamente los hábitos devueltos por esa regla para la fecha del punto.
- El límite y el estado se comunican con botones deshabilitados y `aria-pressed`.
