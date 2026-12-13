# ADR-028: Entrada de cantidad semanal sin valor predeterminado

## Estado

Aceptado — 08/08/2026.

## Contexto

El campo `Times per week` comenzaba en 3 y normalizaba cada cambio inmediatamente. Al editar manualmente, los estados intermedios de un campo numérico podían sustituir la entrada del usuario por el límite 7.

## Decisión

Mantener el valor del control como texto mientras se edita, iniciarlo vacío para hábitos nuevos y convertirlo a número únicamente al guardar. El control es obligatorio y conserva los límites HTML de 1 a 7. La selección opcional de días queda deshabilitada mientras la cantidad esté vacía o fuera de rango.

## Consecuencias

- La cifra escrita se conserva sin transformaciones durante la edición.
- Los hábitos existentes siguen mostrando su cantidad almacenada.
- No se puede guardar una cantidad vacía ni fuera del rango semanal.
- Una prueba E2E cubre el estado inicial y los cambios de valor.
