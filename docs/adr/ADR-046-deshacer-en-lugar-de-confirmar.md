# ADR-046 — Deshacer en lugar de confirmar

## Estado

Aceptada — 14/12/2026. Ajusta ADR-041.

## Decisión

- Eliminar movimientos, inversiones, objetivos, hábitos (con sus registros),
  presupuestos y pausas; archivar áreas; reabrir objetivos y reiniciar
  finanzas se ejecutan de inmediato y muestran un aviso con "Deshacer".
- `runWithUndo` toma una instantánea de lo que cambia y la restaura; el aviso
  vive en una región `role="status"` y dura unos segundos.
- `ConfirmHost` se conserva para propuestas que requieren revisión explícita
  (importar un respaldo usa su propio diálogo de propuesta).

## Consecuencias

- Menos fricción y recuperación ante toques accidentales, incluido el
  borrado de hábitos que antes eliminaba sus registros sin aviso.
