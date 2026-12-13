# ADR-027: Drill-down financiero por descripcion

## Decision

Cada segmento de los donuts mensuales de ingresos y gastos permite abrir un grafico de barras. El detalle agrupa los movimientos de la clasificacion seleccionada por su descripcion persistida, suma descripciones iguales, ordena los aportes de mayor a menor y representa el importe en el eje vertical. Las barras heredan exactamente el color del segmento.

## Motivo

La clasificacion explica la distribucion general, mientras la descripcion escrita por la persona explica su composicion concreta sin incorporar un segundo dato ni modificar movimientos existentes.

## Consecuencias

Las descripciones vacias se agrupan bajo una etiqueta localizada. El calculo es derivado, local y mensual: no modifica datos. El mismo comportamiento se aplica a todas las clasificaciones admitidas de ingresos y gastos y se prueba en dominio y en navegador.

El detalle se presenta como un subpanel desplazable cuando hay muchas descripciones. Un control de cierre visible y accesible permite volver inmediatamente al resumen del donut.
