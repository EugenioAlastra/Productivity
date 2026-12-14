# ADR-042 — Modo especial y hábitos medibles

## Estado

Aceptada — 14/12/2026.

## Contexto

La especificación pide días de descanso o modo especial (viaje, enfermedad,
exámenes) que no rompan rachas, y hábitos de cantidad o para reducir. Los
nombres, metas y unidades los escribe cada usuario.

## Decisión

- Nueva entidad `RestPeriod { startDate, endDate, reason, note? }` en la tabla
  `restPeriods` (Dexie v10), sincronizada como el resto. Un día dentro de un
  período no programa hábitos: `habitStreak` y `habitBestStreak` lo saltan sin
  sumar ni cortar, y el historial lo marca `rest`.
- `Habit.kind` (`check` por defecto, `quantity`, `reduce`), `target` y `unit`
  libres. `HabitLog.value` guarda lo registrado; `completed` se calcula al
  guardar (`quantity`: valor ≥ meta; `reduce`: valor ≤ límite), así rachas,
  historial y servidor siguen leyendo sólo `completed`.
- El resumen semanal compara los últimos siete días con los siete anteriores
  y excluye los días pausados.

## Consecuencias

- Datos anteriores siguen válidos: sin `kind` el hábito es de sí/no.
- Un hábito para reducir sólo cuenta como cumplido cuando se registra (aunque
  sea 0); no registrar no se interpreta como éxito.
