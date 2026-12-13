# ADR-013 — Despliegue Vercel y actualización PWA

## Estado

Aceptada — 31/07/2026.

## Decisión

La aplicación web y PWA se publica en el proyecto Vercel `productivity`, con URL estable `https://productivity-rust.vercel.app`. Las variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y `VITE_SYNC_REQUIRED` se administran como variables de producción de Vercel y no se versionan.

`sw.js`, `registerSW.js` y `manifest.webmanifest` usan revalidación obligatoria. Workbox reclama los clientes y activa inmediatamente la versión nueva. El comando reproducible `npm run deploy -- --yes` publica una versión validada en el mismo origen.

## Consecuencias

- La instalación móvil conserva su URL y sus datos locales entre versiones.
- Los cambios locales no se consideran publicados hasta completar el despliegue de producción.
- Supabase sincroniza datos; Vercel distribuye la interfaz. Ninguno sustituye al otro.
- La CLI de despliegue usa una versión fijada mediante `npx` y no forma parte de las dependencias de la aplicación.
