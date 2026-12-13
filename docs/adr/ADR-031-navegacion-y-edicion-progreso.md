# ADR-031 — Navegación y edición directa de progreso

## Decisión

Los objetivos listados en `Next week` y `Next month` son controles navegables. Al activarlos se seleccionan automáticamente el trimestre y el área de su fecha límite, se abre el roadmap y se centra el objetivo mediante `scrollIntoView`, trasladando también el foco para accesibilidad.

El progreso conserva el slider y agrega un campo numérico sincronizado de 0 a 100. Ambos actualizan el mismo `progressOverride`; los objetivos completados mantienen ambos controles deshabilitados.

## Consecuencias

- Un objetivo puede localizarse y editarse sin búsqueda manual por trimestre.
- Mouse, interacción táctil y teclado ofrecen el mismo resultado de dominio.
- La navegación mantiene la pila Atrás definida en ADR-030.
