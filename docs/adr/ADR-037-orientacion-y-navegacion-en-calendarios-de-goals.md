# ADR-037: orientación y navegación en calendarios de Goals

## Estado

Aceptada, verificada y desplegada — 31/08/2026.

## Contexto

Los calendarios trimestrales de ADR-035 y ADR-036 permiten localizar fechas con
objetivos, pero el usuario necesita reconocer inmediatamente el día actual,
entender cuánto completó de la carga de cada fecha y pasar del resumen diario a
la tarjeta operable del objetivo sin buscarla manualmente en las áreas.

## Decisión

- La fecha local de hoy conserva `aria-current="date"` y suma un contorno y un
  punto superior con el color de acento. La marca aparece aunque hoy no tenga
  objetivos.
- Cada fecha con objetivos muestra `cumplidos/total` junto al icono de objetivo.
  `goalCompletionSummary` excluye archivados y centraliza el cálculo.
- El texto accesible de la fecha anuncia objetivos asignados, relación cumplida
  y condición de día actual cuando corresponda.
- Cada objetivo del diálogo diario se convierte en un botón interno con nombre,
  estado e indicador de navegación.
- En un calendario particular, seleccionar el objetivo cierra el calendario y
  enfoca su tarjeta en el roadmap del área.
- En el calendario global, seleccionar el objetivo abre su área mediante la
  navegación de Goals y enfoca la tarjeta correspondiente. Atrás conserva el
  calendario global como nivel previo.

## Consecuencias

- La orientación y el ratio se mantienen idénticos en ambos calendarios porque
  forman parte del componente compartido.
- El calendario sigue sin mutar información: completar o editar un objetivo se
  realiza en su tarjeta, no en el diálogo diario.
- No se requieren migraciones, nuevas tablas ni dependencias.

## Verificación

- 72 pruebas unitarias, incluida la relación de dos objetivos cumplidos sobre
  tres visibles y la exclusión de un archivado.
- 4 E2E en móvil y escritorio verifican el marcador de hoy, ratios `1/2` y
  `0/2`, navegación desde calendario particular y global, área destino y foco.
- `lint`, `typecheck` y build aprobados localmente.
- Vercel publicó `dpl_BMAiAUuTRGgVdd2aDwy3KXC4oaKc` con estado `READY`. El
  alias estable, el service worker y los assets respondieron HTTP 200; el bundle
  público contiene `goal-calendar-today-marker`, `goal-calendar-marker` y
  `goal-date-link` con sus estilos correspondientes.
