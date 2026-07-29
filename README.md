# App de productividad integral

Primera prueba técnica de una aplicación de productividad para universitarios. La aplicación prioriza un recorrido local y offline sin servicios pagos; las integraciones externas se incorporan mediante adaptadores.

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

Las pruebas E2E requieren `npx playwright install chromium` antes de ejecutar `npm run test:e2e`. No se necesitan credenciales para el modo local.

## Sincronización privada (pendiente de credenciales)

La arquitectura remota elegida es Supabase. Para activarla se necesita crear un proyecto gratuito privado, deshabilitar el registro público, crear el único usuario autorizado y ejecutar `docs/backend/supabase.sql`. No compartas la clave `service_role`: la aplicación sólo deberá recibir la URL y clave pública del proyecto. La conexión aún no está activa y el modo actual continúa siendo exclusivamente local.

El micrófono requiere `https://` o `localhost`. Una dirección LAN `http://192.168...` no es un entorno válido para probar voz en Chrome Android.
