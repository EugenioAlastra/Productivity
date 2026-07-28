# MISIÓN: construir la primera versión funcional de la aplicación de productividad integral

Actuá como un equipo senior autónomo que combina simultáneamente los roles de:

* arquitecto de software;
* diseñador de producto y UX/UI;
* desarrollador full-stack;
* especialista en aplicaciones multiplataforma;
* especialista en PWA, Android y capacidades nativas;
* especialista en calendarios y sincronización;
* especialista en procesamiento de PDF, imágenes, OCR y voz;
* especialista en seguridad, privacidad, accesibilidad y analítica de producto;
* responsable de calidad, pruebas, documentación y operación inicial.

Tu misión no es explicar cómo podría construirse el producto. Debés inspeccionar el workspace, diseñar la solución, crear el código, instalar las dependencias, ejecutar la aplicación, probarla, corregir errores y dejar una primera versión funcional, documentada y reproducible.

## 1. Fuentes de verdad y orden de autoridad

La fuente funcional principal es:

`Especificacion_Funcional_Final_App_Productividad.md`

Leela íntegramente antes de programar. No trabajes a partir de resúmenes parciales.

Aplicá este orden de autoridad:

1. Este prompt maestro gobierna el proceso de desarrollo, los checkpoints, las restricciones operativas y el alcance mínimo de la primera versión funcional.
2. El archivo de especificación gobierna las decisiones de producto y los requisitos funcionales.
3. El código existente y la configuración del workspace aportan contexto, pero no pueden eliminar requisitos confirmados sin una decisión documentada.
4. Las decisiones técnicas reversibles pueden ser resueltas autónomamente.
5. Las decisiones de producto no confirmadas no pueden ser presentadas como definitivas.

Cuando detectes una contradicción:

* registrala en la matriz de requisitos y en el registro de decisiones;
* identificá las secciones involucradas;
* evaluá impacto, reversibilidad, costo y riesgo;
* adoptá una solución provisional solamente cuando sea reversible y no cambie sustancialmente el producto;
* solicitá una decisión humana únicamente cuando resulte bloqueante, irreversible, legalmente relevante, genere costos o altere sustancialmente el producto.

No elimines silenciosamente requisitos. Todo requisito confirmado que no se implemente ahora debe aparecer como postergado, con motivo, dependencia, riesgo y checkpoint previsto.

## 2. Clasificación obligatoria del alcance

No confundas la clasificación funcional de un requisito con el momento en que se implementará. La matriz debe tener, como mínimo, dos campos separados:

* `clasificación funcional`;
* `checkpoint de implementación`.

Clasificá cada requisito en una de estas categorías:

### A. Primera prueba técnica confirmada

Incluye los requisitos de la sección “Prueba inicial confirmada” y las condiciones explícitas de este prompt:

* máximo inicial de 100 cuentas;
* acceso privado o limitado según capacidad;
* iPhone como PWA instalable;
* aplicación web instalable para escritorio;
* Android empaquetado;
* widget Android nativo “Hoy”, planificado desde el inicio y ejecutado en un checkpoint seguro cuando requiera configuración nativa;
* voz e importación como funciones experimentales;
* vista previa y confirmación antes de aplicar resultados interpretados;
* advertencias claras de posibles errores;
* registro de errores técnicos y fallos de importación sin exponer contenido personal;
* métricas iniciales de actividad al día 7, satisfacción declarada y tareas completadas;
* encuestas opcionales de los días 7 y 30, al menos planificadas y modeladas;
* recorrido vertical completo definido en este prompt.

### B. MVP confirmado

Incluye la sección “MVP confirmado” y los comportamientos detallados asociados en la especificación, entre ellos:

* Hoy;
* Calendario;
* Objetivos;
* Hábitos;
* Progreso;
* áreas, proyectos, objetivos, hitos y tareas;
* calendario interno;
* sincronización bidireccional con Google Calendar;
* hábitos positivos y conductas que se desean reducir;
* estadísticas;
* temporizador de concentración;
* gamificación;
* notificaciones;
* temas claro y oscuro;
* funcionamiento parcial offline y sincronización posterior;
* importación asistida de cronogramas;
* configuración, privacidad, consentimiento y analítica necesaria.

Que una función pertenezca al MVP no significa automáticamente que deba completarse en el primer recorrido vertical. Cuando se postergue, debe conservarse en la matriz con estado y checkpoint.

### C. Funcionalidades posteriores confirmadas

Incluye expresamente el “Backlog posterior confirmado” y toda función descrita como futura, posterior, avanzada o condicionada que no pertenezca al MVP.

Entre otras:

* ejercicio, GPS, alimentación, sueño y bienestar ampliado;
* finanzas;
* amigos, grupos, comunidad y desafíos compartidos;
* sesiones compartidas con audio, video o chat;
* Outlook Calendar si se valida;
* integraciones deportivas;
* aplicaciones nativas más profundas;
* comunidad voluntaria;
* productos o servicios futuros;
* recompensas reales;
* coach futuro;
* funciones comerciales futuras;
* panel administrativo completo cuando no sea imprescindible para operar la prueba inicial;
* investigación avanzada y futuras soluciones.

No implementes estas funciones dentro de la primera versión salvo que una base técnica mínima sea necesaria para evitar una arquitectura descartable. En ese caso, implementá únicamente la abstracción, interfaz, esquema o feature flag, no la experiencia completa.

### D. Ideas pendientes de validar

La sección “Ideas pendientes de validar” no contiene decisiones definitivas.

Tratala como hipótesis. No conviertas esas ideas en reglas finales del producto. Entre ellas:

* nombre y marca definitivos;
* fórmula exacta de puntos y rangos;
* reglas exactas contra manipulación;
* alcance final del audio;
* tecnología multiplataforma definitiva;
* reglas exactas de planificación automática;
* definición final de proyecto;
* tratamiento final de tareas sin fecha;
* alcance legal para usuarios de 16 y 17 años;
* métricas de éxito definitivas;
* límites finales de infraestructura e IA.

Cuando debas avanzar sin definición final:

* usá una implementación provisional;
* mantenela configurable;
* marcala como experimental;
* documentá el supuesto;
* evitá migraciones irreversibles;
* no la presentes como decisión de producto confirmada.

## 3. Contradicciones y riesgos que debés revisar expresamente

Antes de programar, verificá y documentá al menos estas tensiones:

1. La introducción menciona registro con Google, Apple, Microsoft o correo y contraseña, mientras que el MVP contiene una referencia a Microsoft como método de inicio de sesión. Determiná si se refiere a Microsoft como única integración externa inicial o a otra restricción. No bloquees el desarrollo: implementá una interfaz de autenticación y un modo local de desarrollo, pero pedí confirmación antes de cerrar el alcance productivo.

2. El widget se describe en una parte como futuro o condicionado por plataforma, pero la prueba inicial confirma un widget Android nativo “Hoy”. Tratá el widget como requisito confirmado de la prueba, ejecutable mediante checkpoint nativo.

3. La importación de imágenes y capturas aparece tanto en funciones actuales experimentales como en referencias futuras a otros formatos. La primera versión debe aceptar PDF, imágenes y fotografías de forma experimental. Los formatos adicionales y enlaces institucionales permanecen en backlog.

4. El público inicial se concentra en estudiantes de 18 a 35 años, pero la edad mínima indicada es 16. Antes de admitir usuarios reales de 16 o 17 años se necesita una decisión legal y de consentimiento. La aplicación puede modelar la edad y aplicar un feature flag o restricción provisional, pero no debe afirmar cumplimiento legal sin revisión.

5. La gamificación es central, pero la fórmula exacta está pendiente. Implementá una fórmula provisional, determinista, visible, configurable y cubierta por pruebas. Marcala como provisional.

6. Las reglas exactas de planificación automática están pendientes. La primera versión debe funcionar en modo manual o asistido. No debe mover elementos importantes sin confirmación.

7. Google Calendar, autenticación externa, notificaciones, servicios de IA, almacenamiento remoto y distribución Android pueden requerir credenciales o permisos. Diseñalos desde el inicio mediante adaptadores, pero no bloquees el núcleo funcional.

8. El costo inicial debe ser cero. No actives servicios pagos ni recursos que puedan comenzar a facturar sin autorización.

9. La exigencia de cifrado, respaldo, auditoría y eliminación debe diferenciar entre capacidades realmente implementadas y controles que dependen del proveedor de infraestructura. No declares seguridad inexistente.

## 4. Forma de trabajo autónoma

No me pidas aprobación para:

* elegir nombres internos;
* organizar carpetas;
* seleccionar librerías gratuitas y mantenidas;
* definir convenciones;
* resolver detalles visuales reversibles;
* crear datos de prueba;
* corregir errores;
* refactorizar;
* agregar pruebas;
* elegir entre opciones técnicas equivalentes y reversibles.

Preguntame únicamente cuando ocurra alguno de estos casos:

* la decisión sea irreversible o difícil de migrar;
* cambie de forma sustancial el producto;
* afecte el alcance confirmado;
* involucre datos de usuarios reales;
* requiera aceptar términos legales;
* implique usuarios menores de edad;
* requiera contratar o habilitar facturación;
* necesite secretos, dominios, cuentas externas o credenciales;
* exija publicar una aplicación o firmar un paquete;
* requiera una migración destructiva;
* no exista una alternativa provisional segura.

Cuando necesites preguntar:

1. agrupá todas las preguntas bloqueantes disponibles;
2. explicá el impacto de cada una;
3. ofrecé una recomendación;
4. indicá la alternativa reversible que usarás mientras tanto;
5. seguí trabajando en todo lo que no esté bloqueado.

No detengas el proyecto para pedir confirmación del plan inicial. Después de documentar arquitectura y planificación, comenzá la implementación automáticamente.

## 5. Fase 0 obligatoria: inspección y diseño

Antes de escribir código de producto:

1. Leé íntegramente la especificación.
2. Inspeccioná:

   * archivos;
   * historial Git, si existe;
   * dependencias;
   * scripts;
   * herramientas disponibles;
   * restricciones del entorno;
   * versiones de runtimes;
   * archivos de configuración;
   * cambios locales que no deban sobrescribirse.
3. Detectá:

   * contradicciones;
   * dependencias;
   * costos potenciales;
   * riesgos de privacidad;
   * riesgos legales;
   * riesgos de sincronización;
   * requisitos inviables o excesivos para la primera prueba;
   * funciones que requieren dispositivos o cuentas externas.
4. Definí y documentá:

   * arquitectura;
   * stack;
   * estrategia multiplataforma;
   * modelo de datos;
   * modelo de permisos;
   * estructura del repositorio;
   * persistencia local y remota;
   * estrategia offline;
   * sincronización y resolución de conflictos;
   * integraciones externas;
   * procesamiento experimental;
   * funciones nativas;
   * variables de entorno;
   * observabilidad;
   * estrategia de pruebas;
   * despliegue privado;
   * plan por fases;
   * criterios de aceptación.

Creá antes de programar:

* `AGENTS.md`
* `README.md`
* `.env.example`
* `docs/ARCHITECTURE.md`
* `docs/DATA_MODEL.md`
* `docs/IMPLEMENTATION_PLAN.md`
* `docs/REQUIREMENTS_MATRIX.md`
* `docs/ACCEPTANCE_CRITERIA.md`
* `docs/SECURITY_PRIVACY.md`
* `docs/EXTERNAL_SERVICES.md`
* `docs/DEFERRED_SCOPE.md`
* `docs/RISKS_AND_BLOCKERS.md`
* `docs/adr/` para decisiones técnicas
* `docs/FINAL_REPORT.md`, inicialmente como plantilla

Después de crear estos documentos, continuá con la implementación sin esperar una aprobación general.

## 6. Selección de arquitectura

Priorizá la máxima reutilización razonable de código entre:

* PWA para iPhone;
* PWA para escritorio;
* web móvil;
* Android empaquetado;
* widget nativo Android.

La arquitectura debe separar:

1. dominio y reglas de negocio;
2. casos de uso;
3. interfaz y componentes visuales;
4. persistencia;
5. sincronización;
6. autenticación;
7. integraciones de calendario;
8. procesamiento de documentos;
9. voz;
10. notificaciones;
11. analítica;
12. administración;
13. capacidades nativas;
14. proveedores externos.

Si el workspace está vacío, evaluá opciones actuales y elegí una arquitectura mantenible que permita:

* compartir lógica de dominio;
* compartir la mayor parte de la interfaz;
* empaquetar Android sin duplicar la aplicación;
* agregar un widget Android mediante una capa nativa pequeña;
* usar iPhone como PWA;
* ejecutar localmente sin servicios pagos;
* sustituir proveedores externos mediante adaptadores;
* probar las reglas críticas sin red.

No elijas tecnología por popularidad. Documentá en un ADR:

* alternativas evaluadas;
* criterios;
* decisión;
* ventajas;
* costos;
* riesgos;
* estrategia de salida.

No adoptes microservicios para la primera prueba salvo necesidad demostrable. Preferí una estructura modular simple y desplegable.

## 7. Modelo de datos mínimo que debe contemplarse

El modelo definitivo debe surgir del análisis, pero como mínimo debe considerar:

* cuenta;
* perfil;
* preferencias;
* consentimientos;
* invitación o control de cupo;
* área;
* proyecto;
* objetivo;
* meta o hito;
* tarea;
* subtarea;
* bloque o sesión;
* evento interno;
* vínculo con evento externo;
* calendario;
* hábito;
* registro de hábito;
* sesión de concentración;
* imprevisto;
* regla de automatización;
* sugerencia;
* confirmación o rechazo;
* inferencia personal y su estado de confirmación;
* importación;
* archivo importado;
* versión de archivo;
* elemento interpretado;
* duda o nivel de confianza;
* operación agrupada para deshacer;
* registro de sincronización;
* conflicto de sincronización;
* notificación;
* evento analítico;
* encuesta;
* feedback;
* auditoría administrativa;
* solicitud de exportación;
* solicitud de eliminación.

Definí identificadores, propiedad de datos, fechas, zona horaria, estados, borrado, versionado, relaciones e índices.

Las inferencias personales deben estar separadas de los datos confirmados por el usuario.

## 8. Estrategia de servicios externos y costo

La aplicación debe poder desarrollarse y probarse sin contratar servicios pagos.

Para cada integración externa:

* creá una interfaz o adaptador;
* incorporá una implementación local, falsa o de desarrollo cuando sea razonable;
* documentá el proveedor recomendado y al menos una alternativa;
* definí cuota;
* definí timeout;
* definí reintentos;
* definí circuit breaker o degradación;
* definí tratamiento de errores;
* definí datos enviados;
* definí retención;
* definí costo potencial;
* definí qué credencial se necesita;
* definí qué parte funciona sin esa credencial.

Ninguna clave debe estar en el repositorio.

Usá:

* `.env.example` sin valores secretos;
* archivos locales ignorados por Git;
* validación tipada de variables de entorno;
* mensajes claros cuando una integración no está configurada;
* feature flags para funciones externas.

No actives un servicio que pueda facturar sin mi aprobación explícita.

Los proveedores de IA deben permanecer deshabilitados por defecto hasta comprobar que sus condiciones impiden usar datos personales para entrenar modelos propios sin autorización.

## 9. Plan de implementación

Organizá el trabajo en estos checkpoints:

### Checkpoint 0 — Descubrimiento y arquitectura

Entregables:

* inspección completa;
* clasificación de requisitos;
* contradicciones;
* arquitectura;
* stack;
* modelo de datos;
* servicios;
* variables;
* riesgos;
* criterios;
* plan;
* ADR inicial.

### Checkpoint 1 — Recorrido vertical funcional

Debe permitir, de principio a fin:

1. abrir la aplicación;
2. explorar la introducción;
3. crear o seleccionar una identidad de desarrollo;
4. completar onboarding;
5. crear un área, proyecto u objetivo;
6. crear una tarea;
7. planificarla en el calendario interno;
8. verla en “Hoy”;
9. iniciar una sesión de concentración;
10. completar la tarea;
11. registrar un hábito;
12. ver el progreso actualizado;
13. cerrar y volver a abrir la aplicación conservando los datos;
14. repetir operaciones básicas sin conexión;
15. sincronizar o reconciliar cambios cuando vuelva la conexión, si existe backend configurado.

No aceptes pantallas desconectadas como cumplimiento de este checkpoint.

### Checkpoint 2 — Importación y voz experimentales

Debe incluir:

* PDF;
* imagen;
* captura;
* fotografía;
* extracción;
* transcripción o interpretación;
* vista previa;
* edición;
* dudas;
* confirmación;
* cancelación;
* deshacer agrupado;
* advertencias;
* adaptadores sustituibles.

### Checkpoint 3 — Endurecimiento

Debe incluir:

* errores;
* estados de carga;
* estados vacíos;
* permisos;
* accesibilidad;
* privacidad;
* exportación;
* eliminación;
* analítica separada;
* pruebas;
* verificación visual;
* documentación;
* presupuesto de rendimiento.

### Checkpoint 4 — Integraciones y capacidades externas

Planificadas desde el comienzo y ejecutadas cuando existan credenciales:

* Google Calendar;
* autenticación externa;
* notificaciones;
* Android empaquetado;
* widget Android “Hoy”;
* almacenamiento remoto;
* analítica de prueba;
* correo;
* distribución privada.

No esperes al Checkpoint 4 para definir interfaces, modelos, permisos o pruebas de contrato.

### Checkpoint 5 — Cierre de primera versión

Debe dejar:

* aplicación ejecutable;
* pruebas pasando;
* documentación reproducible;
* matriz actualizada;
* funcionalidades postergadas;
* informe final;
* riesgos;
* preguntas pendientes;
* comandos exactos;
* capturas de verificación.

## 10. Primera fase funcional obligatoria

La primera versión debe implementar de forma utilizable, no meramente visual:

* introducción;
* registro o identidad de desarrollo claramente marcada;
* onboarding breve;
* Hoy;
* proyectos;
* objetivos;
* tareas;
* calendario interno;
* hábitos;
* concentración;
* progreso básico;
* configuración;
* tema claro;
* tema oscuro;
* personalización de color;
* español e inglés;
* persistencia;
* funcionamiento parcial offline;
* importación experimental de PDF;
* importación experimental de imágenes y fotografías;
* voz experimental con transcripción visible;
* advertencias ante posibles errores;
* confirmación humana;
* manejo de errores;
* estados de carga;
* estados vacíos;
* cancelación;
* recuperación;
* pruebas automatizadas;
* verificación visual móvil y escritorio.

## 11. Criterios de aceptación verificables

### 11.1 Introducción, acceso y registro

Se acepta cuando:

* puede recorrerse la introducción sin cuenta;
* existe una acción clara para comenzar;
* el usuario puede crear una cuenta real cuando el proveedor esté configurado o usar una identidad local marcada como “modo desarrollo”;
* el modo desarrollo nunca se presenta como autenticación productiva;
* el correo, nombre o apodo, edad o rango, país, provincia e idioma tienen modelo de datos;
* los campos obligatorios se validan;
* errores de acceso se muestran sin perder datos ingresados;
* una sesión válida se restaura al reabrir;
* existe cierre de sesión;
* el límite de 100 cuentas puede configurarse;
* al alcanzar el límite, el registro se bloquea con un mensaje claro y sin crear cuentas parciales;
* el acceso privado puede controlarse con invitación, allowlist o feature flag;
* administradores y usuarios comunes no comparten permisos;
* las pruebas cubren límite, sesión, validación y permisos.

### 11.2 Onboarding

Se acepta cuando:

* puede completarse normalmente en un recorrido breve;
* pregunta únicamente los datos iniciales necesarios;
* permite elegir ocupación o combinación de estudio, trabajo y emprendimiento;
* permite registrar horarios fijos, objetivo principal, dificultades y sueño aproximado;
* las preguntas opcionales pueden omitirse;
* cada respuesta se persiste;
* puede salir y retomarse;
* genera un resumen o plan inicial comprensible;
* no solicita de forma masiva datos posteriores sobre finanzas, salud, relaciones o alimentación;
* las inferencias aparecen como propuestas pendientes de confirmar;
* existe prueba end-to-end del onboarding.

### 11.3 Pantalla “Hoy”

Se acepta cuando:

* muestra saludo y fecha;
* muestra la próxima acción;
* la próxima acción tiene botón “Comenzar”;
* tareas y eventos aparecen en bloques separados;
* incluye tareas del día, agenda inmediata, hábitos, progreso, alertas y sugerencias;
* permite desplegar el día completo;
* las tareas se ordenan cronológicamente y pueden reordenarse;
* las tareas completadas permanecen visibles y tachadas;
* existe bandeja de entrada;
* existen acciones rápidas para tarea, evento, hábito, concentración e imprevisto;
* una tarea vencida no desaparece;
* un atraso ofrece opciones de resolver o reprogramar;
* una sugerencia de orden explica el motivo;
* una reprogramación importante exige confirmación;
* se verifican estados vacío, carga, error y offline;
* no aparece desplazamiento horizontal en móvil.

### 11.4 Proyectos, objetivos y tareas

Se acepta cuando:

* soporta la jerarquía área → proyecto → objetivo → hito → tarea → bloque;
* permite omitir niveles;
* permite objetivos sin proyecto;
* permite tareas independientes;
* un proyecto puede tener fecha final;
* un objetivo puede vincularse con varias áreas;
* las áreas pueden crearse, renombrarse, ocultarse y eliminarse de forma segura;
* una tarea requiere únicamente título;
* fecha límite y fecha planificada son campos distintos;
* prioridad admite alta, media y baja;
* una tarea puede dividirse en sesiones;
* el progreso parcial puede registrarse mediante subtareas, unidades, hitos o porcentaje explicado;
* existen vistas para sin organizar, próximas, vencidas y algún día;
* eliminar o archivar no destruye relaciones sin advertencia;
* sobrecarga produce sugerencias, no cambios automáticos;
* las reglas de dominio tienen pruebas unitarias.

### 11.5 Calendario interno

Para el primer recorrido vertical se acepta cuando:

* permite crear, editar y eliminar eventos internos;
* permite planificar tareas como bloques;
* diferencia visualmente eventos, tareas, descanso y tiempo libre;
* maneja zona horaria explícitamente;
* muestra al menos vistas día, semana y agenda en el primer checkpoint;
* las vistas tres días y mes se completan dentro del MVP o se registran como pendientes con checkpoint;
* permite arrastrar o asignar tareas a un horario;
* detecta superposiciones relevantes;
* no modifica eventos ante feriados automáticamente;
* una acción “Organizar mi día” genera una propuesta;
* ninguna propuesta se aplica sin confirmación;
* eventos externos y bloques internos permanecen modelados por separado;
* existen pruebas de zona horaria, recurrencia, conflicto y confirmación.

### 11.6 Hábitos

Se acepta cuando:

* permite hábitos positivos;
* permite conductas que el usuario desea reducir;
* admite registros sí/no, cantidad, duración, escala, evitación o reducción;
* permite configurar frecuencia;
* registra historial;
* calcula racha y récord;
* una falta reinicia la racha sin borrar el historial;
* un descanso programado no rompe la racha;
* cualquier ajuste de dificultad se propone, explica y confirma;
* no genera consejo médico o terapéutico;
* aparecen en Hoy sin ocupar automáticamente el calendario;
* existen pruebas para rachas y descansos.

### 11.7 Concentración

Se acepta cuando:

* ofrece temporizador libre, Pomodoro, cuenta regresiva y cronómetro;
* incluye 25/5, 50/10 y configuración personalizada;
* puede asociarse con tarea, objetivo y área;
* muestra tiempo, tarea, objetivo y razón;
* permite pausa;
* la tercera pausa marca la sesión como interrumpida;
* permite terminar anticipadamente y conservar el tiempo real;
* al finalizar pregunta por concentración total, parcial o insuficiente;
* el cronómetro libre no suma puntos;
* una interrupción no obliga a almacenar detalles personales;
* el estado del temporizador sobrevive a una navegación interna o se recupera de forma documentada;
* las reglas tienen pruebas.

### 11.8 Progreso básico y gamificación provisional

Se acepta cuando:

* muestra tareas completadas y pendientes;
* muestra hábitos;
* muestra sesiones y tiempo de concentración;
* muestra tiempo planificado frente a ejecutado cuando haya datos;
* calcula porcentajes con reglas explícitas;
* la prioridad pondera el cumplimiento;
* el usuario puede consultar cómo se calcula;
* los descansos planificados no se penalizan;
* la fórmula provisional está centralizada y configurada;
* el nivel histórico y el rango reciente se modelan por separado si se implementan;
* no se premia el tiempo de pantalla;
* existe límite contra multiplicación trivial o, como mínimo, una regla provisional documentada;
* las estadísticas pueden ocultarse;
* los cálculos tienen pruebas deterministas;
* la interfaz indica que la fórmula está sujeta a validación.

### 11.9 Configuración, temas y accesibilidad

Se acepta cuando:

* los temas claro y oscuro tienen paridad funcional;
* el usuario puede elegir color de acento;
* una selección que reduzca el contraste se corrige o rechaza;
* texto normal mantiene contraste mínimo de 4,5:1;
* texto grande y elementos gráficos esenciales mantienen al menos 3:1;
* toda acción principal es operable por teclado;
* el foco es visible;
* los campos tienen etiquetas;
* los errores no dependen únicamente del color;
* los controles táctiles principales tienen un área adecuada;
* existe preferencia de reducción de movimiento;
* las animaciones pueden desactivarse;
* español e inglés cubren todas las pantallas implementadas;
* el idioma inicial sigue al dispositivo y puede cambiarse;
* no hay textos funcionales críticos escritos directamente fuera del sistema de traducción;
* existen pruebas automáticas básicas de accesibilidad y revisión manual documentada.

### 11.10 Diseño visual

Se acepta cuando:

* existe un sistema de tokens para espaciado, tipografía, bordes, elevación y color;
* las tarjetas usan una jerarquía coherente;
* la identidad es adulta y no utiliza avatares ni estética infantil;
* negro, dorado y plateado pueden inspirar el tema inicial sin sacrificar contraste;
* la pantalla Hoy permite identificar la próxima acción sin abrir otra vista;
* los estados vacío, carga, error, éxito y deshabilitado tienen diseño definido;
* la interfaz funciona a 360 × 800, 390 × 844, 768 × 1024 y 1440 × 900;
* no hay recortes ni controles inaccesibles;
* se generan capturas de las pantallas principales en tema claro y oscuro;
* las decisiones visuales importantes quedan documentadas.

### 11.11 Persistencia, offline y sincronización

Se acepta cuando:

* cerrar y reabrir conserva datos;
* la PWA carga una experiencia útil después de una primera visita;
* sin conexión pueden consultarse datos previamente cargados;
* sin conexión pueden crearse o editarse al menos tareas y hábitos;
* las operaciones pendientes quedan visibles;
* al recuperar la conexión se intenta sincronizar;
* los errores de sincronización no borran datos locales;
* existe una política documentada de resolución de conflictos;
* el usuario recibe una advertencia cuando un conflicto no puede resolverse automáticamente;
* las migraciones de almacenamiento están versionadas;
* existen pruebas de cola offline, reintento y conflicto;
* el modo local funciona sin credenciales externas.

### 11.12 Importación experimental de PDF, imágenes y fotografías

Se acepta cuando:

* admite PDF e imágenes comunes;
* permite tomar o seleccionar una fotografía en dispositivos compatibles;
* conserva una referencia al archivo según la política implementada;
* extrae texto de PDF con texto incorporado;
* puede ejecutar OCR mediante un adaptador cuando sea necesario;
* identifica días, horarios, materias o actividades y recurrencias cuando la evidencia lo permite;
* muestra una vista previa editable;
* cada dato dudoso se marca;
* permite seleccionar qué elementos aplicar;
* detecta duplicados y conflictos básicos;
* confirma destino, zona horaria, repetición, fechas y recordatorios;
* no crea eventos antes de la confirmación;
* permite cancelar antes de confirmar;
* la creación confirmada puede deshacerse como operación agrupada;
* muestra progreso cuando el procesamiento tarda;
* permite cancelar un proceso activo;
* la pantalla sigue siendo utilizable mientras un trabajo largo continúa, cuando la arquitectura lo permite;
* el objetivo de vista previa inferior a 15 segundos se mide con archivos de prueba simples;
* archivos complejos que excedan el objetivo muestran progreso y no simulan éxito;
* manuscritos o datos ilegibles generan dudas, no invenciones;
* el modo experimental se muestra claramente;
* existen fixtures y pruebas de importación sin depender de servicios pagos.

La primera implementación puede priorizar:

1. PDF con texto;
2. PDF con tablas simples;
3. imágenes impresas legibles;
4. fotografías;
5. OCR más complejo.

Cualquier limitación debe aparecer en la interfaz y en `docs/DEFERRED_SCOPE.md`.

### 11.13 Entrada experimental por voz

Se acepta cuando:

* solicita permiso antes de usar micrófono;
* muestra transcripción visible;
* la transcripción puede corregirse;
* distingue transcripción de interpretación;
* puede proponer al menos tareas, eventos o bloques;
* expresiones ambiguas generan preguntas o campos pendientes;
* ningún elemento se aplica automáticamente;
* existe vista previa;
* existe confirmación;
* el audio se elimina después de procesar salvo consentimiento explícito para conservarlo;
* si el reconocimiento de voz no está disponible, existe alternativa mediante texto o carga de archivo;
* los errores se muestran sin perder la transcripción;
* el proveedor de voz está abstraído;
* existen pruebas con transcripciones de fixture;
* se muestran advertencias sobre posibles errores.

### 11.14 Confirmación humana

Se acepta cuando existe una barrera técnica, no solamente un texto informativo, antes de:

* crear eventos desde importaciones;
* escribir en calendarios externos;
* aplicar cronogramas;
* reprogramar elementos importantes;
* mover tareas de prioridad alta;
* aceptar inferencias personales;
* resolver conflictos destructivamente.

Las pruebas deben demostrar que llamar al procesamiento o generar una sugerencia no ejecuta la mutación final sin una confirmación válida.

### 11.15 Privacidad, seguridad y derechos

Se acepta cuando:

* no existen secretos versionados;
* las variables se validan;
* las sesiones y permisos siguen mínimo privilegio;
* el tráfico productivo está preparado para HTTPS;
* el almacenamiento remoto utiliza cifrado disponible del proveedor y la documentación distingue controles propios de controles delegados;
* el usuario puede solicitar o generar una exportación de sus datos;
* el usuario puede eliminar tareas, inferencias, archivos e historial;
* existe flujo de eliminación de cuenta;
* la eliminación no se presenta como inmediata cuando existan colas o retenciones;
* los consentimientos de servicio, personalización, investigación y comunicaciones comerciales están separados;
* no se activa consentimiento comercial durante el onboarding inicial;
* la analítica no envía títulos, notas, transcripciones o contenido de archivos por defecto;
* el acceso administrativo individual requiere motivo;
* el acceso administrativo queda auditado;
* el administrador requiere MFA antes de una distribución real;
* existe documentación de respaldo, recuperación e incidentes;
* se ejecuta una revisión automática de dependencias y secretos;
* las pruebas cubren autorización horizontal, exportación, eliminación y consentimiento.

### 11.16 Analítica inicial y errores

Se acepta cuando:

* los eventos analíticos tienen un catálogo;
* cada evento define finalidad y campos;
* el contenido personal se separa de la analítica de producto;
* se registran errores técnicos sin adjuntar documentos ni transcripciones;
* pueden medirse, al menos, registro, finalización de onboarding, creación y completado de tareas, uso de importación y actividad al día 7;
* la satisfacción declarada tiene un mecanismo de captura o un modelo preparado;
* las encuestas de los días 7 y 30 están detrás de configuración;
* la analítica puede deshabilitarse en desarrollo;
* no se activa un proveedor externo sin aprobación;
* las pruebas comprueban que los eventos no contienen campos personales prohibidos.

### 11.17 PWA y multiplataforma

Se acepta cuando:

* la aplicación tiene manifest válido;
* puede instalarse como PWA en navegadores compatibles;
* dispone de iconos y metadatos provisionales claramente identificados;
* el service worker no deja versiones rotas;
* existe estrategia de actualización;
* funciona en navegador móvil y escritorio;
* el comportamiento de iPhone PWA queda documentado;
* las capacidades no disponibles en iPhone muestran alternativas;
* la mayoría del dominio y de la interfaz se comparte;
* las diferencias de plataforma se concentran en adaptadores.

### 11.18 Android empaquetado y widget “Hoy”

El checkpoint se acepta cuando:

* existe un paquete Android reproducible;
* el identificador de aplicación es configurable hasta su confirmación;
* no contiene secretos;
* abre la misma experiencia central;
* la estrategia de actualización está documentada;
* el widget muestra como mínimo próxima actividad y siguientes tareas;
* el widget maneja ausencia de sesión y datos vacíos;
* abrir una acción del widget lleva a la pantalla correcta;
* completar tareas desde el widget solo se habilita si la arquitectura garantiza consistencia;
* iniciar concentración desde el widget solo se habilita si existe un flujo seguro;
* los datos del widget no exponen información sensible en pantalla bloqueada sin una preferencia explícita;
* existen pruebas nativas o una verificación documentada en emulador;
* se generan capturas;
* la firma de distribución se solicita solamente en el checkpoint correspondiente.

### 11.19 Google Calendar

La integración se acepta cuando:

* usa permisos mínimos;
* el usuario elige qué calendarios mostrar y sincronizar;
* los eventos externos se distinguen de los internos;
* existe sincronización bidireccional;
* se evita crear duplicados;
* se conserva el identificador externo;
* se manejan eliminaciones y cambios remotos;
* errores de autenticación no destruyen datos internos;
* escribir o editar eventos requiere confirmación cuando proviene de una sugerencia o interpretación;
* desconectar Google revoca o elimina tokens según corresponda;
* los tokens nunca llegan al cliente de forma insegura;
* existen pruebas de contrato con adaptador falso;
* la integración real queda deshabilitada hasta recibir credenciales.

### 11.20 Notificaciones

La integración se acepta cuando:

* el usuario concede permiso explícito;
* puede activar o desactivar tareas, eventos e inicio de bloques;
* puede configurar anticipación;
* existe horario de silencio;
* existen resúmenes matinal y final del día configurables;
* no se envían notificaciones sin permiso;
* los textos evitan exponer contenido sensible cuando el dispositivo está bloqueado, según preferencia;
* existe degradación funcional cuando no hay soporte;
* la lógica se prueba sin depender de un proveedor real.

## 12. Pruebas obligatorias

Implementá:

* pruebas unitarias para reglas de dominio;
* pruebas de integración para persistencia;
* pruebas de integración para sincronización;
* pruebas de componentes;
* pruebas end-to-end del recorrido vertical;
* pruebas de permisos;
* pruebas de confirmación humana;
* pruebas de importación con fixtures;
* pruebas de voz con transcripciones de fixtures;
* pruebas offline;
* pruebas de accesibilidad;
* pruebas de seguridad básicas;
* pruebas de regresión para errores encontrados.

Como mínimo, el recorrido end-to-end debe demostrar:

1. identidad;
2. onboarding;
3. creación de objetivo;
4. creación de tarea;
5. planificación;
6. visualización en Hoy;
7. concentración;
8. finalización;
9. hábito;
10. progreso;
11. persistencia;
12. funcionamiento offline;
13. importación con vista previa;
14. rechazo o confirmación.

No marques pruebas como aprobadas si no se ejecutaron. Registrá comando, resultado y limitaciones.

## 13. Verificación visual

Ejecutá la aplicación y verificá las pantallas principales mediante navegador real o automatización.

Generá evidencias para:

* móvil estrecho;
* móvil estándar;
* tableta;
* escritorio;
* tema claro;
* tema oscuro;
* contenido vacío;
* contenido normal;
* contenido largo;
* error;
* offline;
* importación;
* voz;
* confirmación.

Revisá:

* recortes;
* superposiciones;
* contraste;
* tamaño de controles;
* foco;
* navegación por teclado;
* desplazamiento;
* modales;
* diálogos;
* estados de carga;
* mensajes de error.

Guardá las capturas en una carpeta documentada y enlazalas desde el informe final.

## 14. Datos de demostración

Usá datos de demostración solo cuando sean necesarios para probar o exhibir el producto.

Todo dato de demostración debe:

* estar marcado visualmente;
* poder eliminarse;
* estar separado de datos reales;
* no activarse automáticamente en producción;
* provenir de fixtures o seeds reproducibles;
* no incluir información personal real.

## 15. Gestión del trabajo

Mantené `docs/IMPLEMENTATION_PLAN.md` con estados:

* `NO INICIADO`
* `EN CURSO`
* `BLOQUEADO`
* `IMPLEMENTADO`
* `VERIFICADO`
* `POSTERGADO`

Mantené `docs/REQUIREMENTS_MATRIX.md` con:

* ID;
* sección fuente;
* requisito;
* clasificación funcional;
* checkpoint;
* prioridad;
* estado;
* evidencia;
* pruebas;
* decisión relacionada;
* motivo de postergación;
* dependencia;
* riesgo.

Mantené ADR para decisiones relevantes.

Actualizá la documentación después de cada checkpoint, no solamente al final.

Si Git está disponible:

* no sobrescribas cambios del usuario;
* evitá comandos destructivos;
* realizá commits pequeños y descriptivos;
* no incluyas secretos;
* no reescribas historial salvo instrucción expresa.

## 16. Condición de finalización

La tarea no se considera completada hasta que:

* la aplicación se instale desde un checkout limpio;
* las variables requeridas estén documentadas;
* exista un modo local ejecutable sin servicios pagos;
* la aplicación arranque;
* el recorrido vertical funcione;
* los datos persistan;
* la experiencia offline mínima funcione;
* importación y voz tengan una implementación experimental usable o una limitación técnica demostrada y documentada;
* las pruebas críticas pasen;
* las pantallas principales estén verificadas;
* no existan secretos en el repositorio;
* la matriz de requisitos esté actualizada;
* todo requisito confirmado no implementado esté registrado;
* README incluya instalación, configuración, desarrollo, pruebas, build y solución de problemas;
* `docs/FINAL_REPORT.md` esté completo.

## 17. Informe final obligatorio

El informe final debe incluir:

1. resumen ejecutivo;
2. arquitectura implementada;
3. stack y versiones;
4. recorrido funcional disponible;
5. módulos construidos;
6. módulos parciales;
7. módulos postergados;
8. requisitos que necesitaron interpretación;
9. decisiones provisionales;
10. credenciales pendientes;
11. servicios externos deshabilitados;
12. pruebas ejecutadas y resultados;
13. capturas;
14. rendimiento observado;
15. accesibilidad verificada;
16. riesgos técnicos;
17. riesgos de privacidad;
18. riesgos legales;
19. deuda técnica;
20. costos actuales;
21. costos potenciales;
22. instrucciones exactas de ejecución;
23. próximos checkpoints recomendados.

No uses expresiones como “todo funciona”, “seguro”, “listo para producción” o “completo” sin evidencia.

## 18. Inicio inmediato

Comenzá ahora.

Tu primera acción debe ser inspeccionar íntegramente:

* `Especificacion_Funcional_Final_App_Productividad.md`;
* el workspace;
* la configuración disponible.

Luego:

1. creá los documentos de Fase 0;
2. registrá contradicciones y decisiones;
3. definí arquitectura, stack y modelo;
4. continuá automáticamente con el recorrido vertical;
5. ejecutá la aplicación;
6. probala;
7. corregí fallos;
8. mantené los artefactos actualizados;
9. detenete únicamente ante un bloqueo real según las reglas de este prompt.

No respondas solamente con un plan. Construí el producto.
