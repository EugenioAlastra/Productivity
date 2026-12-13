# ADR-017 — Avance manual de objetivos

## Estado

Aceptada — 02/08/2026.

## Contexto

El progreso era binario: un objetivo aportaba 0% hasta completarse y 100% al finalizar. Esto mantenía la rueda de vida en el centro aunque existiera trabajo parcial real. La trayectoria esperada no representa avance ejecutado y el usuario decidió retirarla de la presentación.

## Decisión

Cada objetivo activo admite un avance real manual entre 0% y 100%. Todos los objetivos del área y trimestre pesan lo mismo; el avance del área es la media aritmética de sus porcentajes.

El control se presenta directamente en la tarjeta del objetivo dentro del roadmap. El diálogo Edit conserva únicamente nombre, fecha y detalles del objetivo.

Completar un objetivo establece su avance en 100% y conserva el valor manual anterior. Si se reabre, recupera ese valor previo. Un objetivo no completado puede registrar avance parcial, pero no se considera cumplido aunque llegue manualmente a 100%.

La regla `At risk` permanece independiente del porcentaje: sólo existe cuando un objetivo no completado supera su fecha límite. El progreso esperado deja de mostrarse en el encabezado del área, las tarjetas de Progress y las visualizaciones radiales.

## Consecuencias

- La rueda representa trabajo parcial confirmado por el usuario sin inferir avance por el mero paso del tiempo.
- Los objetivos históricos sin `progressOverride` mantienen compatibilidad y se interpretan como 0% si están pendientes o 100% si están completados.
- El campo se sincroniza como parte del objeto Project existente y no requiere un servicio externo.
- La media igualitaria, límites y completado automático están cubiertos por pruebas unitarias y E2E.
