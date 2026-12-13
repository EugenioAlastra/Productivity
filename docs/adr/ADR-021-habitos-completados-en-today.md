# ADR-021: Hábitos completados al pie de Today

## Decisión

La tarjeta `Today's habits` presenta primero los hábitos pendientes sin agregarles un título. Cuando existe al menos un hábito cumplido, muestra debajo un separador traducido `Completed` / `Completados` y vuelve a agrupar allí los hábitos cumplidos por área.

La interacción continúa usando el registro diario existente: marcar o desmarcar sólo cambia la ubicación derivada del hábito y no introduce un nuevo estado persistido. La barra vertical del panel adopta un riel discreto y un control redondeado basado en los colores del tema, con reglas para Firefox y navegadores WebKit/Blink.

## Consecuencias

- El orden pendiente/completado responde inmediatamente al registro del día.
- Los nombres de área se conservan en ambas secciones.
- El separador no ocupa espacio cuando no hay hábitos completados.
- No se agrega un encabezado para los hábitos pendientes.
