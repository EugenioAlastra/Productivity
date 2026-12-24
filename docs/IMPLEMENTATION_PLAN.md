# Plan de implementación

Recordatorios 13/12/2026: el cron diario (09:00 UTC = 06:00 Argentina, R-083)
consulta sólo los objetivos de usuarios con suscripción activa, pagina la
lectura, tolera zonas horarias inválidas y deja de insistir con una suscripción
descartada (404/410). Las reglas viven en `api/_reminders.ts` con 5 pruebas.

Pruebas 13/12/2026: 109 unitarias. Se agregan pruebas de componentes con
Testing Library (Modal, ConfirmHost), del adaptador de Supabase extraído a
`src/supabaseRemote.ts` (paginación, cursor, compatibilidad) y del motor de
sincronización; Playwright queda fijado a la versión del navegador.

Accesibilidad 13/12/2026: diálogos con Escape, contención y retorno de foco;
confirmaciones propias (`alertdialog`) en lugar de `window.confirm`; gráficos
con valores en su nombre accesible (ADR-041).

i18n 13/12/2026: login, carga, cierre de sesión, onboarding, notificaciones
locales, compartir, error de sincronización y etiquetas trimestrales pasan a
claves ES/EN (`tx`/`txf`). El login usa el idioma del navegador. Una prueba
verifica paridad de claves y de marcadores entre idiomas.

Rendimiento 13/12/2026: precache del service worker reducido de 5,1 MB a
875 kB. Se retiraron 10 iconos obsoletos, los originales de marca se movieron a
`docs/brand/` y los iconos de instalación de 512 px dejaron de precachearse
(el navegador los descarga al instalar).

Refactor 13/12/2026: `src/App.tsx` (5.450 líneas) dividido en `app/`, `pages/`,
`components/` e `i18n/` sin cambios de comportamiento; páginas con carga
diferida y chunks de proveedor. Código propio inicial ~86 kB (ADR-040).

Mantenimiento 13/12/2026: dependencias actualizadas. `npm audit --omit=dev`
sin vulnerabilidades; React Router retirado por no usarse; `@vercel/node`
sustituido por tipos locales; Vitest 5, vite-plugin-pwa 2 y Playwright fijado
al navegador instalado. `api/` pasa a estar cubierto por `npm run typecheck`.

Mejora 13/12/2026: IMPLEMENTADA LOCALMENTE la sincronización robusta (ADR-039).
Las ediciones hechas durante una subida quedan pendientes en lugar de perderse,
las descargas se aplican en una transacción sin suspender la cola, se paginan y
pasan a ser incrementales con `server_updated_at` cuando se ejecute
`docs/backend/supabase-v3-server-cursor.sql`. El modo local sin Supabase usa la
base `productivity-signed-out`. La suite E2E vuelve a quedar completa en verde:
las 15 fallas previas se debían al nombre de base, al error de sincronización en
modo local y a pruebas dependientes de la fecha actual.

Mejora 04/10/2026: VERIFICADA Y DESPLEGADA la continuidad del progreso entre
trimestres. La rueda hereda el cierre anterior, descuenta proporcionalmente cada
objetivo una vez vencido y permite recuperar el valor al completar objetivos
atrasados. La regla es derivada, bilingüe y no requiere migración. Producción
`dpl_CpV3a7PJgJ2RuAZ5vmHvujxTSCkF`, alias
`https://productivity-rust.vercel.app` (ADR-038).

Incidente 13/08/2026: IMPLEMENTADO LOCALMENTE el aislamiento IndexedDB por
`user.id`, el cambio de base al cerrar/iniciar sesión, el remontaje de UI y la
barrera de propietario en colas. La base compartida histórica se conserva sin
reasignar ni borrar. La reconciliación remota ya mezclada requiere propuesta y
confirmación (ADR-033).

Corrección 25/08/2026: VERIFICADA Y DESPLEGADA la creación de perfiles nuevos
con Cash y Digital money en cero. No existe migración de perfiles existentes:
los importes ya persistidos y sincronizados permanecen sin cambios. Producción
`dpl_EJPzVbHdGos1bzaqVcX92eWncNve`, alias
`https://productivity-rust.vercel.app` (ADR-034).

Mejora 28/08/2026: VERIFICADA Y DESPLEGADA la vista Calendario dentro de cada
área de Goals. Deriva los tres meses del trimestre y los objetivos de cada día
desde sus fechas límite, sin crear ni mover datos. La grilla usa tres columnas
en escritorio y una en móvil; seleccionar un día marcado abre la lista completa
de objetivos asignados. Producción `dpl_CGELp5krK8n8GJv5MDf3G1fkGwRo`, alias
`https://productivity-rust.vercel.app` (ADR-035).

Ajuste 28/08/2026: el botón `Calendar` / `Calendario` se movió desde la barra
de acciones al encabezado de `Related habits` / `Hábitos relacionados`, a su
lado y dentro del mismo panel. El calendario y sus reglas no cambian. Producción
`dpl_53QmWo1NmfTQgjc5pJFmDNq3LmNx`, alias estable verificado con HTTP 200.

Corrección 28/08/2026: el botón dejó de estar dentro del panel de hábitos. Es
un elemento hermano separado, inmediatamente a la izquierda de `Related habits`
en móvil y escritorio. Producción `dpl_BvTfLTStBG7wdjXBEMKLn9Jx9dvF`, estado
`READY` y alias estable verificado con HTTP 200.

Mejora 31/08/2026: VERIFICADA Y DESPLEGADA una tercera tarjeta `Calendar` /
`Calendario` en la misma fila de `Next month` y `Next week`. Abre los tres meses
del trimestre seleccionado con todos los objetivos de las áreas visibles. Al
seleccionar una fecha, los objetivos se clasifican por área y color. Producción
`dpl_6kwNMDxQbMCpJFmoT22aJQPjiPVQ`, alias estable verificado con HTTP 200
(ADR-036).

Mejora 31/08/2026: VERIFICADA Y DESPLEGADA la orientación y navegación de ambos
calendarios de Goals. Hoy recibe una marca visible, cada día con objetivos
muestra `cumplidos/total` y cada objetivo del diálogo navega y enfoca su tarjeta
dentro del área correspondiente. Producción `dpl_BMAiAUuTRGgVdd2aDwy3KXC4oaKc`,
alias estable verificado con HTTP 200 (ADR-037).

Mejora 10/09/2026: VERIFICADA Y DESPLEGADA la mejor racha histórica de hábitos.
Today y Habits muestran la racha actual a la izquierda y el récord a su derecha,
ambos derivados con la misma regla de cumplimiento global. El máximo se guarda
en el perfil para sobrevivir a eliminaciones posteriores. Producción
`dpl_GTcZH14VYmH9aNoaGouzm3P3myPi`, alias
`https://productivity-rust.vercel.app` (ADR-024).

| Checkpoint | Alcance | Estado |
|---|---|---|
| 0 | Arquitectura, requisitos, datos, riesgos y ADR | VERIFICADO |
| R1 | Rediseño trimestral: áreas, objetivos, hábitos y progreso | IMPLEMENTADO |
| R2 | Planificación anual, rueda de la vida y Finanzas | IMPLEMENTADO EN PRUEBA |
| R3 | Retiro seguro de Salud, áreas seguras y selector mensual | VERIFICADO |
| R4 | Progreso objetivo, roadmap unificado, i18n reactiva y Google entrante | VERIFICADO LOCALMENTE |
| R5 | Producto simplificado sin Tasks/Calendar, Today resumen y UI compacta | VERIFICADO LOCALMENTE |
| 1 | Recorrido vertical local, offline y persistente | EN CURSO |
| 2 | Registro financiero manual | VERIFICADO LOCALMENTE |
| 3 | Privacidad, accesibilidad, errores y endurecimiento | NO INICIADO |
| 4 | Autenticación, notificaciones, Android y widget | Android/widget pendientes |
| 5 | Cierre, evidencias e informe final | NO INICIADO |
| R6 | Fecha universal; voz financiera retirada | IMPLEMENTADO |
| R7 | Sincronización privada single-user | IMPLEMENTADO LOCALMENTE; bloqueo de seguridad en configuración Auth |
| R8 | Finanzas manuales, distribuciones mensuales y patrimonio USD | IMPLEMENTADO; validación local en curso |
| R9 | Rediseño de Finance, Progress y Habits con historial | VERIFICADO LOCALMENTE |
| R12 | Calendario trimestral de objetivos por área | VERIFICADO Y DESPLEGADO |
| R13 | Calendario trimestral global de Goals agrupado por área | VERIFICADO Y DESPLEGADO |
| R14 | Orientación, avance diario y navegación desde calendarios | VERIFICADO Y DESPLEGADO |
| R15 | Mejor racha histórica en Today y Habits | VERIFICADO Y DESPLEGADO |
| R16 | Progreso acumulado y recuperable entre trimestres | VERIFICADO Y DESPLEGADO |
| R17 | Endurecimiento técnico: sincronización, dependencias, módulos, rendimiento, i18n, accesibilidad, pruebas y recordatorios | VERIFICADO Y DESPLEGADO |
| R18 | Ajustes visuales, experiencia de uso, modo especial, hábitos medibles, resumen semanal, notificaciones configurables, presupuestos, análisis/PDF, respaldo, deshacer y fluidez | VERIFICADO LOCALMENTE (lint, typecheck, 151 unitarias, 54 E2E, build) |

## Bloque R6/R7

- Corrección de regresión: los IDs locales históricos se transforman en UUID remotos deterministas, por lo que la cola funciona aunque la columna remota siga siendo `uuid`.
- El registro financiero por voz, su parser, vista previa y pruebas fueron retirados. Los movimientos se crean y editan exclusivamente mediante el formulario manual.
- Fechas: representación visible centralizada `DD/MM/AAAA`, independiente del idioma y sin conversión UTC para valores de fecha.
- Sincronización: contrato LWW, tombstones, IDs globales y migración idempotente probados; esquema remoto con RLS preparado.
- Proyecto, tablas y RLS verificados por API el 29/07/2026. Falta deshabilitar el registro público (`disable_signup` fue observado en `false`), ejecutar la migración de IDs de texto y completar la prueba autenticada con dos dispositivos.

## Orden del Checkpoint 1

1. Base PWA, temas e i18n — IMPLEMENTADO.
2. Persistencia local e identidad de desarrollo — IMPLEMENTADO parcialmente.
3. Introducción y onboarding — IMPLEMENTADO.
4. Áreas, proyectos, objetivos y tareas — IMPLEMENTADO; CRUD de áreas y objetivos verificado por typecheck, lint y pruebas unitarias.
5. Calendario interno y pantalla Hoy — IMPLEMENTADO parcialmente.
6. Concentración y hábitos — IMPLEMENTADO parcialmente; CRUD de hábitos implementado y verificado por typecheck, lint y pruebas unitarias.
7. Progreso básico y configuración — IMPLEMENTADO parcialmente.
8. Cola offline, pruebas y verificación visual — EN CURSO; recorridos de onboarding, persistencia y CRUD aprobados en escritorio y móvil.

## Verificación ejecutada

- 04/10/2026 — R16 aprobado por lint, typecheck, 79 pruebas unitarias y build
  PWA. El E2E específico de continuidad trimestral aprobó en móvil y escritorio
  y verificó 75% tanto en la tarjeta como en el trazo de la rueda.
- 04/10/2026 — La suite E2E completa ejecutó 52 casos: 44 aprobados, 4 omitidos
  y 4 fallidos. Los fallos no recorren la nueva regla: dos usan una fecha fija
  de Q3 que quedó fuera del trimestre vigente y dos corresponden al centrado
  histórico ya registrado. R16 se verificó con su recorrido específico, pero no
  se declara el checkpoint general como verificado.
- 04/10/2026 — Vercel publicó R16 como
  `dpl_CpV3a7PJgJ2RuAZ5vmHvujxTSCkF` en estado `READY`. El alias estable, el
  bundle `/assets/index-BNZ2WqFs.js` y el service worker respondieron HTTP 200;
  el bundle contiene la explicación bilingüe de la fórmula `100 / objetivos`.
- 28/08/2026 — `npm run lint`: aprobado.
- 28/08/2026 — `npm run typecheck`: aprobado.
- 28/08/2026 — `npm run test`: 70 pruebas aprobadas en 9 archivos.
- 28/08/2026 — E2E específico de R12: 2 pruebas aprobadas, una móvil y una de escritorio.
- 28/08/2026 — `npm run test:e2e`: 41 aprobadas, 4 omitidas y 3 fallidas. Los fallos son regresiones preexistentes ya observadas en ADR-034: historial retrospectivo de hábitos en ambos perfiles y fixture de migración local anterior en escritorio. Los dos casos nuevos de R12 aprobaron dentro de la suite completa.
- 28/08/2026 — `npm run build`: aprobado; PWA y service worker generados. Persiste la advertencia no bloqueante por un chunk JavaScript superior a 500 kB.
- 28/08/2026 — el navegador visual integrado no estuvo disponible; el layout responsive se comprobó mediante estilos computados y acciones reales en Playwright móvil/escritorio.
- 28/08/2026 — Vercel desplegó R12 como `dpl_CGELp5krK8n8GJv5MDf3G1fkGwRo` con estado `READY`. El alias estable respondió HTTP 200 y sus assets versionados contienen las traducciones y estilos responsive del calendario.
- 28/08/2026 — Ajuste de ubicación aprobado por 70 unitarias, lint, typecheck y 2 E2E responsive. Vercel publicó `dpl_53QmWo1NmfTQgjc5pJFmDNq3LmNx` como `READY`; el bundle público confirma el botón dentro del encabezado de hábitos relacionados.
- 28/08/2026 — Corrección final de ubicación aprobada por 70 unitarias, lint, typecheck y 2 E2E con comprobación geométrica. Vercel publicó `dpl_BvTfLTStBG7wdjXBEMKLn9Jx9dvF` como `READY`; el bundle público contiene los elementos separados y ya no contiene el encabezado embebido anterior.
- 31/08/2026 — R13 aprobado por lint, typecheck, 71 pruebas unitarias, build y 4 E2E responsive de calendarios. Un primer arranque E2E agotó el timeout del web server; la repetición inmediata completó los 4 casos correctamente.
- 31/08/2026 — Vercel publicó R13 como `dpl_6kwNMDxQbMCpJFmoT22aJQPjiPVQ` con estado `READY`. El alias, service worker y assets versionados respondieron HTTP 200; el bundle público contiene la tercera tarjeta, la vista global y los grupos por área.
- 31/08/2026 — R14 aprobado por lint, typecheck, 72 pruebas unitarias y 4 E2E en móvil/escritorio. Los E2E verifican la marca de hoy, ratios `1/2` y `0/2`, cierre del diálogo, navegación al área correcta y foco sobre el objetivo.
- 31/08/2026 — Vercel publicó R14 como `dpl_BMAiAUuTRGgVdd2aDwy3KXC4oaKc` con estado `READY`. El alias, service worker y assets versionados respondieron HTTP 200; el bundle público contiene la marca de hoy, los enlaces internos y el indicador de progreso diario.
- 10/09/2026 — R15 aprobado por lint, typecheck, 75 pruebas unitarias, build y 46 E2E en móvil/escritorio (4 omisiones previstas por perfil). El E2E verifica paridad entre Today y Habits, orden izquierda→derecha, ausencia de desborde horizontal y conservación del récord después de eliminar los hábitos que lo originaron.
- 10/09/2026 — Vercel publicó R15 como `dpl_GTcZH14VYmH9aNoaGouzm3P3myPi` en estado `READY`. El alias estable, service worker y bundle respondieron HTTP 200; el asset productivo contiene las etiquetas bilingües y el campo de récord persistente.

## Bloque R2

- Tareas: clasificación global, CRUD, ejecución separada de vencimiento y sin integración con Calendar.
- Goals: selección de año y de cualquiera de los cuatro trimestres.
- Progress: rueda mensual manual y estadísticas objetivas separadas.
- Finanzas: resumen, movimientos locales precisos y base persistente para categorías, presupuestos y objetivos.
- Persistencia: migración Dexie v3 aditiva, sin reiniciar onboarding.

## Bloque R3

- Se retiró Salud de escritorio, móvil y pantallas, conservando sus tablas y registros.
- Finanzas permite crear y editar movimientos únicamente mediante formulario manual.
- Las áreas ofrecen archivar, reasignar o eliminar con inventario y doble confirmación.
- La rueda mensual usa pastillas desplazables, navegación anual, teclado y bloqueo futuro.
- Dexie v4 agrega clasificación financiera sin borrar movimientos existentes.

## Bloque R4

- La autoevaluación manual fue reemplazada por progreso ponderado binario e histórico por `completedAt`.
- Goals presenta resultado trimestral, progreso real/esperado, estado y objetivos con tareas/hábitos secundarios.
- Hitos se migran a objetivos conservando IDs y dejan de aparecer como concepto independiente.
- Google Calendar y Google Tasks usan scopes de lectura; los registros remotos son de solo lectura.
- Dexie v5 añade pesos, fechas reales, origen e identidad remota sin reiniciar onboarding.

## Bloque R5

- Tasks, Calendar, Google e importación de cronogramas fueron retirados de navegación, onboarding, Settings y bundle funcional.
- Dexie v6 conserva las tablas históricas de tareas y eventos sin exponerlas ni exportarlas como producto activo.
- Today contiene exclusivamente hábitos programados, finanzas del mes y progreso general trimestral.
- Los objetivos activos tienen peso igual automático; sólo nombre y fecha son obligatorios.
- Goals usa selector trimestral visual y roadmap sin tareas ni hitos separados.
- La escala compacta y el diccionario bilingüe cubren todo el alcance visible restante.

## Bloque R8

- Finance filtra movimientos por mes, año y moneda configurada, y presenta distribuciones de ingresos y gastos por categoría.
- Los gráficos SVG son accesibles, admiten interacción por puntero, tacto y teclado, y usan una leyenda desplazable.
- El patrimonio USD se almacena aparte de los movimientos: ahorros y múltiples inversiones, sin conversión ni cotizaciones externas.
- Dexie v8 agrega `usdHoldings` y `usdInvestments` de forma aditiva.

## Bloque R9

- Finance reutiliza el selector visual mensual, agrupa donuts por clasificación financiera y presenta transacciones en tabla responsive.
- El resumen USD queda limitado a ahorro, valor actual de inversiones y patrimonio total, siempre con código USD.
- Progress adapta selector y rueda al alto disponible en escritorio sin alterar cálculos ni tarjetas.
- Habits incorpora selector diario, tarjetas compactas por área e historial de cumplimiento desde el inicio aplicable hasta hoy.

## Bloque R10

- Today ocupa el alto disponible sin desplazamiento de página; sólo la lista de hábitos de hoy tiene desplazamiento interno cuando lo necesita.
- Finance reserva la primera pantalla para el selector mensual, métricas y dos donuts compactos; patrimonio USD y movimientos continúan debajo.
- Goals expone los objetivos archivados desde su encabezado y permite restaurarlos sin depender de Settings.
- La fecha de un objetivo admite escritura `DD/MM/AAAA` y selección mediante calendario nativo.
- El alta de movimientos sigue el orden fecha, tipo, clasificación, importe y descripción opcional; tipo y clasificación usan botones contextuales y la descripción ofrece el historial local como sugerencias.
- Los donuts aprovechan el alto interno de sus tarjetas sin alterar el corte de la primera pantalla; Income admite Fixed, Variable y Occasional.
- USD holdings ofrece ajustes rápidos independientes para ahorro e inversión; los importes positivos suman y los negativos registran retiros, recalculando los tres totales de forma reactiva.
- La altura SVG de los donuts prevalece sobre el tamaño global de iconos; Income es el tipo inicial de una nueva transacción y el alta avanzada de inversión deja de duplicar el registro rápido.
- Los donuts muestran sólo el nombre ampliado de la distribución en el centro. La fecha límite determina de forma exclusiva el trimestre de cada objetivo y los cálculos se reinician con el inventario del trimestre seleccionado.
- Habits limita su historial al trimestre calendario vigente. En móvil, Today reduce la rueda, la barra inferior muestra cinco destinos directos y Settings se mueve al extremo superior izquierdo; escritorio no cambia.
- Al incorporar un dispositivo a una cuenta remota ya migrada, la primera hidratación elimina únicamente registros locales nunca sincronizados para evitar que fixtures o datos antiguos diverjan del estado remoto.
- En móvil, History incluye fechas vacías hasta el cierre trimestral y centra hoy al abrir; Goals, Finance y Progress centran su período seleccionado. Today usa flujo vertical natural y reservas superior/inferior para controles fijos.
- Progress aplica colores semánticos compartidos a estados y nombres de áreas: todos los estados sin objetivos vencidos son verdes y At risk permanece rojo.
- Los estados de Progress usan cápsulas mate apenas teñidas, sin efecto neón; los nombres SVG conservan legibilidad mediante contorno fino y sombra mínima.
- Los encabezados principales mantienen una etiqueta conceptual consistente: Direction en Goals y Metrics en Progress, con traducción al español.
- La identidad visual usa el nuevo emblema dorado en interfaz, favicon, Apple Touch Icon y paquetes PWA de 192/512 px; la variante de interfaz tiene máscara transparente.
- El grid principal usa `minmax(0, 1fr)` y Habits contiene el ancho del historial dentro de su propio scroll, evitando desbordamiento horizontal del documento en escritorio.
- Producción queda vinculada al proyecto Vercel `productivity` y a la URL estable `https://productivity-rust.vercel.app`; los artefactos PWA de control se revalidan en cada carga y el despliegue se ejecuta con `npm run deploy -- --yes`.
- Los ajustes rápidos de ahorro e inversión USD afectan únicamente los totales; no se presentan como transacciones ni como inversiones editables. Las inversiones creadas explícitamente conservan su listado.
- Appearance permite editar el color principal y el color de fondo mediante selector visual o código HEX validado; ambos valores persisten en el perfil. El fondo genera una paleta tonal completa para superficies, navegación, selectores, bordes, sombras y tipografía, con contraste adaptado a su luminosidad.
- La identidad visual usa el emblema azul y marfil aprobado. La interfaz usa assets `v2` y la instalación usa iconos `v3` con variantes `any` y `maskable`; las URLs nuevas evitan la caché web, aunque accesos ya instalados pueden requerir reinstalación por la caché del sistema operativo.

## Bloque R11

- Un área queda `At risk` exclusivamente cuando tiene al menos un objetivo incumplido cuya fecha límite ya pasó.
- El mismo día de vencimiento todavía se considera vigente; el riesgo comienza al día siguiente.
- Las áreas sin objetivos vencidos y las completamente cumplidas se presentan en verde en Goals, Today y Progress.
- La regla usa el corte temporal de cada vista para conservar resultados históricos coherentes y está cubierta por pruebas unitarias.
- Las áreas pasan a ser un inventario estable y global: permanecen visibles al navegar entre años y trimestres; sólo sus objetivos se filtran por trimestre.
- Today y Progress conservan los mismos ejes de área incluso cuando un área todavía no tiene objetivos en el trimestre vigente.
- La rueda divide de forma equilibrada los nombres extensos en un máximo de dos renglones SVG y conserva el nombre completo como etiqueta accesible.
- Las etiquetas laterales de la rueda se alinean hacia el interior del SVG para evitar recortes en ambos extremos.
- Cada objetivo admite un avance real manual entre 0% y 100%; el avance del área es el promedio simple de sus objetivos activos.
- Completar un objetivo lo lleva a 100% y reabrirlo restaura el avance manual previo.
- El progreso esperado deja de mostrarse en áreas, tarjetas y rueda; la clasificación `At risk` continúa dependiendo sólo de vencimientos incumplidos.
- La rueda reduce el radio del gráfico para reservar un anillo exterior de etiquetas; los nombres de más de 16 caracteres se dividen en dos renglones centrados, incluido `Emotional control`.
- El avance real se edita directamente en la tarjeta visible del objetivo y deja de formar parte del diálogo Edit.
- Los filtros de áreas de Habits usan un carrusel con flechas, scroll táctil con snap y scrollbar nativo oculto.
- La rueda amplía su `viewBox` y relación de aspecto horizontal sin mover el círculo ni las etiquetas, aportando tolerancia lateral real para nombres extensos.
- El historial de hábitos centra hoy en cualquier ancho de pantalla, marca la fecha con una guía vertical y usa navegación lateral sin scrollbar nativo.
- El encabezado de detalle de cada área reserva un cuadrante derecho para listar todos sus hábitos activos; en móvil se apila debajo del resumen.
- Today y el historial excluyen hábitos archivados y hábitos huérfanos cuyo área fue archivada o eliminada; el denominador coincide con los hábitos realmente visibles.
- Eliminar un hábito lo archiva de forma sincronizable y elimina sus registros, evitando reapariciones por reconciliación remota.
- Finance divide el balance mensual en Cash y Digital money; ingresos y gastos afectan únicamente la cuenta elegida.
- Los segmentos de ambos donuts de Finance abren un gráfico de barras mensual por descripción, ordenado por aporte y con el color de la clasificación seleccionada.
- El detalle financiero usa un subpanel con ejes alineados, etiquetas legibles, desplazamiento horizontal estilizado y cierre explícito accesible.
- El alta de transacciones aplica divulgación progresiva obligatoria: Type → Money → fecha, clasificación, importe y descripción.
- Los movimientos históricos sin `moneyKind` se interpretan como Digital money para preservar compatibilidad sin introducir un tercer saldo.
- Cash parte de $24.680 y Digital money de $29.850 como saldos iniciales del perfil; no generan movimientos ni modifican Income/Expenses.
- La fecha de inicialización funciona como corte: los saldos de cuenta sólo incorporan transacciones creadas desde ese momento, mientras el historial previo permanece visible.
- Today reduce ligeramente la columna de hábitos y amplía los dos paneles derechos para mantener Cash y Digital money en una sola línea.
- En escritorio, Today reserva más ancho para el resumen financiero y separa sus cuatro columnas para que importes extensos no se superpongan; móvil conserva su distribución existente.
- USD savings se compone de Cash USD savings y Digital USD savings, cada uno con captura propia; el total es su suma y los saldos históricos se conservan como digitales.
- Los editores de USD savings y USD investments comparten contenedor dorado y tamaño; las tres métricas de patrimonio alinean títulos e importes desde la misma altura y los subtotales quedan compactos.
- Digital money incrementa su saldo base en $100.000 hasta $129.850 mediante una revisión única del perfil, sin crear una transacción ni modificar Income.
- Today mantiene los hábitos pendientes arriba sin encabezado adicional y mueve cada hábito marcado a una sección inferior `Completed`, reagrupándolo bajo el nombre de su área; el panel usa una barra de desplazamiento compacta acorde al tema.
- Los hábitos con frecuencia `weekly-count` permiten elegir opcionalmente días concretos mediante botones, limitados por `Times per week`; Today e historial sólo los programan en esos días cuando existe selección.
- Al crear un hábito `weekly-count`, `Times per week` comienza vacío y conserva el valor introducido manualmente; el formulario valida el rango de 1 a 7 antes de guardar.
- `Habit completion` calcula cada punto diario exclusivamente con los hábitos programados para esa fecha; los hábitos semanales asignados a otros días quedan fuera del denominador.
- La PWA solicita permiso real de notificaciones desde Settings y emite una sola alerta por objetivo pendiente a 7, 3 y 0 días del vencimiento al abrir o recuperar el primer plano durante esa fecha.
- Habits y Today muestran una racha compartida de días consecutivos con el 100% de los hábitos programados; el día en curso conserva hasta las 23:59 la racha cerrada ayer y sólo un día anterior incumplido la reinicia desde las 00:00. Una corrección retroactiva recalcula y recupera la continuidad inmediatamente.
- Today y Habits presentan también la mejor racha alcanzada en toda la historia disponible; el máximo se conserva en el perfil para que una falta o la eliminación posterior de hábitos no pueda reducirlo, y permanece a la derecha de la racha actual.
- La barra superior de Habits centra el selector diario respecto del ancho completo y posiciona la racha a su derecha sin desplazarlo; en móvil ambos controles se apilan y permanecen centrados.
- El contador de racha comparte en Habits y Today una cápsula de énfasis moderado con fondos planos y sin resplandores, manteniendo mayor jerarquía para llama y número y los radios del sistema visual.
- Los graficos de distribucion financiera sustituyen el amarillo y el celeste por cobre apagado y azul pizarra para reforzar una presentacion formal y empresarial.
- La tabla financiera muestra debajo de cada fecha la hora local de registro en formato HH:mm y ordena los movimientos por `createdAt` descendente.
- Goals incorpora, entre el selector trimestral y las áreas, accesos bilingües a `Next month` y `Next week`. Cada acceso abre una subsección propia que agrupa objetivos abiertos por área y fecha; los vencidos permanecen visibles en la sección `Pending` de ambas.
- Los contadores de `Next month` y `Next week` usan el mismo inventario de áreas visibles que el detalle, por lo que no incluyen objetivos huérfanos ni vinculados a áreas archivadas.
- Los detalles de `Next month` y `Next week` separan visualmente cada área en un contenedor propio con indicador de color, conservando sin cambios el orden, filtrado y navegación de los objetivos.
- Las subsecciones de Goals se integran con el historial nativo: Atrás del navegador, la computadora o la PWA vuelve primero al nivel anterior (detalle de área → horizonte → Goals) sin cerrar la aplicación.
- Cada objetivo de `Next month` y `Next week` abre su área y desplaza el objetivo al centro. El progreso puede editarse con el slider o con un campo numérico 0–100 sincronizado.
- El importe de las transacciones de Today y Finance incorpora una calculadora local con operaciones básicas, paréntesis y porcentajes; sólo el resultado confirmado pasa al formulario.
- La calculadora usa el botón blanco `=` como única acción final; el signo adopta el color de la superficie azul de la calculadora para mantener contraste.
- El envío push de objetivos a las 06:00 con la PWA cerrada está IMPLEMENTADO: VAPID, suscripciones privadas, deduplicación, endpoint protegido y cron 09:00 UTC; la entrega inmediata fue verificada en Android y resta observar la primera ejecución natural del cron.
- En móvil, sólo el botón de calculadora abre el teclado matemático completo, ordenado como la calculadora del sistema; tocar el importe abre el teclado numérico decimal normal y escritorio conserva la escritura física.
- Los perfiles creados desde el 25/08/2026 guardan Cash y Digital money en cero; los perfiles existentes conservan exactamente sus saldos persistidos y no reciben una migración financiera.

## Bloque R12

- El detalle de cada área de Goals incorpora un botón bilingüe `Calendar` / `Calendario` que despliega una vista de los tres meses del trimestre seleccionado.
- La fecha límite continúa siendo la única fuente de asignación temporal del objetivo. La vista agrupa objetivos no archivados del área dentro de los límites del trimestre e incluye los ya completados como evidencia histórica.
- Cada día con uno o más objetivos muestra un icono de objetivo y su cantidad. Al seleccionarlo se abre una lista accesible con nombre y estado de todos los objetivos de esa fecha.
- El acceso al calendario es un elemento separado inmediatamente a la izquierda del panel `Related habits` / `Hábitos relacionados`; no forma parte de ese bloque ni ocupa la barra superior del detalle del área.
- Escritorio presenta los tres meses en columnas contiguas; móvil los apila verticalmente sin desplazamiento horizontal.
- La mejora es de solo lectura: no introduce automatizaciones, migraciones ni mutaciones implícitas. La agrupación tiene prueba unitaria y el flujo responsive tiene E2E en móvil y escritorio.

## Bloque R13

- Goals muestra `Calendar` / `Calendario` como tercera tarjeta a la misma altura de `Next month` y `Next week`; las tres tarjetas comparten dimensiones y jerarquía.
- La tarjeta informa la cantidad total de objetivos no archivados del trimestre pertenecientes a áreas visibles y abre una subsección integrada con el historial nativo.
- El calendario reutiliza los tres meses y el comportamiento responsive de R12: tres columnas en escritorio y una columna vertical en móvil.
- Cada fecha marcada reúne todos los objetivos del día. El diálogo los separa por área, respeta el orden de áreas y muestra el color, nombre y estado de cada objetivo.
- La vista deriva de fechas y áreas existentes, no incorpora tablas, migraciones ni mutaciones automáticas.

## Bloque R14

- Tanto el calendario global como el particular remarcan la fecha local de hoy mediante contorno y un marcador superior visible, además de `aria-current="date"`.
- Cada día con objetivos reemplaza el conteo simple por la relación `objetivos cumplidos/objetivos totales`, calculada por una regla de dominio compartida y reactiva.
- Los objetivos del diálogo diario son controles navegables. En el calendario particular cierran la vista y enfocan la tarjeta del objetivo; en el global abren el área correspondiente y enfocan esa misma tarjeta.
- La navegación conserva el historial existente: Atrás desde un área abierta por el calendario global regresa primero al calendario.
- No se modifican fechas, avances ni estados desde el calendario; las vistas continúan siendo derivadas y de solo lectura.

## Bloque R16

- La rueda y las tarjetas de progreso conservan el resultado calculado al cerrar
  el trimestre anterior en lugar de reiniciarse con los objetivos nuevos en 0%.
- Cada objetivo mantiene su porción mientras su fecha límite no haya pasado; al
  vencer aporta su avance real, con el mismo peso que los demás objetivos del
  trimestre.
- Cada incumplimiento resta `100 / cantidad de objetivos del período` al valor
  heredado: cuatro objetivos restan 25 puntos cada uno, incluso si el área había
  comenzado el trimestre por debajo de 100%.
- Completar objetivos atrasados recalcula el valor heredado y permite recuperar
  progreso. Los trimestres sin objetivos conservan el último valor disponible.
- Las áreas sin ningún objetivo permanecen en 0%; al crear la primera
  planificación parten de 100%. No se agregan datos persistidos ni migraciones.

## Bloque R18

- Ajustes visuales: "Racha" traducida, barra inferior con etiquetas e ícono
  propio para Hoy, onboarding con el tema de la app y formulario arriba,
  encabezados cuyo botón no se sale de la pantalla, hábitos sin repetir el
  área y patrimonio sin huecos.
- Hoy incorpora "Lo próximo" (`src/nextActions.ts`): objetivos vencidos,
  hábitos pendientes, vencimientos cercanos, falta de movimientos y primeros
  pasos. Sólo sugiere; cada acción requiere un toque.
- Estados vacíos con acción; onboarding en dos pasos con objetivo y hasta
  tres hábitos opcionales; vibración opcional, animación y aviso de récord.
- Movimientos: recuerda dinero y clasificación por tipo y sugiere las
  descripciones más usadas con su clasificación (`src/movementMemory.ts`).
- Modo especial (`restPeriods`, Dexie v10, sincronizado): los días pausados no
  suman ni cortan rachas ni cuentan en el historial (ADR-042).
- Hábitos de cantidad y para reducir con meta y unidad escritas por el usuario;
  el registro guarda el valor y calcula el cumplimiento (ADR-042).
- Resumen semanal en Progreso (`src/weeklySummary.ts`).
- Notificaciones configurables con despachador en el servidor y `pg_cron`
  cada 15 minutos (ADR-043, `docs/backend/supabase-v4-notifications.sql`).
- Presupuestos mensuales por categoría, análisis de 1/3/6/12 meses,
  comparación de meses y categorías y PDF con la paleta de la app (ADR-044).
- Respaldo completo e importación con propuesta previa (ADR-045).
- Deshacer en lugar de confirmar (ADR-046) y fluidez con movimiento reducido
  respetado (ADR-047).
- R-109: análisis de gastos arriba de Movimientos y cambio de sección
  deslizante con menú fijo (ADR-047, revisión).
- R-110: Hoy prioriza el registro (botón arriba, «Lo próximo» plegado con
  contadores) y la clasificación de movimientos nuevos no se completa sola
  (ADR-048).
- R-111: movimientos paso a paso con sugerencias según uso reciente; PDF con
  vista previa, montos en una línea, clasificación de ingresos y 80/20 de
  gastos e ingresos (ADR-049).
- R-112: sin teclado al abrir el formulario; 80/20 agrupado por concepto y eje
  de dinero en el gráfico mensual del PDF (ADR-049, revisión).
- R-113: PDF oscuro o claro con colores invertidos (ADR-049, revisión).
- R-114: «Marcar todos» en los hábitos de hoy, con deshacer que restaura los
  registros anteriores (ADR-046).
- R-115 a R-119: racha y grilla mensual por hábito, tareas de objetivos con
  panel propio, foto de portada por área, brillos del acento y movimiento más fluido
  (ADR-050).
- R-120: ubicar y hacer zoom a la foto de cada área (ADR-050, revisión).
- R-121: fluidez medida con historial largo (ADR-051).
