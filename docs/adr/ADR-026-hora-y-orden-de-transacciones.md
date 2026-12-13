# ADR-026: Hora y orden de registro de transacciones

## Decision

La tabla de movimientos muestra la fecha operativa de cada transaccion y, debajo, la hora local derivada de `createdAt` en formato de 24 horas `HH:mm`. Los movimientos del mes seleccionado se ordenan por `createdAt` descendente, con un desempate estable por identificador.

## Motivo

La fecha indica a que jornada financiera pertenece el movimiento, mientras `createdAt` representa el instante real de registro. Separar ambos conceptos permite conservar movimientos retrospectivos y, al mismo tiempo, presentar primero lo registrado mas recientemente.

## Consecuencias

No se modifica el esquema persistido porque todas las transacciones ya conservan `createdAt`. La edicion mantiene la hora original y la duplicacion genera una nueva hora, por lo que el duplicado aparece primero. Los registros historicos siguen siendo compatibles.
