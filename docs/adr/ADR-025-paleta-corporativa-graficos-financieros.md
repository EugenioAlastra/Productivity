# ADR-025: Paleta corporativa para graficos financieros

## DecisiÃ³n

Los primeros colores de la paleta de los graficos de distribucion financiera pasan a ser cobre apagado (`#b07a58`) y azul pizarra (`#6c7fa3`). Los colores restantes se conservan para mantener la diferenciacion de distribuciones con mas categorias.

## Motivo

Ambos tonos conservan contraste y diferenciacion sobre las superficies azul oscuro de la aplicacion, mientras aportan una apariencia mas sobria, formal y empresarial que el amarillo y el celeste saturados anteriores.

## Consecuencias

La misma paleta alimenta los segmentos SVG y sus leyendas, por lo que el cambio permanece consistente sin modificar datos ni reglas financieras. Una comprobacion E2E protege los valores adoptados.
