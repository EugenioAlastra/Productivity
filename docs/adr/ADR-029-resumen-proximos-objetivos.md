# ADR-029 — Resumen de próximos objetivos

## Contexto

Goals necesita anticipar los objetivos de todas las áreas que vencen pronto sin obligar a recorrer cada trimestre. Los objetivos abiertos cuya fecha ya pasó también deben permanecer visibles en ambos horizontes bajo `Pending`.

## Decisión

Se agregan dos bloques de acceso entre el selector trimestral y las tarjetas de áreas. Cada uno abre una subsección dedicada: `Next month` usa una ventana inclusiva desde hoy hasta 30 días y `Next week` desde hoy hasta 7 días. Ambas consultan todos los objetivos activos, independientemente del trimestre seleccionado, excluyen completados y archivados, agrupan por área y ordenan cada grupo por fecha límite ascendente.

El resumen y su contador comparten además el inventario de áreas visibles como límite. Los objetivos asociados a áreas archivadas o inexistentes no se cuentan ni se muestran, evitando diferencias entre el total anunciado y las filas del detalle.

Cada agrupación de área se presenta como un contenedor visual independiente con su indicador de color. Esta jerarquía se aplica por igual a ambos horizontes y no altera el orden cronológico, la clasificación `Pending`/`Upcoming` ni la navegación existente.

Los objetivos con fecha anterior a hoy se clasifican como `Pending` y aparecen en los dos bloques. El día de vencimiento se considera próximo, coherentemente con la regla existente que activa `At risk` recién al día siguiente.

## Consecuencias

- Los dos resúmenes son bilingües, responsive y permiten abrir el detalle del área correspondiente.
- No se modifica ni duplica información; la vista se deriva de los objetivos existentes.
- “Mes” se implementa como horizonte operativo de 30 días, evitando diferencias por longitud del mes calendario.
