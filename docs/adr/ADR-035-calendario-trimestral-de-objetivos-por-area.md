# ADR-035: calendario trimestral de objetivos por área

## Estado

Aceptada, verificada y desplegada — 28/08/2026.

## Contexto

Goals organiza las áreas como inventario permanente y filtra sus objetivos por
el trimestre de la fecha límite. La aplicación retiró anteriormente la pestaña
global Calendar y sus tareas del alcance visible, pero se necesita una lectura
temporal simple dentro de cada área para reconocer qué objetivos vencen cada
día del trimestre.

La mejora no debe reintroducir un calendario de eventos ni una automatización
que reprograme información. Tampoco debe duplicar fechas o crear un segundo
origen temporal para los objetivos.

## Decisión

- Cada detalle de área incluye un botón bilingüe `Calendar` / `Calendario`.
- El botón es un elemento separado inmediatamente a la izquierda del panel
  `Related habits` / `Hábitos relacionados`; no pertenece al bloque de hábitos.
  La barra superior queda reservada para navegación, edición del área y alta de
  objetivos.
- La vista se deriva exclusivamente de `Project.endDate`, que continúa siendo
  la fuente única para ubicar un objetivo en un trimestre y en un día.
- Se muestran exactamente los tres meses del trimestre seleccionado. Escritorio
  usa tres columnas y móvil una columna vertical.
- Sólo se agrupan objetivos del área, dentro de los límites del trimestre y no
  archivados. Los objetivos completados permanecen visibles.
- Un día con objetivos muestra el icono de objetivo y un contador. Seleccionarlo
  abre un diálogo con la lista completa y el estado de cada objetivo.
- La agrupación es una regla pura de dominio y no escribe en IndexedDB, en la
  cola de sincronización ni en servicios remotos.

## Consecuencias

- No se necesitan cambios de esquema, migraciones ni nuevas dependencias.
- Editar la fecha límite o archivar un objetivo actualiza la vista de forma
  reactiva a través del inventario existente.
- La vista no representa eventos, tareas, hábitos ni bloques horarios; ampliar
  ese alcance requeriría una decisión de producto separada.
- La decisión es reversible porque la interfaz y la regla derivada no alteran
  datos persistidos.

## Verificación

- Prueba unitaria de agrupación por área, trimestre, fecha, archivo y estado
  completado.
- E2E en móvil y escritorio: tres meses, distribución 1/3 columnas, conteo de
  dos objetivos en un día y lista al seleccionarlo.
- `lint`, `typecheck`, 70 pruebas unitarias y build aprobados localmente.
- La suite E2E completa terminó con 41 casos aprobados, 4 omitidos y 3 fallos
  preexistentes registrados en ADR-034 (dos de historial retrospectivo de
  hábitos y uno del fixture de migración anterior). Los dos casos de este ADR
  aprobaron dentro de la ejecución completa.
- La inspección con navegador visual integrado no estuvo disponible en el
  entorno; la geometría responsive se verificó mediante estilos computados en
  Playwright.
- Vercel publicó `dpl_CGELp5krK8n8GJv5MDf3G1fkGwRo` con estado `READY` y alias
  `https://productivity-rust.vercel.app`. La URL, el service worker y los assets
  versionados respondieron HTTP 200; el bundle contiene las copias ES/EN y el
  CSS responsive del calendario.
- El ajuste de ubicación aprobó lint, typecheck, 70 unitarias y 2 E2E responsive.
  Vercel publicó `dpl_53QmWo1NmfTQgjc5pJFmDNq3LmNx` con estado `READY`; el
  bundle y CSS públicos contienen el encabezado conjunto de hábitos y calendario.
- La corrección final aprobó las mismas validaciones y añadió una aserción
  geométrica que exige que el borde derecho del botón no sobrepase el borde
  izquierdo del panel de hábitos. Vercel publicó
  `dpl_BvTfLTStBG7wdjXBEMKLn9Jx9dvF` como `READY`; el bundle público contiene
  `area-hero-companions` y ya no contiene `area-hero-habits-heading`.
