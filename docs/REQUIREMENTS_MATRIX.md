# Matriz de requisitos

| ID | Fuente | Requisito | Clasificación | Checkpoint | Prioridad | Estado | Evidencia/prueba | Decisión o dependencia |
|---|---|---|---|---|---|---|---|---|
| R-001 | Especificación §5 | PWA web y escritorio | Prueba técnica | 1 | Alta | VERIFICADO | Build PWA aprobado | ADR-001 |
| R-002 | Especificación §6 | Pantalla Hoy ejecutable | MVP | 1 | Alta | IMPLEMENTADO | `src/App.tsx` | Falta E2E visual |
| R-003 | Rediseño trimestral | Áreas, estado deseado, objetivos medibles y tareas | MVP | R1 | Alta | VERIFICADO | Dexie + onboarding + roadmap + CRUD + restauración; E2E escritorio/móvil | ADR-002 |
| R-004 | Rediseño Calendar | Calendario interno sin tareas | Alcance retirado | R1 | Alta | RETIRADO EN R5 | Datos históricos conservados fuera de la UI | ADR-007 |
| R-005 | Rediseño Habits | Hábitos por área, registro retrospectivo y gráfico | MVP | R1 | Alta | IMPLEMENTADO | Registro persistente + SVG + crear/editar/archivar/eliminar/restaurar | ADR-002 |
| R-006 | Especificación §11 | Concentración | MVP | 1 | Alta | IMPLEMENTADO | Temporizador y pausas | Recuperación tras cierre pendiente |
| R-007 | Rediseño Progress/Settings | Progreso por área, apariencia, exportación y compartir | MVP | R1 | Alta | IMPLEMENTADO | Pruebas de cálculo + build | Auditoría a11y pendiente |
| R-008 | Especificación §12 | Importación de cronogramas | Alcance retirado | 2 | Alta | RETIRADO EN R5 | Código, pruebas y dependencias eliminados | ADR-007 |
| R-009 | Especificación §9 | Google Calendar | Alcance retirado | 4 | Media | RETIRADO EN R5 | Sin OAuth, adaptador ni UI | ADR-007 |
| R-010 | Especificación §20 | Android y widget Hoy | Prueba técnica | 4 | Alta | NO INICIADO | Pendiente | Toolchain nativo |
| R-011 | Bloque R3 | Retiro de la pestaña Salud sin borrar datos persistidos | Alcance retirado | R3 | Alta | IMPLEMENTADO | Navegación y pantalla eliminadas; tablas conservadas | ADR-005 |
| R-012 | Bloque R2 | Finanzas personales sin bancos | MVP ampliado | R2 | Alta | IMPLEMENTADO EN PRUEBA | Unidades menores, movimientos, balance, presupuestos persistentes | CRUD avanzado de categorías/objetivos parcial |
| R-013 | Bloque R2 | Pestaña global de tareas | Alcance retirado | R2 | Alta | RETIRADO EN R5 | Tabla histórica conservada | ADR-007 |
| R-014 | Bloque R2 | Planificación anual por cuatro trimestres e hitos | MVP ampliado | R2 | Alta | IMPLEMENTADO PARCIALMENTE | Selector anual/trimestral y tablas de planes/hitos | Revisión guiada de cierre trimestral pendiente |
| R-015 | Bloque R2 | Rueda de la vida mensual manual | MVP ampliado | R2 | Alta | IMPLEMENTADO | Radar responsive, snapshots y ratings locales | Comparación histórica ampliada pendiente |
| R-016 | Bloque R3 | Movimientos financieros por voz con confirmación | Alcance retirado | R3 | Alta | RETIRADO EN R8 | Código, UI, parser y pruebas eliminados | Registro exclusivamente manual; ADR-009 |
| R-017 | Bloque R3 | Gestión segura de áreas y snapshots históricos | MVP ampliado | R3 | Alta | IMPLEMENTADO | Inventario, archivo, reasignación, doble confirmación y transacciones | Snapshots mensuales se conservan |
| R-018 | Bloque R3 | Selector visual mensual de rueda de la vida | MVP ampliado | R3 | Alta | IMPLEMENTADO | Pastillas, auto-centrado, teclado y bloqueo futuro | ADR-005 |
| R-019 | Bloque R4 | Progreso objetivo ponderado y curva esperada por fechas | MVP ampliado | R4 | Alta | IMPLEMENTADO | `src/domain.ts`, pruebas deterministas y radar automático | ADR-006 |
| R-020 | Bloque R4 | Objetivos e hitos unificados con roadmap legible | MVP ampliado | R4 | Alta | IMPLEMENTADO | Dexie v5 + Goals | ADR-006 |
| R-021 | Bloque R4 | Navegación y pantallas principales reactivas al idioma | Transversal | R4 | Alta | IMPLEMENTADO PARCIALMENTE | navegación, Goals, Progress, Tasks y Settings; E2E de persistencia | Auditoría exhaustiva de diálogos heredados continúa |
| R-022 | Bloque R4 | Google Calendar y Tasks exclusivamente entrantes | Alcance retirado | R4 | Alta | SUPERSEDIDO EN R5 | Adaptador eliminado; datos históricos conservados | ADR-007 |
| R-023 | Bloque R5 | Today con hábitos, finanzas y estado general | MVP simplificado | R5 | Alta | VERIFICADO | E2E móvil/escritorio | ADR-007 |
| R-024 | Bloque R5 | Pesos iguales automáticos y objetivo simplificado | Regla de dominio | R5 | Alta | VERIFICADO | cálculo, migración v6 y pruebas | ADR-007 |
| R-025 | Bloque R5 | Navegación final de seis destinos e interfaz compacta | Transversal | R5 | Alta | VERIFICADO | E2E responsive y tokens compactos | ADR-007 |
| R-026 | Bloque R5 | i18n completa del alcance visible restante | Transversal | R5 | Alta | VERIFICADO | diccionario único, Intl y E2E | ADR-007 |
| R-027 | Solicitud 29/07/2026 | Sincronización privada bidireccional single-user | Transversal | R7 | Crítica | IMPLEMENTADO LOCALMENTE / BLOQUEADO REMOTO | Cola Dexie v7, Auth, push/pull, Realtime, LWW, tombstones; tablas y RLS verificadas por API | Deshabilitar signup, migrar ID a text y probar dos dispositivos; ADR-008 |
| R-028 | Solicitud 29/07/2026 | Dictado nativo mediante texto, múltiples movimientos y confirmación | Alcance retirado | R6 | Crítica | RETIRADO EN R8 | Código, UI, parser y pruebas eliminados | Registro exclusivamente manual; ADR-009 |
| R-029 | Solicitud 29/07/2026 | Toda fecha visible en DD/MM/AAAA | Transversal | R6 | Crítica | IMPLEMENTADO LOCALMENTE | `src/dates.ts`, campos accesibles y pruebas | Auditoría E2E visual pendiente |
| R-030 | Solicitud actual | Registro de transacciones exclusivamente manual | MVP | R8 | Crítica | IMPLEMENTADO | Formulario CRUD sin micrófono, transcripción ni API paga | ADR-009 |
| R-031 | Solicitud actual | Gráficos mensuales de ingresos y gastos por categoría | MVP ampliado | R8 | Alta | IMPLEMENTADO | Agregación probada, SVG interactivo, vacío, selector de periodo y E2E responsive | ADR-009 |
| R-032 | Solicitud actual | Patrimonio USD manual y separado de movimientos ARS | MVP ampliado | R8 | Alta | IMPLEMENTADO | Dexie v8, CRUD de inversiones y cálculos unitarios/E2E | Sin conversión ni cotización; ADR-009 |
| R-033 | Solicitud actual | Selector visual, donuts por clasificación y tabla responsive en Finance | MVP ampliado | R9 | Alta | VERIFICADO LOCALMENTE | Unitarias de clasificación y E2E móvil/escritorio con uno y varios segmentos | ADR-009 |
| R-034 | Solicitud actual | Rueda de Progress completa dentro del alto inicial de escritorio | Transversal | R9 | Alta | VERIFICADO LOCALMENTE | E2E comprueba límites de viewport y representación de una, dos y tres áreas | Sin cambios de cálculo |
| R-035 | Solicitud actual | Habits compacto con selector diario e historial porcentual | MVP ampliado | R9 | Alta | VERIFICADO LOCALMENTE | Regla unitaria 0/50/100 y E2E retrospectivo móvil/escritorio | ADR-010 |
