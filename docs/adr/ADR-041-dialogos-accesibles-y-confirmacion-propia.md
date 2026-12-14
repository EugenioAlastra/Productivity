# ADR-041 — Diálogos accesibles y confirmación propia

## Estado

Aceptada — 13/12/2026.

## Contexto

Los diálogos no se cerraban con Escape, el foco podía salir del diálogo y no
volvía al botón que lo abrió. Las eliminaciones usaban `window.confirm`, que
rompe la estética de la PWA instalada, no se traduce y no distingue acciones
reversibles (archivar) de destructivas. Los gráficos tenían nombre accesible
pero no comunicaban sus valores.

## Decisión

- `Modal`: Escape cierra sólo el diálogo superior, el foco entra al abrir,
  Tab queda contenido, el foco vuelve al disparador al cerrar y el primer
  encabezado nombra el diálogo (`aria-labelledby`).
- `confirmAction()` + `<ConfirmHost>`: confirmación con `role="alertdialog"`,
  foco inicial en Cancelar, textos ES/EN y estilo de peligro sólo para
  eliminaciones. Archivar un área explica que se puede restaurar.
- Gráficos: el nombre accesible incluye los valores (cumplimiento de hoy,
  avance por área). La rueda compacta de Today sigue sin mostrar cifras
  visibles; el valor queda sólo en `aria-label`.

## Consecuencias

- E2E nuevo: Escape, contención y retorno de foco, y cancelación de una
  confirmación sin perder datos.
- Deshacer después de eliminar queda fuera de alcance: requeriría borrado
  lógico por entidad y se evaluará aparte.
