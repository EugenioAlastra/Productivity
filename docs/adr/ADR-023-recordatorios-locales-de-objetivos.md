# ADR-023 — Recordatorios locales de objetivos

## Contexto

Los objetivos necesitan avisos a 7 días, 3 días y el día de su fecha límite. El proyecto incorpora Web Push con credenciales VAPID exclusivas, persistencia privada en Supabase y un proceso programado remoto en Vercel.

## Decisión

La PWA solicita el permiso del sistema mediante una acción explícita en Settings y registra cada dispositivo autenticado en `push_subscriptions`. Un cron protegido de Vercel se ejecuta diariamente a las 09:00 UTC (06:00 de Buenos Aires), consulta mediante una clave secreta exclusivamente servidora los objetivos activos que vencen exactamente en 7, 3 o 0 días y envía Web Push. `goal_reminder_deliveries` reserva cada combinación de dispositivo, objetivo, fecha límite y anticipación para evitar duplicados. La comprobación local al abrir o recuperar primer plano se conserva como degradación.

Los objetivos completados o archivados no generan avisos. Cambiar la fecha límite crea un calendario nuevo y no reutiliza las marcas de la fecha anterior.

## Consecuencias

- El ejemplo con vencimiento 16/08/2026 genera avisos el 09/08, 13/08 y 16/08.
- La entrega Web Push inmediata se verificó desde un dispositivo Android registrado, incluyendo backend, cifrado VAPID y recepción por service worker.
- El cron está desplegado y protegido; la primera ejecución natural de las 06:00 queda pendiente de observación operativa en los logs de Vercel.
- Suscripciones vencidas con respuestas 404/410 se eliminan y los demás fallos no se marcan como entregas exitosas.

## Actualización 13/12/2026

El cron remoto (`api/cron/goal-reminders.ts`) consulta sólo los objetivos de
los propietarios con suscripción activa y lee en páginas de 1000 filas. Las
reglas de selección, fecha local y mensajes están en `api/_reminders.ts`
(ignorado por Vercel como función) con pruebas unitarias. Una zona horaria
inválida usa `America/Argentina/Buenos_Aires` en lugar de interrumpir el envío.
