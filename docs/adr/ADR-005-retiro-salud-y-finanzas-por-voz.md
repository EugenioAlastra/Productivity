# ADR-005: retiro seguro de Salud y finanzas por voz

## Estado

Aceptada.

## Decisión

La pestaña Salud se elimina de la interfaz y navegación. Sus tablas de Dexie se conservan porque borrarlas implicaría pérdida silenciosa de información existente.

Finanzas reutiliza Web Speech y un parser local determinista. La interpretación produce una propuesta editable; nunca crea movimientos antes de confirmar. No se almacena audio.

Dexie v4 incorpora clasificación financiera. Sólo los movimientos recurrentes anteriores se infieren como fijos; los demás quedan pendientes de revisión.

La eliminación de áreas ofrece archivo, reasignación o eliminación permanente. La opción destructiva requiere dos confirmaciones y las evaluaciones mensuales conservan snapshots.

## Consecuencias

No hay costo ni proveedor remoto. El reconocimiento depende del navegador y siempre conserva el registro manual como alternativa. Las tablas históricas de Salud podrán exportarse o recuperarse en una función futura, sin exposición en la navegación actual.
