# Plan de implementación

| Checkpoint | Alcance | Estado |
|---|---|---|
| 0 | Arquitectura, requisitos, datos, riesgos y ADR | VERIFICADO |
| R1 | Rediseño trimestral: áreas, objetivos, hábitos y progreso | IMPLEMENTADO |
| R2 | Planificación anual, rueda de la vida y Finanzas | IMPLEMENTADO EN PRUEBA |
| R3 | Retiro seguro de Salud, finanzas por voz, áreas seguras y selector mensual | VERIFICADO |
| R4 | Progreso objetivo, roadmap unificado, i18n reactiva y Google entrante | VERIFICADO LOCALMENTE |
| R5 | Producto simplificado sin Tasks/Calendar, Today resumen y UI compacta | VERIFICADO LOCALMENTE |
| 1 | Recorrido vertical local, offline y persistente | EN CURSO |
| 2 | Voz financiera experimental | VERIFICADO LOCALMENTE |
| 3 | Privacidad, accesibilidad, errores y endurecimiento | NO INICIADO |
| 4 | Autenticación, notificaciones, Android y widget | Android/widget pendientes |
| 5 | Cierre, evidencias e informe final | NO INICIADO |
| R6 | Voz financiera múltiple y fecha universal | IMPLEMENTADO; validación local en curso |
| R7 | Sincronización privada single-user | IMPLEMENTADO LOCALMENTE; bloqueo de seguridad en configuración Auth |

## Bloque R6/R7

- Corrección de regresión: los IDs locales históricos se transforman en UUID remotos deterministas, por lo que la cola funciona aunque la columna remota siga siendo `uuid`.
- Dictado financiero: campo de texto con instrucciones para Gboard y Windows + H; no utiliza APIs de micrófono del navegador. Parser bilingüe y vista previa múltiple verificados.
- Parser financiero: segmentación por posiciones de anclas financieras, importes asociados por segmento y advertencia cuando un importe queda huérfano.
- Vista previa financiera dinámica: IDs temporales estables, recuentos de integridad, fragmentos pendientes y scroll verificados con diez movimientos.
- Voz: permiso y contexto seguro explícitos, estados iniciar/detener, errores visibles, segmentación múltiple, edición individual y confirmación atómica.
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

- `npm run lint`: aprobado.
- `npm run typecheck`: aprobado.
- `npm run test`: 58 pruebas aprobadas.
- `npm run build`: aprobado; PWA y service worker generados.
- `npm run test:e2e`: 23 aprobadas y 3 omitidas por perfil en Chromium móvil/escritorio.

## Bloque R2

- Tareas: clasificación global, CRUD, ejecución separada de vencimiento y sin integración con Calendar.
- Goals: selección de año y de cualquiera de los cuatro trimestres.
- Progress: rueda mensual manual y estadísticas objetivas separadas.
- Finanzas: resumen, movimientos locales precisos y base persistente para categorías, presupuestos y objetivos.
- Persistencia: migración Dexie v3 aditiva, sin reiniciar onboarding.

## Bloque R3

- Se retiró Salud de escritorio, móvil y pantallas, conservando sus tablas y registros.
- Finanzas permite dictar, revisar y editar un movimiento antes de confirmarlo.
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
