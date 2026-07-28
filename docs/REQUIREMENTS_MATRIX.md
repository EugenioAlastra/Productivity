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
| R-011 | Bloque R3 | Retiro de la pestaña Salud sin borrar datos persistidos | Alcance retirado | R3 | Alta | IMPLEMENTADO | Navegación y pantalla eliminadas; tablas conservadas | ADR-005 |
| R-012 | Bloque R2 | Finanzas personales sin bancos | MVP ampliado | R2 | Alta | IMPLEMENTADO EN PRUEBA | Unidades menores, movimientos, balance, presupuestos persistentes | CRUD avanzado de categorías/objetivos parcial |
| R-013 | Bloque R2 | Pestaña global de tareas | MVP ampliado | R2 | Alta | IMPLEMENTADO | Clasificación, CRUD y migración `dueDate` | Tareas excluidas de Calendar/Google por arquitectura |
| R-014 | Bloque R2 | Planificación anual por cuatro trimestres e hitos | MVP ampliado | R2 | Alta | IMPLEMENTADO PARCIALMENTE | Selector anual/trimestral y tablas de planes/hitos | Revisión guiada de cierre trimestral pendiente |
| R-015 | Bloque R2 | Rueda de la vida mensual manual | MVP ampliado | R2 | Alta | IMPLEMENTADO | Radar responsive, snapshots y ratings locales | Comparación histórica ampliada pendiente |
| R-016 | Bloque R3 | Movimientos financieros por voz con confirmación | MVP ampliado | R3 | Alta | IMPLEMENTADO | Parser local, vista previa editable y pruebas específicas | Web Speech depende del navegador |
| R-017 | Bloque R3 | Gestión segura de áreas y snapshots históricos | MVP ampliado | R3 | Alta | IMPLEMENTADO | Inventario, archivo, reasignación, doble confirmación y transacciones | Snapshots mensuales se conservan |
| R-018 | Bloque R3 | Selector visual mensual de rueda de la vida | MVP ampliado | R3 | Alta | IMPLEMENTADO | Pastillas, auto-centrado, teclado y bloqueo futuro | ADR-005 |
| R-019 | Bloque R4 | Progreso objetivo ponderado y curva esperada por fechas | MVP ampliado | R4 | Alta | IMPLEMENTADO | `src/domain.ts`, pruebas deterministas y radar automático | ADR-006 |
| R-020 | Bloque R4 | Objetivos e hitos unificados con roadmap legible | MVP ampliado | R4 | Alta | IMPLEMENTADO | Dexie v5 + Goals | ADR-006 |
| R-021 | Bloque R4 | Navegación y pantallas principales reactivas al idioma | Transversal | R4 | Alta | IMPLEMENTADO PARCIALMENTE | navegación, Goals, Progress, Tasks y Settings; E2E de persistencia | Auditoría exhaustiva de diálogos heredados continúa |
| R-022 | Bloque R4 | Google Calendar y Tasks exclusivamente entrantes | Integración | R4 | Alta | IMPLEMENTADO LOCALMENTE | scopes readonly, adaptador y pruebas de mapeo | Credencial/cuenta real requerida |
