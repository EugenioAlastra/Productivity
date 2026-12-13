# ADR-024 — Racha global de hábitos

## Contexto

Habits y Today deben mostrar el mismo contador de días consecutivos en los que se completó el 100% de los hábitos programados. Los registros diarios existentes permiten corregir fechas pasadas.

Además de la racha vigente, ambas vistas deben informar el récord histórico alcanzado por el usuario.

## Decisión

La racha se calcula en el dominio de analítica, hacia atrás desde la fecha local actual. Un día cuenta sólo cuando tiene al menos un hábito programado y todos sus hábitos cuentan con un registro completado. El primer día anterior incompleto o sin hábitos programados corta el conteo.

El día local actual permanece abierto hasta las 23:59: si todavía está incompleto, no suma pero tampoco corta la racha consolidada hasta ayer. Si se completa, suma inmediatamente. Desde las 00:00 pasa a ser un día anterior y, si quedó incompleto, reinicia entonces la cuenta.

La racha actual no se persiste: se deriva de hábitos y registros en cada cambio. Por eso completar retroactivamente el día que cortaba la secuencia recupera de inmediato la continuidad completa, siempre que todos los días posteriores estén al 100%.

El récord histórico aplica la misma definición diaria y recorre desde la creación del primer hábito visible hasta la fecha local actual. El máximo se conserva de manera monotónica en el perfil: puede aumentar, pero no disminuir aunque después exista una falta o el usuario elimine un hábito y sus registros. Los perfiles existentes inicializan ese máximo desde toda la historia todavía disponible; completar registros retroactivos también puede aumentarlo. En la interfaz, la racha actual aparece primero a la izquierda y el récord histórico a su derecha tanto en Today como en Habits.

## Consecuencias

- Habits y Today no pueden divergir porque comparten la misma función.
- El día actual incompleto conserva la racha obtenida hasta el cierre de ayer.
- El cambio de fecha local aplica el reinicio si el día que acaba de terminar quedó incompleto.
- No se requiere una migración de esquema: el campo opcional del perfil se completa al detectar un récord mayor.
- La racha actual y la mejor racha siempre se comparan con la misma regla de cumplimiento.
- El récord se recalcula de forma reactiva y sólo persiste máximos nuevos para conservar la historia ante eliminaciones posteriores.
