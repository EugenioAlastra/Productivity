# Seguridad y privacidad

- Modo local con identidad de desarrollo claramente marcada.
- Sin secretos en cliente o Git.
- Analítica externa desactivada por defecto.
- Eventos técnicos no incluyen títulos, notas, transcripciones ni archivos.
- Repositorios filtran por propietario; se probará autorización horizontal antes de backend real.
- Consentimientos de servicio, personalización, investigación y comercial se modelan por separado.
- Exportación y eliminación forman parte del modelo desde el inicio.
- El dictado financiero usa el teclado/sistema operativo; Productivity no solicita permiso de micrófono, no graba audio y sólo interpreta el texto después de una acción explícita.
- Un proveedor remoto de IA no se habilita sin revisión contractual, privacidad y costo.
- HTTPS, cifrado remoto, MFA administrativo, backups y auditoría completa son gates previos a usuarios reales, no capacidades que se declaren anticipadamente.

## Acceso privado y sincronización

- La arquitectura seleccionada usa Supabase Auth y políticas RLS `auth.uid() = owner_id`; no habrá registro público.
- Sólo se usarán URL y clave pública/anon en el frontend. La clave `service_role`, contraseñas y secretos administrativos nunca se incorporan al cliente.
- IndexedDB sigue siendo la copia local para carga rápida y acciones sin conexión; no se elimina después de migrar.
- Las tablas remotas y RLS respondieron correctamente a una consulta anónima sin exponer filas. El 29/07/2026 la API pública de Auth informó `disable_signup: false`; debe cambiarse a `true` antes del uso privado.
- El sistema operativo o teclado puede procesar el dictado según su propia política. Productivity recibe únicamente el texto insertado en el campo.

## Datos históricos de Salud y Finanzas

- Los registros se guardan exclusivamente en IndexedDB local y se incluyen en la exportación iniciada por el usuario.
- No se envían notas, importes, recorridos, fotografías ni adjuntos a Google Calendar, OCR remoto, analítica o voz.
- La interfaz Salud fue retirada, pero sus registros históricos no se borran silenciosamente y siguen disponibles en la exportación iniciada por el usuario.
- Finanzas no ofrece inversiones ni asesoramiento profesional.
- No existe conexión bancaria.
- La ubicación solo puede solicitarse al iniciar explícitamente una sesión compatible; el registro manual funciona sin permiso.
- Los registros pueden eliminarse individualmente y las entidades archivadas conservan su historial.
- Ningún dato sensible se usa para ofertas comerciales sin un consentimiento separado futuro.
- El dictado financiero no usa Web Speech ni conserva audio; el texto permanece editable y no se envía a logs técnicos.
- Interpretar voz sólo genera una propuesta editable; la escritura ocurre después de confirmación explícita.

## Datos históricos retirados

- Productivity ya no solicita permisos OAuth.
- Tareas y eventos preexistentes permanecen en IndexedDB para evitar borrado irreversible.
- Esas tablas no se muestran ni forman parte de la exportación funcional actual.
- Los adaptadores Google, OCR y cronogramas fueron eliminados del bundle.
