# Plan de implementación

| Checkpoint | Alcance | Estado |
|---|---|---|
| 0 | Arquitectura, requisitos, datos, riesgos y ADR | VERIFICADO |
| R1 | Rediseño trimestral: áreas, objetivos, hábitos, calendario y progreso | IMPLEMENTADO |
| 1 | Recorrido vertical local, offline y persistente | EN CURSO |
| 2 | PDF, imágenes y voz experimentales | IMPLEMENTADO EN PRUEBA |
| 3 | Privacidad, accesibilidad, errores y endurecimiento | NO INICIADO |
| 4 | Google, autenticación, notificaciones, Android y widget | GOOGLE CALENDAR IMPLEMENTADO; Android/widget pendientes |
| 5 | Cierre, evidencias e informe final | NO INICIADO |

## Orden del Checkpoint 1

1. Base PWA, temas e i18n — IMPLEMENTADO.
2. Persistencia local e identidad de desarrollo — IMPLEMENTADO parcialmente.
3. Introducción y onboarding — IMPLEMENTADO.
4. Áreas, proyectos, objetivos y tareas — IMPLEMENTADO; CRUD de áreas y objetivos verificado por typecheck, lint y pruebas unitarias.
5. Calendario interno y pantalla Hoy — IMPLEMENTADO parcialmente.
6. Concentración y hábitos — IMPLEMENTADO parcialmente; CRUD de hábitos implementado y verificado por typecheck, lint y pruebas unitarias.
7. Progreso básico y configuración — IMPLEMENTADO parcialmente.
8. Cola offline, pruebas y verificación visual — EN CURSO.

## Verificación ejecutada

- `npm run lint`: aprobado.
- `npm run typecheck`: aprobado.
- `npm run test`: 9 pruebas aprobadas.
- `npm run build`: aprobado; PWA y service worker generados.
- `npm run test:e2e`: 2 ejecuciones bloqueadas porque Chromium de Playwright no está instalado; no se declara verificación visual.
