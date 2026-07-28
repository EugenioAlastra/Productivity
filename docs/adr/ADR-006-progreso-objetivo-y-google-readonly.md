# ADR-006 — Progreso objetivo y Google de solo lectura

## Estado

Aceptada el 2026-07-28.

## Decisión

Productivity usa un único concepto Objetivo/Goal. Cada objetivo es binario y aporta su peso sólo cuando fue confirmado como completado. El progreso esperado interpola linealmente entre el inicio del trimestre, las fechas previstas con su peso acumulado y el cierre. Una tolerancia centralizada de 5 puntos evita cambios de estado por diferencias mínimas.

Los hitos históricos se convierten aditivamente en objetivos conservando su ID. La tabla anterior queda para compatibilidad y no se vuelve a mostrar.

Google es fuente de verdad para sus elementos. Calendar y Tasks se importan mediante scopes `calendar.readonly` y `tasks.readonly`; ninguna creación, edición o eliminación local dispara una petición de escritura.

## Consecuencias

- Completar tareas no completa objetivos.
- Reabrir un objetivo revierte inmediatamente su aporte.
- Eventos y tareas Google son de solo lectura y se abren en Google para modificarse.
- La PWA sincroniza abierta, al conectar, al recuperar foco y periódicamente; cerrada no garantiza segundo plano permanente.
- La integración real sigue requiriendo OAuth y validación con una cuenta autorizada.
