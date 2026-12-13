# ADR-034: saldos financieros en cero para nuevos usuarios

## Estado

Aceptada, verificada y desplegada — 25/08/2026.

## Contexto

Los saldos iniciales de Cash y Digital money se habían incorporado para que el
primer usuario comenzara con sus tenencias reales. Esos valores se guardaron en
el perfil y se sincronizaron. Al ampliar el uso a otras personas, reutilizar ese
valor como predeterminado haría que una cuenta nueva heredara dinero ajeno.

La corrección no puede recalcular, migrar ni reemplazar los saldos de las tres
cuentas que ya usan la aplicación.

## Decisión

- Todo perfil creado después de esta corrección guarda explícitamente Cash = 0
  y Digital money = 0, junto con la fecha de corte y la revisión financiera
  vigente.
- No se ejecuta una migración sobre perfiles existentes ni se escriben filas
  remotas durante el despliegue.
- La compatibilidad histórica de ADR-019 permanece intacta. Un perfil existente
  conserva los importes ya persistidos, incluidos valores personalizados y la
  revisión anterior del saldo digital.
- Los movimientos posteriores siguen afectando únicamente la cuenta elegida.

## Consecuencias

- Una cuenta sin perfil remoto recibe los dos saldos en cero al completar su
  primera hidratación y crear el perfil local sincronizable.
- Actualizar, recargar o sincronizar una cuenta existente no sustituye sus
  importes.
- El cambio es reversible y no requiere modificar tablas, RLS ni datos de
  usuarios reales.
- Pruebas unitarias y E2E cubren el alta en cero y la conservación de saldos ya
  persistidos.

## Verificación

- `lint`, `typecheck`, 68 pruebas unitarias y `build` aprobados.
- Las regresiones financieras de alta en cero, conservación de saldos, Today y
  Finance aprobaron en móvil y escritorio.
- La suite E2E completa fue ejecutada: 37 casos aprobados, 4 omitidos y 3 fallos
  preexistentes ajenos a esta corrección (historial retrospectivo de hábitos en
  ambos viewports y fixture de migración local anterior en escritorio).
- Vercel publicó `dpl_EJPzVbHdGos1bzaqVcX92eWncNve` con estado `READY` y alias
  `https://productivity-rust.vercel.app`. La URL respondió HTTP 200 y su bundle
  productivo contiene la inicialización explícita de ambos saldos en cero.
