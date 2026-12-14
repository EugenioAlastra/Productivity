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

## Revisión (R-109)

El fundido entre secciones se percibía como un parpadeo. Se reemplaza por un
deslizamiento direccional con la View Transitions API: la sección nueva entra
desde el lado de la pestaña elegida (derecha si está más adelante en el menú,
izquierda si está antes) y la anterior sale hacia el lado opuesto. El menú
inferior, la barra lateral y el botón de configuración tienen su propio nombre
de transición y no se animan, así que quedan fijos. Un indicador se desliza
bajo la pestaña activa. Las páginas se precargan en segundo plano para que no
aparezca el estado de carga al cambiar. Sin soporte de View Transitions se usa
una animación CSS equivalente; con movimiento reducido no hay animación.
