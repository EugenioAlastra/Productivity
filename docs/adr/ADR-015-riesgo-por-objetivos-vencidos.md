# ADR-015 — Riesgo por objetivos vencidos

## Estado

Aceptada — 02/08/2026.

## Contexto

El estado de un área se calculaba comparando el progreso real con una curva de progreso esperado. Esto podía mostrar `At risk` aunque todos sus objetivos todavía estuvieran dentro de plazo.

## Decisión

Un área se clasifica `At risk` únicamente cuando, para la fecha de corte consultada, existe al menos un objetivo activo que no está cumplido y cuya fecha límite es anterior a esa fecha de corte.

El día de vencimiento se considera todavía vigente. Si todos los objetivos activos están cumplidos, el estado es `completed`; si no existe ningún vencido incumplido, es `on-track`. Los estados `on-track`, `ahead` y `completed` comparten presentación verde; `at-risk` conserva la presentación roja.

La misma regla se consume en tarjetas de Goals, encabezado de detalle, resumen de Today, tarjetas de Progress, rueda de vida y snapshots nuevos. Para consultas históricas se evalúa el cumplimiento a la fecha de corte, no sólo el estado actual.

## Consecuencias

- La curva esperada continúa visible como información, pero deja de determinar el riesgo.
- Un objetivo pendiente cambia el área a riesgo recién al día siguiente de su fecha límite.
- Los snapshots nuevos almacenan esta clasificación; la interfaz recalcula el estado disponible para evitar depender de snapshots creados con la regla anterior.
- La regla queda cubierta por pruebas de fecha límite, vencimiento, ausencia de vencidos y cumplimiento total.
