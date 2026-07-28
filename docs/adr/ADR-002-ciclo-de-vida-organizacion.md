# ADR-002: ciclo de vida de áreas, objetivos y hábitos

## Estado

Aceptada.

## Decisión

Áreas, objetivos y hábitos pueden crearse, editarse, archivarse y eliminarse después del onboarding.

- Archivar es reversible a nivel de datos y oculta el elemento de las vistas activas.
- Eliminar exige confirmación explícita.
- Al eliminar un área se eliminan sus objetivos, hábitos y registros de hábitos; las tareas se conservan sin área ni objetivo.
- Al eliminar un objetivo, las tareas y hábitos se conservan sin objetivo asociado.
- Al eliminar un hábito se elimina también su historial.
- Las operaciones con dependencias se ejecutan en una transacción local.

## Motivos

Las tareas representan trabajo realizado o pendiente y no deben perderse por eliminar una estructura organizativa. Los registros de hábitos no tienen significado sin su hábito y se eliminan con él. La separación entre archivo y eliminación permite una opción reversible sin impedir el derecho de eliminación definitiva.

## Consecuencias

La versión 2 de IndexedDB incorpora el estado `archived` de objetivos y migra registros existentes como activos. Una pantalla futura de elementos archivados deberá permitir restaurarlos.
