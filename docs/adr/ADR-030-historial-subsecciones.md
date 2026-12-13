# ADR-030 — Historial nativo de subsecciones

## Contexto

Las subsecciones de Goals tenían controles visuales para volver, pero no participaban del historial del navegador. En una PWA o navegador móvil, el gesto o botón Atrás podía abandonar la aplicación en lugar de volver a la vista anterior.

## Decisión

Cada entrada a `Next week`, `Next month` o al detalle de un área agrega un estado liviano mediante History API. El evento `popstate` restaura la subsección correspondiente sin recargar la aplicación. Los botones Atrás de la interfaz consumen el mismo historial, por lo que ambas formas de navegación conservan una única jerarquía coherente.

La secuencia anidada queda: detalle de área → horizonte próximo → Goals. Cuando un área se abre directamente desde Goals, Atrás vuelve a Goals.

## Consecuencias

- El botón o gesto Atrás del celular, navegador o computadora no cierra la PWA mientras exista una subsección interna previa.
- La navegación no cambia ni persiste datos de dominio.
- La conducta queda cubierta por una prueba E2E que usa el historial real del navegador.
