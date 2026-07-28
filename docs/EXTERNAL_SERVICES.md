# Servicios externos

| Capacidad | Modo local | Integración futura | Estado inicial |
|---|---|---|---|
| Autenticación | Identidad de desarrollo | Google, Apple, Microsoft, correo | Deshabilitada |
| Calendario | Calendario interno | Google Calendar OAuth | Deshabilitada |
| Documentos | Parser local y fixtures | OCR/IA con adaptador | Experimental |
| Voz | Web Speech o texto/fixture | Proveedor sustituible | Experimental |
| Persistencia | IndexedDB | Backend por definir | Local |
| Analítica | Registro local depurado | Proveedor por aprobar | Deshabilitada |
| Notificaciones | API local compatible | Push remoto | Parcial |

Toda integración tendrá timeout, cancelación, errores explícitos, cuota configurable y feature flag. Ninguna puede facturar sin autorización.

