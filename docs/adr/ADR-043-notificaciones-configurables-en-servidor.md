# ADR-043 — Notificaciones configurables en el servidor

## Estado

Aceptada — 14/12/2026. Reemplaza el horario fijo de ADR-023.

## Contexto

El push funcionaba, pero no había forma de configurarlo: sin preferencias, con
el idioma de la suscripción fijo y un único cron diario de Vercel (el plan
Hobby no permite más frecuencia).

## Decisión

- Las preferencias viven en el perfil sincronizado (`notificationPrefs`,
  `quietHoursStart/End`): vencimientos de objetivos, recordatorio de hábitos
  pendientes y resumen matinal, cada uno con su hora local.
- `/api/cron/notifications` lee perfil, objetivos, hábitos, registros del día,
  áreas y pausas con la clave de servicio, calcula la hora local de cada
  suscripción y envía lo que corresponda dentro de una ventana de 3 horas,
  fuera de las horas de silencio y en el idioma del perfil. Las entregas se
  reservan en `goal_reminder_deliveries` / `notification_deliveries` (únicas),
  así el envío es idempotente.
- Un job `pg_cron` + `pg_net` de Supabase llama al despachador cada 15
  minutos. Se autentica con un token aleatorio generado en SQL y guardado en
  Supabase Vault; el servidor sólo conoce su hash (`notification_dispatch_tokens`,
  con RLS y sin políticas). No hacen falta variables nuevas en Vercel y el
  token nunca se copia ni se versiona. El cron diario de Vercel queda como
  respaldo y ejecuta el mismo despachador.
- El cliente actualiza idioma y zona horaria de la suscripción del
  dispositivo; los recordatorios dentro de la página quedan sólo para el modo
  local, sin duplicar el push.

## Consecuencias

- Migración aditiva `docs/backend/supabase-v4-notifications.sql`, aplicada
  después de desplegar el endpoint.
- Si cambia el dominio de producción hay que reprogramar el job.
