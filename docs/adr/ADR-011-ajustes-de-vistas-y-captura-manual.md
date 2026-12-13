# ADR-011 — Ajustes de vistas y captura manual

## Estado

Aceptada — 30/07/2026.

## Decisión

Today usa el alto disponible del viewport y limita el desplazamiento a la lista de hábitos. Finance agrupa encabezado, selector mensual, métricas y donuts en una primera pantalla compacta, dejando patrimonio USD y movimientos en el flujo inferior.

Goals muestra un acceso propio a objetivos archivados, con restauración explícita. Las fechas mantienen la representación manual `DD/MM/AAAA` y agregan un calendario nativo opcional.

El formulario de movimientos conserva persistencia manual y pasa a una secuencia fecha, tipo, clasificación, importe y descripción. Tipo y clasificación son botones; las clasificaciones dependen del tipo. Las descripciones previas se sugieren desde datos locales mediante `datalist`, sin servicios externos ni creación automática.

Los ingresos admiten las clasificaciones Fixed, Variable y Occasional. USD holdings incorpora entradas rápidas separadas para ajustar ahorro e inversión: los importes positivos suman y los negativos registran retiros en la categoría correspondiente. Cada confirmación actualiza de inmediato el subtotal y el patrimonio total. La entrada rápida de inversión crea un registro local editable con capital y valor actual iguales al importe confirmado.

Los ajustes rápidos no forman un historial visible: los de ahorro permanecen en el saldo agregado y los de inversión se identifican como ajustes internos excluidos de la lista. Las inversiones creadas explícitamente siguen siendo editables.

USD savings se divide en Cash USD savings y Digital USD savings. Ambos tienen captura independiente dentro de un bloque visual común y el valor principal es siempre su suma. Los registros históricos que sólo poseen `savingsMinor` se consideran digitales para conservar íntegramente el saldo existente.

Una transacción nueva comienza en Income, sin impedir cambiar explícitamente a Expense. El registro rápido sustituye al botón superior “Add investment”, aunque las inversiones existentes conservan sus acciones de edición y eliminación.

La fecha límite es la fuente de verdad para asignar un objetivo a un único trimestre calendario. Los campos históricos `quarterIds` permanecen por compatibilidad de almacenamiento, pero no intervienen en la presentación ni en el cálculo; cada trimestre calcula sus pesos y progreso exclusivamente con objetivos cuya fecha cae dentro de él.

## Consecuencias

- El modelo USD agrega campos opcionales de efectivo y digital sin cambiar tablas; la compatibilidad histórica evita una migración destructiva.
- Restaurar o registrar sigue siendo una acción explícita del usuario.
- Las sugerencias permanecen locales y sólo reutilizan descripciones ya confirmadas.
- Categoría y medio de pago dejan de solicitarse en nuevas capturas; se conservan al editar registros históricos.
