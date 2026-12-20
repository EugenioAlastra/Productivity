# ADR-048 — Hoy prioriza el registro

## Contexto

En el teléfono, la tarjeta «Lo próximo» mostraba el texto completo de cada
objetivo y empujaba el botón de registrar movimientos fuera de la primera
pantalla. Además, al elegir Ingreso o Gasto el formulario marcaba solo la
clasificación (fijo, variable…) usada la última vez, y la persona podía guardar
una clasificación que no eligió.

## Decisión

- El botón «Registrar movimiento» pasa al encabezado de Hoy: en el teléfono
  ocupa todo el ancho y queda visible sin desplazarse.
- «Lo próximo» se pliega por defecto y muestra sólo dos contadores:
  objetivos vencidos y objetivos que vencen en los próximos 7 días
  (`goalDeadlineCounts`). Al tocarlo se despliega la lista anterior. Mientras
  falten pasos iniciales (área, hábito u objetivo) arranca abierto.
- La memoria del último movimiento guarda sólo el tipo de dinero. La
  clasificación siempre la elige la persona; cambiar entre Ingreso y Gasto la
  limpia. Tocar una descripción frecuente sigue completándola, porque es una
  elección explícita.
- La navegación omite la animación si el navegador no captura el cuadro a
  tiempo, para que la sección siempre cambie.

## Consecuencias

Los hábitos de hoy quedan más arriba en la primera pantalla. Hay un toque más
para ver el detalle de los objetivos, a cambio de registrar más rápido.
