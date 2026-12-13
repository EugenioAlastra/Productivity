# ADR-012 — Navegación móvil e hidratación remota

## Estado

Aceptada — 30/07/2026.

## Decisión

El historial de Habits comienza en el inicio del trimestre vigente o en la creación del primer hábito, lo que resulte posterior. Al cambiar de trimestre el gráfico comienza un rango nuevo.

En pantallas móviles la barra inferior expone Today, Goals, Habits, Finance y Progress. Settings se muestra como control superior izquierdo. Estos cambios están limitados por media queries y no alteran escritorio.

Cuando un dispositivo entra a una cuenta cuya migración remota ya existe, primero descarga los registros del propietario. Después elimina de las tablas de producto únicamente datos locales que no tengan registro de sincronización. Los cambios locales con cola se conservan y siguen el flujo normal.

Los carruseles móviles centran el período seleccionado al montarse. History dibuja datos hasta hoy y conserva fechas futuras vacías hasta el fin del trimestre para permitir desplazamiento en ambos sentidos. El contenido móvil reserva zonas para Settings y la navegación inferior.

Progress usa el mismo color en el estado de cada tarjeta y en el nombre correspondiente de la rueda: Ahead verde, On track rojo y Completed celeste.

La señal semántica se integra con la estética oscura mediante fondos mate de baja saturación, borde tonal casi imperceptible y sombra ambiental. En SVG se usa un contorno fino del color de superficie y una sombra mínima para sostener el contraste sin apariencia de neón.

## Consecuencias

- Un dispositivo nuevo no conserva fixtures o datos locales antiguos ajenos al estado remoto.
- Ambos dispositivos deben iniciar sesión con la misma cuenta Supabase.
- La reconciliación normal continúa usando last-write-wins y tombstones.
