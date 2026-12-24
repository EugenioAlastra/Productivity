# ADR-051 — Fluidez medida con historial largo

## Contexto

Con un año de datos, cada toque recalculaba rachas e historial recorriendo todos
los registros por hábito y por día, bloqueando la pantalla.

## Decisión

- `habitLogIndex` ordena los registros por hábito y día una vez por lista. Las
  listas leídas de la base no se modifican, así que sirve de clave de caché.
- Rachas, historial, grilla y reportes se recalculan sólo si cambian sus datos;
  tildar un hábito redibuja sólo su fila de la grilla.
- Los formateadores `Intl` se reutilizan (`intlCache`).
- Lo que está debajo de la primera pantalla en Finanzas y Hábitos se dibuja
  después del primer cuadro (`AfterPaint`).
- Al cambiar de sección se mueve sólo la página: se quita la entrada escalonada
  de tarjetas, que duplicaba la animación. Los brillos animados no usan `filter`.

## Medición

14 hábitos con 400 días, 1200 movimientos y 20 objetivos; Chromium móvil con
procesador 4 veces más lento. Mediana hasta el primer cambio en pantalla:

| Acción | Antes | Después |
| --- | --- | --- |
| Abrir Hábitos | 439 ms | 70 ms |
| Tildar en Hábitos | 420 ms | 53 ms |
| Abrir Finanzas | 387 ms | 88 ms |
| Abrir Progreso | 220 ms | 82 ms |
| Abrir Hoy | 130 ms | 61 ms |
| Tildar en Hoy | 79 ms | 34 ms |
