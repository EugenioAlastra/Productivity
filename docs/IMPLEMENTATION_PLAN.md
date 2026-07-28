# Plan de implementación

| Checkpoint | Alcance | Estado |
|---|---|---|
| 0 | Arquitectura, requisitos, datos, riesgos y ADR | VERIFICADO |
| R1 | Rediseño trimestral: áreas, objetivos, hábitos, calendario y progreso | IMPLEMENTADO |
| R2 | Tareas globales, planificación anual, rueda de la vida y Finanzas | IMPLEMENTADO EN PRUEBA |
| R3 | Retiro seguro de Salud, finanzas por voz, áreas seguras y selector mensual | VERIFICADO |
| 1 | Recorrido vertical local, offline y persistente | EN CURSO |
| 2 | PDF, imágenes y voz experimentales | VERIFICADO LOCALMENTE |
| 3 | Privacidad, accesibilidad, errores y endurecimiento | NO INICIADO |
| 4 | Google, autenticación, notificaciones, Android y widget | GOOGLE CALENDAR ENDURECIDO LOCALMENTE; validación real, Android/widget pendientes |
| 5 | Cierre, evidencias e informe final | NO INICIADO |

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
- `npm run test`: 23 pruebas aprobadas.
- `npm run build`: aprobado; PWA y service worker generados.
- `npm run test:e2e`: 8/8 aprobadas en Chromium, con perfiles móvil y escritorio.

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
