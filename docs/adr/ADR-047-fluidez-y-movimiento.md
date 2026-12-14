# ADR-047 — Fluidez y movimiento

## Estado

Aceptada — 14/12/2026.

## Decisión

- Transición entre secciones con View Transitions cuando existe y entrada
  escalonada de paneles; diálogos con entrada animada (hoja inferior en
  móvil); check de hábitos, botones y barra inferior con respuesta visual;
  barras de progreso animadas.
- Todo el movimiento depende de `prefers-reduced-motion: no-preference` y del
  ajuste "Animaciones" del perfil (`data-motion` en `<html>`).
- Las animaciones usan `animation-fill-mode: backwards` para no dejar
  transformaciones activas y los diálogos se renderizan en un portal en
  `<body>`: un ancestro animado nunca atrapa la capa fija.
- La vibración al completar un hábito es opcional (`hapticsEnabled`).
