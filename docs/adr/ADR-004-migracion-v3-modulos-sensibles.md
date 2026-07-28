# ADR-004: migración v3 y módulos sensibles

## Estado

Aceptada para el bloque R2.

## Decisión

Se amplía la base local existente mediante Dexie v3. La migración es aditiva: conserva IDs, onboarding, áreas, proyectos, tareas, hábitos, eventos y registros anteriores. Salud, finanzas, hitos y rueda mensual tienen tablas propias.

Las tareas separan ejecución (`scheduledDate`, `scheduledTime`) de vencimiento (`dueDate`). Para compatibilidad, el `dueDate` histórico se copia a `scheduledDate` sin borrarse.

Los importes financieros se almacenan en unidades menores enteras. Salud y finanzas no poseen adaptadores externos habilitados.

## Consecuencias

El modo local funciona sin credenciales ni costos. GPS de fondo, conexión bancaria y recomendaciones médicas o financieras quedan fuera. Los flujos avanzados se incorporarán sobre estas tablas sin migraciones destructivas.
