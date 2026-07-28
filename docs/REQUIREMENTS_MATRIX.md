# Matriz de requisitos

| ID | Fuente | Requisito | Clasificación | Checkpoint | Prioridad | Estado | Evidencia/prueba | Decisión o dependencia |
|---|---|---|---|---|---|---|---|---|
| R-001 | Especificación §5 | PWA web y escritorio | Prueba técnica | 1 | Alta | VERIFICADO | Build PWA aprobado | ADR-001 |
| R-002 | Especificación §6 | Pantalla Hoy ejecutable | MVP | 1 | Alta | IMPLEMENTADO | `src/App.tsx` | Falta E2E visual |
| R-003 | Rediseño trimestral | Áreas, estado deseado, objetivos medibles y tareas | MVP | R1 | Alta | VERIFICADO | Dexie + onboarding + roadmap + CRUD + restauración; E2E escritorio/móvil | ADR-002 |
| R-004 | Rediseño Calendar | Calendario interno sin tareas | MVP | R1 | Alta | IMPLEMENTADO | Día, 4 días, semana, mes, año y agenda | Drag y sincronización Google pendientes |
| R-005 | Rediseño Habits | Hábitos por área, registro retrospectivo y gráfico | MVP | R1 | Alta | IMPLEMENTADO | Registro persistente + SVG + crear/editar/archivar/eliminar/restaurar | ADR-002 |
| R-006 | Especificación §11 | Concentración | MVP | 1 | Alta | IMPLEMENTADO | Temporizador y pausas | Recuperación tras cierre pendiente |
| R-007 | Rediseño Progress/Settings | Progreso por área, apariencia, exportación y compartir | MVP | R1 | Alta | IMPLEMENTADO | Pruebas de cálculo + build | Auditoría a11y pendiente |
| R-008 | Especificación §12 | PDF, imágenes y voz | Prueba técnica | 2 | Alta | VERIFICADO LOCALMENTE | PDF preserva filas/columnas, grillas tabulares, OCR, múltiples eventos por voz, vista previa y confirmación; pruebas unitarias | Documentos complejos reales requieren validación continua |
| R-009 | Especificación §9 | Google Calendar | MVP | 4 | Media | IMPLEMENTADO EN PRUEBA | Identidad interna remota, huella anti-duplicados y última edición; pruebas unitarias | OAuth y prueba con cuenta real requieren credencial/cuenta |
| R-010 | Especificación §20 | Android y widget Hoy | Prueba técnica | 4 | Alta | NO INICIADO | Pendiente | Toolchain nativo |
| R-011 | Especificación §18 | Salud, finanzas y comunidad | Posterior confirmado | Futuro | Baja | POSTERGADO | `DEFERRED_SCOPE.md` | Validación futura |
