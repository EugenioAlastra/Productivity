# App de productividad integral

Primera prueba técnica de una aplicación de productividad para universitarios. La aplicación prioriza un recorrido local y offline sin servicios pagos; las integraciones externas se incorporan mediante adaptadores.

Producción: <https://productivity-rust.vercel.app>

Después de validar un cambio destinado al usuario, publicarlo en la misma URL con `npm run deploy -- --yes`. Vercel conserva las variables de Supabase y `vercel.json` evita que el navegador retenga una versión antigua del service worker.

## Estado

Checkpoint 0 verificado y Checkpoint 1 en curso. Ya existe un recorrido local con introducción, onboarding, pantalla Hoy, calendario, proyectos, tareas, hábitos, concentración, progreso, temas y persistencia IndexedDB.

## Documentos de autoridad

- `MASTER_PROMPT_CODEX.md`
- `docs/source/Especificacion_Funcional_Final_App_Productividad.md`

## Ejecutar

Requiere Node.js 22 o posterior.

```bash
npm install
npm run dev
```

## Verificar

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Las pruebas E2E requieren `npx playwright install chromium` antes de ejecutar `npm run test:e2e`. `@playwright/test` está fijado a una versión exacta para que coincida con el navegador instalado. No se necesitan credenciales para el modo local.

Pruebas unitarias principales:

- `src/syncEngine.test.ts`: motor de sincronización con IndexedDB en memoria (`fake-indexeddb`) y servidor simulado.
- `src/supabaseRemote.test.ts`: adaptador de Supabase (paginación, cursor incremental, compatibilidad sin la columna).
- `src/components/*.test.tsx`: componentes con Testing Library (`// @vitest-environment jsdom`).
- `src/i18n/copy.test.ts`: paridad de claves ES/EN.

## Sincronización privada (pendiente de credenciales)

La arquitectura remota usa Supabase. Copiá `.env.example` como `.env.local`, configurá la URL y clave pública, ejecutá `docs/backend/supabase.sql`, deshabilitá el registro público y creá el único usuario autorizado. No compartas la clave `service_role`.

La sesión se conserva en cada dispositivo. IndexedDB mantiene la copia local y la cola; la aplicación sincroniza al abrir, enfocar, reconectar, después de cambios, cada 30 segundos y mediante Realtime. Si el esquema se creó con una versión anterior, ejecutá también `docs/backend/supabase-v2-text-ids.sql`. Para que cada dispositivo descargue sólo los cambios nuevos, ejecutá `docs/backend/supabase-v3-server-cursor.sql` (aditivo; sin él la app hace una lectura completa paginada).

El micrófono requiere `https://` o `localhost`. Una dirección LAN `http://192.168...` no es un entorno válido para probar voz en Chrome Android.
