# ADR-050 — Tareas de metas, foto de portada y constancia por hábito

## Contexto

El avance de un objetivo se cargaba a mano y no decía qué hacer hoy. La racha
general vuelve a cero por un solo hábito fallado y no muestra cuál se descuida.

## Decisión

- Las **tareas** vuelven como pasos de un objetivo (`goalTasks`): nombre y día,
  nunca posterior a la fecha límite. No hay tareas sueltas. Esto reemplaza
  parcialmente a ADR-007; la tabla histórica `tasks` no se reutiliza ni se borra.
- El avance no se edita a mano (`goalProgress`): con tareas es la proporción
  completada; sin tareas, 0% o 100%. El porcentaje manual anterior se conserva
  en `progressOverride` sin mostrarse.
- Terminar la última tarea propone completar el objetivo; no lo completa solo.
  Destildar un paso de un objetivo completo lo reabre, con deshacer.
- La rueda de la vida no cambia: depende de completar objetivos a tiempo.
- En Hoy las tareas aparecen dentro de «Lo próximo», para no quitar lugar a
  hábitos y finanzas. La pestaña Tareas muestra cuántas hay para hoy o atrasadas.
- La **foto** se reduce en el dispositivo (unos 250 KB) y es la portada de
  cada área (`areaImages`), separada de ella para no reenviarla en cada edición.
  La primera versión la ponía en los objetivos; `goalImages` se conserva sin uso. Sólo se muestran
  imágenes incrustadas, nunca direcciones remotas.
- La **racha por hábito** omite pausas y días no programados. Los hábitos de
  «N veces por semana» sin días fijos se miden en semanas. La grilla mensual es
  de lectura; tocar un día lo abre en la lista.
- Los **brillos** derivan del color de acento de cada persona. El movimiento
  usa `transform` y `opacity`, y respeta la opción de reducir animaciones.

## Sincronización

No requiere cambios en Supabase: `entity_type` es texto libre. Como una versión
anterior omite los tipos que no conoce y avanza su cursor, al cambiar la lista de
entidades se hace una lectura completa una vez. Las subidas se dividen también
por tamaño.

## Revisión (R-120): encuadre de la foto

La persona ubica y acerca la foto (`coverFrame`). Se guarda la posición como
porcentaje y el zoom, no un recorte: así se puede reajustar y sirve para las
distintas proporciones de cada pantalla. El zoom mínimo llena el espacio.
