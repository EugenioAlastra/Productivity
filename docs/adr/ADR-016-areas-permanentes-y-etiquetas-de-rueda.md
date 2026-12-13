# ADR-016 — Áreas permanentes y etiquetas de rueda

## Estado

Aceptada — 02/08/2026.

## Contexto

Las áreas representan dimensiones estables de la vida, mientras que los objetivos representan resultados acotados en el tiempo. El filtrado histórico por año hacía desaparecer áreas al navegar entre períodos y modificaba los ejes de la rueda de vida. Además, los nombres extensos se recortaban en el SVG.

## Decisión

El inventario de áreas activas es global y no se filtra por año ni trimestre. Goals mantiene las mismas tarjetas de área al cambiar de período y filtra únicamente los objetivos por la fecha límite correspondiente al trimestre seleccionado.

Today y Progress calculan métricas para todas las áreas activas, incluso si alguna no contiene objetivos en el trimestre vigente. Así, los ejes de la rueda permanecen estables entre períodos.

Las etiquetas SVG mayores a 16 caracteres se dividen de manera equilibrada entre palabras en un máximo de dos renglones. Un nombre formado por una sola palabra extensa se divide por su punto medio. El gráfico reserva un anillo exterior reduciendo el radio de la figura y ubica allí etiquetas centradas, evitando que crezcan hacia el centro. El elemento conserva el nombre completo mediante `aria-label`.

La rueda no compacta amplía horizontalmente su `viewBox` con margen simétrico y adopta una relación de aspecto 1.4. Esto conserva las posiciones relativas del círculo y las etiquetas mientras evita cortar texto en los extremos. La rueda compacta mantiene proporción cuadrada.

Los filtros de área en Habits se presentan como carrusel con botones anterior/siguiente, desplazamiento táctil, `scroll-snap` y scrollbar nativo oculto.

## Consecuencias

- Los campos históricos `year` y `quarterId` de Area permanecen por compatibilidad, pero ya no determinan visibilidad.
- Archivar un área continúa retirándola de todas las vistas.
- Un área sin objetivos trimestrales se mantiene como eje con métrica cero hasta definir la futura fórmula de progreso continuo.
- La estabilidad entre años y el salto de línea se verifican mediante E2E en móvil y escritorio.
