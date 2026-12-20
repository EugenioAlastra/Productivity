# ADR-049 — Movimientos paso a paso y PDF con vista previa

## Contexto

El formulario de movimientos completaba solo el tipo de dinero y saltaba al
monto. Las descripciones sugeridas se ordenaban por uso total, así que una
descripción vieja seguía arriba aunque ya no se usara. El PDF se descargaba
sin vista previa, los montos grandes partían en dos líneas, la clasificación
mostraba sólo gastos y la lista de mayores gastos era un top 5 fijo.

## Decisión

- Formulario en orden: fecha, ingreso o gasto, efectivo o digital,
  clasificación, monto (con el teclado abierto) y descripción. Cada paso
  aparece cuando se completa el anterior y nada se completa con lo usado
  antes. Una sugerencia sólo completa el texto.
- Sugerencias: las 6 descripciones con mayor puntaje por tipo, donde cada uso
  vale `0.5^(días/30)`. Lo que se deja de usar baja y lo nuevo sube.
- El informe se dibuja sobre una interfaz `Painter` con dos implementaciones:
  canvas para la vista previa (imágenes, funciona en cualquier teléfono, donde
  un PDF embebido no se muestra) y jsPDF para el archivo. Así la vista previa
  coincide con el PDF.
- Los textos se ajustan a una línea achicando la letra (montos) o con «…»
  (descripciones), en vez de partirse.
- Clasificación de ingresos además de gastos.
- Mayores gastos e ingresos con corte 80/20 (`paretoGroup`): los movimientos
  más grandes hasta sumar el 80% del dinero, con una línea que dice cuántos son
  sobre el total. Se listan hasta 25 por grupo.

## Consecuencias

Hay un toque más para descargar el PDF. La vista previa usa la fuente del
sistema en lugar de Helvetica, con diferencias mínimas de ancho.

## Revisión (R-112)

- Al abrir el formulario se enfoca el diálogo y no la fecha, para que el
  teclado no aparezca: la fecha de hoy casi nunca se cambia.
- El 80/20 agrupa por concepto (la misma descripción que usa «Gastos por
  categoría», sin distinguir mayúsculas): cada concepto aparece una vez, con
  su total y cuántas veces se registró.
- El gráfico de ingresos y gastos por mes tiene un eje de dinero con valores
  redondos (`axisTicks`) y líneas guía.

## Revisión (R-113)

La vista previa permite elegir PDF oscuro o claro. Uno es la paleta de la app;
el otro la invierte (`invertPalette`): el acento pasa a ser el fondo si es lo
bastante claro (si no, se usa un tono claro del acento) y el fondo original
pasa a texto, barras y marcas. Ingresos y gastos usan verdes y rojos más
oscuros sobre fondo claro para mantener el contraste.
