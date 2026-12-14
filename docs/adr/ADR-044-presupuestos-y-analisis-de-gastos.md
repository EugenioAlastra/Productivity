# ADR-044 — Presupuestos y análisis de gastos

## Estado

Aceptada — 14/12/2026.

## Contexto

Los movimientos no tienen categorías propias: se agrupan por descripción y
clasificación (ADR-027). Se pidieron presupuestos por categoría, resúmenes de
1, 3 o 6 meses en PDF con el estilo de la app y comparación entre meses y
gastos.

## Decisión

- `Budget` reutiliza la tabla existente: mensual recurrente
  (`periodKey: "recurring"`), limitado por descripción (sin distinguir
  mayúsculas), por clasificación o al total. Estado `ok`/`warning`/`over`
  según `warningPercent`.
- `financeReports.ts` calcula totales por mes, categorías con su evolución,
  clasificaciones, mayores gastos y comparación entre dos meses. Todo es
  derivado: no se guardan reportes.
- PDF con jsPDF 4 dibujado a mano con la paleta vigente (fondo, superficies,
  acento) y cargado sólo al exportar para no pesar en la carga inicial.

## Consecuencias

- Se agrega la dependencia `jspdf` (sin vulnerabilidades conocidas en 4.2.1).
- Las fuentes estándar del PDF cubren español; emojis no se dibujan.
