# ADR-003: interpretación local y reconciliación de calendario

## Estado

Aceptada.

## Decisión

- La extracción PDF reconstruye líneas usando coordenadas de texto antes de interpretar el cronograma.
- El parser admite listas por día y grillas con días como columnas y horarios como filas.
- Una transcripción se divide en varios compromisos y produce una vista previa editable por evento.
- Ningún evento interpretado se persiste antes de confirmar.
- Cada evento enviado a Google incluye `productivityId` en propiedades privadas.
- La reconciliación busca por ID remoto, ID interno y, como recuperación, una huella de título y horario.
- Ante conflicto gana la marca temporal más reciente; en empate se conserva la versión remota para evitar ciclos de escritura.

## Consecuencias

La integración reduce duplicados incluso tras una respuesta interrumpida o un vínculo local faltante. La prueba real de OAuth continúa dependiendo de una cuenta autorizada. Las tablas con celdas combinadas o encabezados irregulares siguen siendo experimentales y siempre pasan por confirmación humana.
