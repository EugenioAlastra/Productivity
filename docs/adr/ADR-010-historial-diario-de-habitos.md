# ADR-010: historial diario de hábitos

## Estado

Aceptado.

## Decisión

Habits calcula una serie diaria desde el inicio del trimestre o la fecha de creación del primer hábito activo, la que resulte posterior, hasta la fecha actual. Para cada día divide hábitos programados y cumplidos por hábitos programados totales.

La serie se deriva de `Habit` y `HabitLog`; no agrega snapshots ni modifica registros al visualizarla.

## Consecuencias

- Los días programados sin cumplimientos aparecen como 0%.
- Marcar o desmarcar un hábito actualiza la serie mediante las consultas reactivas existentes.
- Las fechas futuras nunca forman parte del historial.
- En pantallas estrechas el gráfico conserva todos los puntos mediante desplazamiento horizontal.
