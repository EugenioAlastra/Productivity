# Seguridad y privacidad

- Modo local con identidad de desarrollo claramente marcada.
- Sin secretos en cliente o Git.
- Analítica externa desactivada por defecto.
- Eventos técnicos no incluyen títulos, notas, transcripciones ni archivos.
- Repositorios filtran por propietario; se probará autorización horizontal antes de backend real.
- Consentimientos de servicio, personalización, investigación y comercial se modelan por separado.
- Exportación y eliminación forman parte del modelo desde el inicio.
- Importaciones y voz requieren permiso, vista previa y confirmación.
- Un proveedor remoto de IA no se habilita sin revisión contractual, privacidad y costo.
- HTTPS, cifrado remoto, MFA administrativo, backups y auditoría completa son gates previos a usuarios reales, no capacidades que se declaren anticipadamente.

## Datos históricos de Salud y Finanzas

- Los registros se guardan exclusivamente en IndexedDB local y se incluyen en la exportación iniciada por el usuario.
- No se envían notas, importes, recorridos, fotografías ni adjuntos a Google Calendar, OCR remoto, analítica o voz.
- La interfaz Salud fue retirada, pero sus registros históricos no se borran silenciosamente y siguen disponibles en la exportación iniciada por el usuario.
- Finanzas no ofrece inversiones ni asesoramiento profesional.
- No existe conexión bancaria.
- La ubicación solo puede solicitarse al iniciar explícitamente una sesión compatible; el registro manual funciona sin permiso.
- Los registros pueden eliminarse individualmente y las entidades archivadas conservan su historial.
- Ningún dato sensible se usa para ofertas comerciales sin un consentimiento separado futuro.
- La voz financiera usa Web Speech del navegador, no conserva audio y no envía transcripciones ni importes a logs técnicos.
- Interpretar voz sólo genera una propuesta editable; la escritura ocurre después de confirmación explícita.

## Google de solo lectura

- OAuth solicita `calendar.readonly` y `tasks.readonly`, además de identidad básica.
- Productivity no ejecuta `POST`, `PATCH`, `PUT` ni `DELETE` contra Calendar o Tasks.
- La cuenta y el ID remoto forman la identidad local; el título y la fecha nunca son la clave primaria de reconciliación.
- Los elementos remotos se modifican desde Google y se reflejan en la siguiente importación.
- El token permanece en memoria en el adaptador actual. Al cerrar la PWA no se promete sincronización permanente en segundo plano.
