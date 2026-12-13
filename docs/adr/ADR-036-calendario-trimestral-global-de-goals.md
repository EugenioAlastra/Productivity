# ADR-036: calendario trimestral global de Goals

## Estado

Aceptada, verificada y desplegada — 31/08/2026.

## Contexto

ADR-035 incorporó un calendario trimestral derivado dentro de cada área. La
vista principal de Goals ya ofrece accesos paralelos a `Next month` y
`Next week`, pero no permite reconocer en una sola vista cómo se distribuyen
todos los objetivos del trimestre ni qué áreas coinciden en un mismo día.

Esta ampliación no debe reintroducir la antigua pestaña global de eventos ni
mezclar objetivos con tareas, hábitos o bloques horarios.

## Decisión

- Goals incorpora una tercera tarjeta `Calendar` / `Calendario` en la misma
  grilla y con la misma altura de `Next month` y `Next week`.
- La tarjeta cuenta y muestra objetivos no archivados del trimestre seleccionado
  que pertenecen a áreas visibles.
- La subsección reutiliza el componente de tres meses de ADR-035 y participa de
  la navegación nativa de regreso de Goals.
- Cada día marcado muestra el total combinado. Al seleccionarlo, el diálogo
  agrupa los objetivos por área en el orden visible y distingue cada grupo con
  el color del área.
- `goalsByDateForAreas` centraliza el filtrado por conjunto de áreas, límites del
  trimestre y estado archivado; `goalsByDateForArea` delega en esa regla.
- La vista es derivada y de solo lectura: no escribe fechas, objetivos ni datos
  de sincronización.

## Consecuencias

- El calendario particular y el global comparten markup, accesibilidad, estilos
  responsive y reglas temporales, reduciendo divergencias.
- Objetivos huérfanos o de áreas no visibles quedan fuera del conteo y de los
  grupos porque no podrían clasificarse de forma confiable.
- No se requieren dependencias, cambios de esquema ni migraciones.

## Verificación

- 71 pruebas unitarias, incluida la agrupación conjunta de dos áreas y la
  exclusión de áreas no visibles y objetivos archivados.
- 4 E2E aprobados en móvil y escritorio: calendario particular, tercera tarjeta,
  tres meses, distribución responsive y dos grupos de área en un mismo día.
- `lint`, `typecheck` y build aprobados localmente.
- Vercel publicó `dpl_6kwNMDxQbMCpJFmoT22aJQPjiPVQ` con estado `READY`. El
  alias estable, el service worker y los assets respondieron HTTP 200; el bundle
  público contiene `global-goal-calendar-entry`, `global-goal-calendar` y
  `goal-date-area-group`, junto con la grilla CSS de tres tarjetas.
