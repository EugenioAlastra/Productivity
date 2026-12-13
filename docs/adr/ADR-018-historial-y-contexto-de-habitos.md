# ADR-018 — Historial y contexto de hábitos

## Estado

Aceptada — 02/08/2026.

## Contexto

El historial trimestral sólo centraba la fecha actual en pantallas menores a 900 px y exponía el scrollbar horizontal nativo. Además, el detalle de un área no mostraba sus hábitos aunque la relación ya existía en el modelo.

## Decisión

El historial centra hoy después del layout mediante `requestAnimationFrame` en cualquier ancho de pantalla. Una guía vertical discontinua identifica la fecha actual. El desplazamiento continúa disponible por tacto y rueda, pero el scrollbar nativo se oculta y se agregan controles laterales con nombres accesibles específicos.

El encabezado del detalle de área se divide en resumen y hábitos relacionados. La columna derecha lista todos los hábitos activos cuyo `areaId` coincide con el área abierta. Si no hay hábitos muestra un estado vacío; en pantallas estrechas se apila debajo del resumen.

Todos los consumidores reciben únicamente hábitos no archivados cuyo `areaId` pertenece a un área activa. Esto evita que hábitos huérfanos permanezcan en el denominador de Today sin poder aparecer en la lista. La eliminación de un hábito se implementa como archivado sincronizable; sus logs se eliminan mediante la transacción existente.

## Consecuencias

- Los controles del historial no se confunden semánticamente con el selector del día consultado.
- La consulta Dexie existente permanece reactiva y no requiere migración.
- El centrado, la ausencia del scrollbar y la presencia de hábitos en Goals se cubren mediante E2E móvil y escritorio.
- El filtro de hábitos archivados y huérfanos está cubierto mediante una regla unitaria de dominio.
