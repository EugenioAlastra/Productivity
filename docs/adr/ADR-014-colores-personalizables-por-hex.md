# ADR-014 — Colores personalizables por código HEX

## Estado

Aceptada — 01/08/2026.

## Decisión

Appearance ofrece para el color principal y el fondo un selector visual acompañado por un campo de código HEX. Ambos controles aceptan exactamente seis dígitos, normalizan el valor a minúsculas y persisten el resultado en el perfil solamente después de una entrada válida.

El fondo personalizado se almacena como propiedad opcional para mantener compatibilidad con perfiles locales o remotos creados antes de este cambio. Si falta, la interfaz conserva el fondo predeterminado del tema activo. A partir del fondo se deriva una paleta completa y accesible: superficies primaria y secundaria, barra de navegacion, selectores, bordes, lineas, sombras, texto y texto secundario. La luminosidad real del color elegido determina si la paleta necesita contraste claro u oscuro.

## Consecuencias

- El dorado original puede recuperarse escribiendo `#c7a75a`.
- El fondo oscuro original puede recuperarse escribiendo `#11120f`.
- Una entrada inválida muestra un error y no modifica el perfil ni las variables visuales.
- El selector nativo y el campo HEX permanecen sincronizados.
- Los paneles no conservan negro o beige del tema anterior al elegir otro fondo.
- El texto normal mantiene una relacion de contraste minima de 4.5:1 sobre las superficies derivadas.
