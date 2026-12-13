# ADR-020 — Logo versionado y renovación PWA

## Estado

Aceptada — 02/08/2026.

## Decisión

La aplicación adopta el emblema circular azul y marfil proporcionado por el propietario. Se genera una fuente cuadrada optimizada y derivados específicos para interfaz, favicon, Apple Touch y manifiesto PWA.

Los archivos internos usan el sufijo `v2` y los iconos de instalación usan `v3`, incluyendo variantes `any` y `maskable`. Todas las referencias externas cambian de URL. Esto evita la caché del navegador o del service worker. `index.html`, el manifiesto y los archivos del service worker se sirven con revalidación obligatoria. La identidad estable de la PWA queda explícita mediante `id` y `scope`.

## Consecuencias

- La marca se mantiene consistente en la interfaz, pestaña, acceso directo e instalación PWA.
- Un cambio futuro de identidad debe incrementar la versión del nombre de archivo.
- La imagen fuente fue adaptada mediante edición raster para eliminar el fondo fotográfico y producir un icono cuadrado legible.
- Android puede recortar la variante `maskable` sin perder el emblema.
- El launcher de Android, iOS o Windows puede retener iconos de accesos ya instalados; en ese caso el usuario debe quitar y reinstalar el acceso una vez.
