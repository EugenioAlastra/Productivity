# Especificación funcional final — App de productividad integral

Estado: versión 1.0 lista para convertir en especificación técnica y prompt de desarrollo  
Mercado inicial: Argentina  
Público inicial: estudiantes universitarios de 18 a 35 años  
Edad mínima inicial: 16 años

## 1. Visión

Construir una empresa tecnológica escalable con millones de usuarios gratuitos. En una segunda etapa se desarrollará una comunidad voluntaria y, posteriormente, se podrán ofrecer productos o servicios propios o de terceros basados en necesidades reales detectadas. La marca será independiente del fundador, aunque este pueda ser su cara pública.

La aplicación funcionará inicialmente en español e inglés, utilizando por defecto el idioma del dispositivo y permitiendo cambiarlo manualmente. La visión es multiplataforma: móvil, escritorio y web, con datos sincronizados.

## 2. Propuesta de valor

Plataforma integral de productividad y bienestar que transforma objetivos en una planificación diaria adaptable, ayuda a concentrarse, construir disciplina y equilibrar estudio, trabajo, salud, relaciones, descanso y tiempo libre.

Promesa orientativa de 30 días: el usuario tendrá un cronograma personal realista, habrá progresado en hábitos alineados con sus objetivos, reducido conductas perjudiciales y desarrollado un sistema para estudiar, descansar y aprovechar mejor su tiempo.

Diferenciales:

- integrar la vida en una sola plataforma;
- hacer atractiva la productividad;
- aprender del cumplimiento real y adaptar progresivamente planificación, dificultad y desafíos;
- aumentar el rendimiento sin sacrificar descanso, salud, relaciones ni tiempo libre.

## 3. Principios de experiencia

- La app debe ser una solución, no otra tarea.
- El usuario debe saber en segundos qué hacer a continuación.
- Estética calmada, exigente, divertida, elegante y adulta.
- La automatización cambia según el nivel y las preferencias del usuario.
- La app propone y explica; los cambios importantes requieren autorización.
- Ante un incumplimiento, busca la causa y ofrece alternativas, sin enfoque terapéutico.
- Gamificación central, sin estética infantil ni recompensas reales en esta etapa.
- La app recompensa conducta útil, no tiempo de pantalla.
- Personalización progresiva: pocas preguntas iniciales y aprendizaje contextual.

## 4. Onboarding y perfil progresivo

### Introducción sin cuenta

El usuario puede explorar pantallas introductorias y de enganche. Luego debe registrarse mediante Google, Apple, Microsoft o correo y contraseña.

### Configuración inicial (3–5 minutos)

Experiencia interactiva para conocer ocupación, carrera o estudio, horarios fijos, objetivo principal, dificultades, organización percibida, sueño aproximado y calendario. El diagnóstico combina puntuaciones, niveles, fortalezas, debilidades, perfil descriptivo y plan inicial.

### Aprendizaje durante la primera semana

La app aprende cumplimiento, postergaciones, horarios efectivos, errores de estimación, carga tolerable, hábitos y necesidad de descansos. Realiza preguntas breves solo cuando necesita comprender una situación.

### Personalización voluntaria posterior

La información sobre ejercicio, alimentación, descanso, economía, relaciones, intereses, frustraciones y bienestar se solicita bastante después, al activar funciones relacionadas; nunca como un cuestionario masivo inicial.

## 5. MVP confirmado

Navegación principal:

1. Hoy.
2. Calendario.
3. Objetivos.
4. Hábitos.
5. Progreso.

Incluye:

- objetivos y áreas;
- calendario interno y sincronización bidireccional de eventos con Google Calendar;
- tareas;
- hábitos positivos y perjudiciales;
- estadísticas;
- temporizador de concentración básico;
- gamificación transversal;
- notificaciones configurables;
- modo oscuro;
- funcionamiento parcial sin conexión y sincronización posterior;
- Microsoft solamente como método de inicio de sesión.
- importación asistida de cronogramas desde PDF.

No incluye gastos ni ejercicio. Tampoco incluye registros mínimos de esas áreas porque no aportarían valor sin presupuestos, rutinas, GPS o análisis.

## 6. Pantalla Hoy y widget

Al abrir, muestra en este orden: saludo breve y fecha; próxima acción; tareas del día; agenda inmediata; hábitos; progreso; alertas y sugerencias. Evita frases motivacionales repetitivas. La próxima acción tiene un botón principal “Comenzar”. El usuario puede desplegar el día completo.

Las tareas se ordenan cronológicamente, pero el usuario puede reordenarlas. Los cambios de orden sugeridos por la app incluyen explicación. Las tareas completadas permanecen tachadas. Existe una bandeja de entrada para capturar tareas aún sin organizar. Eventos y tareas aparecen en bloques separados. Si el usuario está atrasado, se muestra la actividad pendiente, se consulta lo necesario y se ofrecen alternativas para resolver o reprogramar.

Acciones rápidas del MVP:

- crear tarea;
- crear evento;
- registrar hábito;
- iniciar concentración;
- registrar imprevisto.

Widget móvil futuro o condicionado por plataforma:

- próxima actividad;
- siguientes tareas;
- progreso básico;
- completar tarea;
- iniciar concentración.

## 7. Proyectos y objetivos

Jerarquía principal: área → proyecto → objetivo → meta o hito → tarea → bloque o sesión. Algunos niveles pueden omitirse: se permiten objetivos sin proyecto y tareas independientes.

Un proyecto es un resultado amplio y temporal compuesto por objetivos. Ejemplos: aprobar una materia o alcanzar un cambio físico en tres meses. Sus objetivos son resultados parciales medibles, como aprobar cada examen o reducir cinco kilos durante un período. Las metas, hitos y tareas convierten esos objetivos en ejecución concreta.

Todo proyecto tiene fecha final y puede abarcar objetivos de distintas áreas. Se incluye una plantilla universitaria con parciales, final, trabajos prácticos, unidades, clases, fechas importantes y promedio objetivo. Un cronograma o programa académico importado puede crear el proyecto y sus componentes con confirmación.

El progreso muestra indicadores concretos —por ejemplo, unidades completadas y días restantes— y ayuda a definir mediciones cuando un objetivo no es objetivamente verificable. El usuario puede declarar que un objetivo cambió sin tratarlo como abandono. Se planifican plantillas futuras para cambio físico, finanzas, emprendimientos e idiomas.

- Áreas predeterminadas: estudios, trabajo, salud, ejercicio, relaciones, descanso, finanzas, desarrollo personal, ocio y proyectos.
- El usuario puede crear, ocultar, eliminar y renombrar áreas.
- Puede haber objetivos sin fecha y objetivos vinculados a varias áreas.
- Puede haber tareas independientes.
- Creación mediante preguntas guiadas, plantillas, IA o modalidad manual.
- Datos del objetivo: nombre, áreas, resultado esperado, fecha opcional, importancia, razón personal obligatoria y tiempo semanal disponible.
- La app ayuda a convertir metas ambiguas en resultados medibles y puede cuestionar objetivos poco claros o inviables.
- Progreso combinado mediante tareas, hitos, horas, hábitos y porcentaje manual.
- Ante abandono, analiza la causa y el usuario decide si archivar, reformular o mantener.
- La capacidad simultánea se personaliza; la app advierte sobre exceso según el perfil.

## 8. Tareas

Creación rápida con:

- título obligatorio;
- fecha límite opcional;
- área;
- objetivo relacionado;
- prioridad alta, media o baja;
- recordatorio.

Admite lenguaje natural y extracción automática de fecha, duración, materia o categoría. La prioridad se sugiere y el usuario confirma o modifica.

El único campo obligatorio es el título. La fecha límite y la fecha planificada son distintas y opcionales. La duración no se exige al capturar; se solicita o infiere al programar. Las tareas pueden dividirse en varias sesiones. Ante sobrecarga, la app propone mover tareas, cambiar prioridades o eliminar las poco importantes, siempre con decisión del usuario.

La bandeja general contiene sin organizar, próximas, vencidas y algún día. Las completadas permanecen consultables en una vista oculta por defecto. Una tarea vencida continúa visible hasta completarse, reprogramarse o eliminarse. El avance parcial se registra mediante subtareas, unidades, hitos o porcentaje acompañado de descripción; pueden combinarse.

## 9. Calendario

- Eventos de Google Calendar: sincronización bidireccional.
- Tareas y bloques flexibles: visibles solo dentro de la app.
- Vistas día, tres días, semana, mes y agenda, en móvil y escritorio.
- Arrastrar tareas al calendario.
- Sugerencia de horario basada en disponibilidad, fecha límite, prioridad, historial, hábitos, descansos, traslados y preferencias.
- El usuario confirma las sugerencias.
- Eventos fijos, tareas flexibles, descansos, tiempo libre y sueño se distinguen visualmente mediante color e iconografía.
- Márgenes automáticos para traslados.
- Sueño bloqueado con excepciones confirmadas.
- Descansos definidos por el usuario.
- Los eventos de Google se pueden editar desde la app y el usuario elige qué calendarios mostrar y sincronizar.
- Los bloques internos pueden superponerse, con advertencia cuando sea relevante.
- Acción “Organizar mi día” para proponer tareas en espacios libres.
- Bloques de no disponible, descanso, tiempo familiar, traslado y tiempo flexible.
- Representación visual del tiempo libre.
- Duplicación de días o semanas y plantillas como cursado, exámenes o vacaciones.

## 10. Hábitos

- Hábitos positivos y conductas que se quieren reducir o eliminar.
- Registro sí/no, cantidad, duración, escala, evitación o reducción.
- Hábitos mínimos progresivos opcionales.
- La app puede sugerir sustituciones generales sin dar consejo médico.
- No registra desencadenantes psicológicos por considerarse demasiado terapéutico.
- Principiantes: recomendación de 2 o 3 hábitos simultáneos.
- Ajuste de dificultad propuesto, explicado y confirmado por el usuario.
- Descansos programados por el usuario no rompen la racha.
- Una falta reinicia la racha, pero conserva récord, histograma e historial completo.
- Los hábitos aparecen principalmente como casillas; no ocupan calendario por sí mismos.

## 11. Concentración

- Temporizador libre, Pomodoro, cuenta regresiva y cronómetro.
- Pomodoro 25/5, 50/10 y personalizado.
- Asociación con tarea, objetivo y área.
- Pantalla con tiempo, tarea, objetivo y razón personal.
- Pausas permitidas; a la tercera pausa se considera interrumpida.
- Las interrupciones se comunican, sin necesidad de almacenarlas individualmente.
- Puede finalizarse anticipadamente y registrar tiempo real.
- Sonidos ambientales y música opcionales.
- Activación del modo de concentración del dispositivo cuando sea técnicamente posible.
- El cronómetro libre no otorga puntos.
- Tras una sesión temporizada, el usuario declara concentración total, parcial o insuficiente.

## 12. Automatización

El usuario puede armar el cronograma manualmente o pedir que la app lo genere mediante preguntas. Se contempla entrada oral: el usuario envía audio, la app interpreta compromisos y tareas y los plasma en un cronograma para confirmar.

- Puede programar tareas con o sin fecha.
- Solo mueve elementos automáticamente si el usuario habilitó ese comportamiento; en caso contrario solicita autorización.
- Las tareas de baja prioridad pueden pasar al día siguiente con autorización.
- Aprende duraciones reales y advierte cuando una estimación habitual es insuficiente.
- La energía requerida queda por ahora a criterio del usuario y no forma parte del algoritmo.
- No decide que una tarea u objetivo carece de valor.

### Asistente funcional

Existe un asistente de organización sin personalidad de coach. Se comunica principalmente mediante tarjetas y botones; utiliza texto o voz libre cuando aporta valor. Entiende instrucciones como “organizame mañana sin mover el gimnasio ni el cursado”.

Las decisiones cuentan con una explicación ampliable: el usuario puede verla si tiene interés, pero nunca está obligado a leerla para continuar. Se pueden guardar reglas permanentes y excepciones temporales. Si dos reglas se contradicen, la app pregunta cómo resolverlo.

### Entrada multimodal

La creación asistida admite texto, voz y archivos PDF. La voz puede utilizarse para crear cronogramas, tareas, objetivos, hábitos e imprevistos. La transcripción se muestra en paralelo mientras la app interpreta el contenido, sin obligar al usuario a esperar un paso separado. Debe comprender expresiones coloquiales y regionales como “a la tarde”, “tipo cinco”, “después de cursar” o “en un rato”. Si existe ambigüedad, pregunta por texto. El usuario puede corregir editando, arrastrando elementos o hablando nuevamente. El audio se elimina después del procesamiento salvo elección expresa de conservarlo.

### Importación de cronogramas desde PDF

El usuario puede subir uno o varios PDF, imágenes, capturas de pantalla o fotografías tomadas con la cámara —por ejemplo, horarios universitarios, deportes y otras actividades— para que la app extraiga materias o actividades, días, horas, fechas, comisiones, aulas y recurrencias y proponga incorporarlas al calendario. Debe combinar información de varios archivos e identificar todos los horarios relevantes.

Flujo obligatorio:

1. subir o compartir el PDF;
2. guardar una referencia al archivo original y extraer e interpretar texto, imágenes y tablas, incluyendo OCR cuando sea necesario;
3. identificar alternativas o comisiones y pedir al usuario que elija cuando corresponda;
4. mostrar una vista previa editable del cronograma detectado;
5. marcar datos dudosos o incompletos y solicitar aclaraciones;
6. detectar posibles duplicados o conflictos;
7. permitir seleccionar qué eventos importar;
8. confirmar calendario de destino, repetición, fechas de inicio y fin, zona horaria y recordatorios; si faltan datos, preguntarlos al usuario;
9. crear los eventos solo después de la confirmación del usuario.

El archivo conserva una referencia consultable según la decisión actual. La importación debe poder cancelarse antes de confirmar y deshacerse como una operación agrupada. Reconoce recurrencias complejas como quincenal, semanas pares, primer día específico del mes o intervalos con fechas limitadas. Permite filtrar archivos grandes por carrera, año, comisión, materia o actividad. Ante superposiciones, advierte y consulta cómo resolver.

Los feriados no eliminan ni modifican automáticamente eventos. Si un feriado ya aparece en el calendario conectado, cuando se aproxima la app consulta si el usuario desea mantener, eliminar o reestructurar la organización de ese día.

Cada importación mantiene vínculo con sus eventos para comparar un archivo actualizado, mostrar cambios y actualizar en bloque. El cronograma puede compartirse. Según el contenido, la app pregunta si se desean crear solo eventos o también proyectos, objetivos, áreas, recordatorios, tareas o exámenes.

Los archivos originales se almacenan hasta que el usuario los elimine y se administran desde “Archivos importados”. Cada importación puede nombrarse. Al subir una versión nueva, la app compara ambas, muestra diferencias y pregunta cómo proceder, conservando historial. Se admiten manuscritos suficientemente legibles. Interpreta todo lo posible y marca dudas.

Un cronograma procesado puede compartirse en formato estructurado con otros usuarios para que lo revisen e importen sin repetir el procesamiento. La vista previa tiene un objetivo inferior a 15 segundos cuando la complejidad lo permita. Si tarda más, muestra progreso, permite cancelar y deja utilizar otras secciones.

## 13. Imprevistos

Motivos rápidos:

- apareció una obligación;
- una actividad duró más;
- cambió un horario;
- cansancio;
- falta de concentración;
- decisión de cambiar el plan;
- otro.

La app guarda causas, detecta patrones, muestra advertencias internas y los incluye en el panel semanal. Puede proponer cambios en tareas, descansos, hábitos, ejercicio, tiempo libre y sueño, siempre con autorización. Los elementos inamovibles son configurados por el usuario.

Ante sobrecarga: advertencia breve, explicación ampliable y varias soluciones fáciles de comparar y seleccionar.

## 14. Gamificación

- Cinco rangos sobrios, serios y de inspiración estoica, con aproximadamente diez subniveles cada uno o la granularidad necesaria para percibir progreso frecuente.
- Puntos globales y por área.
- El nivel histórico no se pierde; el rango actual puede subir y bajar según los últimos siete días.
- Factores: tareas, hábitos y constancia.
- Desbloqueos gratuitos: personalización visual, estadísticas y nuevos desafíos.
- Insignias por constancia, concentración, objetivos, recuperación, equilibrio, hábitos y desafíos.
- Insignias visibles para amigos cuando corresponda.
- Puntos definidos antes de ejecutar para evitar multiplicación artificial mediante subtareas.
- El tiempo se registra como estadística; completar tareas y hábitos genera progreso.
- Los descansos planificados aportan positivamente al rango porque forman parte de una productividad sostenible.
- Enfermedad, viaje, exámenes u otras situaciones pueden gestionarse mediante un modo especial para evitar penalizaciones injustas.
- El cálculo de puntos es accesible para quien quiera consultarlo.
- Las tareas de prioridad alta pesan más y existen límites diarios contra la multiplicación de tareas triviales.
- El descanso planificado se considera cumplido sin confirmación manual.
- El descanso improvisado no da puntos automáticamente ni penaliza cuando fue necesario y el plan se reorganizó.
- Existe un modo especial completamente personalizable para enfermedad, viaje, vacaciones, exámenes, situaciones familiares u otros casos. Puede activarse antes, durante o retroactivamente. No tiene límites artificiales: se confía en la honestidad del usuario.
- Para el MVP, el descanso puede tratarse como una sola categoría.

## 15. Diseño visual

Tema predeterminado inspirado en elegancia, disciplina y constancia, con negro, dorado y plateado como dirección inicial. Debe probarse accesibilidad, contraste y legibilidad.

Cada usuario puede elegir libremente sus colores. La personalización visual puede ampliarse con el progreso, sin bloquear la accesibilidad básica.

- Versión oscura y versión clara equivalentes.
- Combinación de minimalismo y tarjetas.
- Sin avatares ni estética de videojuego infantil.
- Animaciones sobrias opcionales al completar tareas o progresar; pueden desactivarse.
- Personalización de colores disponible desde el inicio.
- El usuario puede elegir una experiencia seria o algo más lúdica, manteniendo una identidad adulta.

## 15.1 Panel de progreso y estadísticas

El panel diario muestra tareas completadas y pendientes, hábitos, puntos, sesiones de concentración, tiempo planificado frente a ejecutado y próximo progreso de nivel. Se muestran porcentajes de cumplimiento, ponderados según prioridad.

Las tareas pueden registrar avance parcial mediante una medida explícita y no ambigua: subtareas verificables, unidades completadas o porcentaje respaldado por hitos definidos.

El panel semanal incluye cumplimiento por área, tareas, hábitos, concentración, tiempo libre, descansos, causas de incumplimiento, comparación con la semana anterior y recomendaciones. Las vistas diaria, semanal, mensual y anual incluyen tanto totales como tendencias. Se incorpora un mapa de inversión de tiempo por áreas y advertencias cuando un área está abandonada o el usuario trabaja demasiado y descansa poco. Cada estadística puede ocultarse si genera presión innecesaria.

El perfil prioriza métricas precisas, exactas y demostrables sobre elementos decorativos: progreso por área respecto del objetivo, áreas descuidadas, áreas con progreso elevado, tendencias y evidencia útil para tomar decisiones. Nivel, rango, insignias, intereses y preferencias quedan agrupados en una sección secundaria.

## 15.2 Notificaciones

Notificaciones externas prioritarias en celular o computadora:

- tareas del día;
- próximos eventos del día;
- inicio de bloques.

El resto se comunica principalmente dentro de la app. El usuario configura anticipación, tonos y horario de silencio. Puede activar o desactivar el resumen matinal y el resumen final del día. La app aprende qué avisos se ignoran y sugiere reducirlos o desactivarlos. El tono puede ser neutral o exigente según situación y preferencias.

## 15.3 Perfil, configuración y automatización

La configuración centraliza calendarios conectados, permisos, datos y privacidad, idioma, colores, notificaciones y accesibilidad. La automatización ofrece tres modos comprensibles: manual, asistido y automático con confirmación. Puede configurarse por área, con guía para evitar complejidad. La pantalla “Lo que la app aprendió sobre mí” permite revisar, confirmar y corregir inferencias.

## 16. Datos y privacidad

- Los datos se utilizarán internamente para personalización, mejora del producto y futuras ofertas propias.
- El usuario puede usar la app sin aceptar personalización comercial.
- No se venden datos.
- Se recopilan progresivamente y con utilidad visible.
- El usuario tendrá derechos de acceso, corrección y eliminación según normativa aplicable.
- Tras eliminar una cuenta, podrán conservarse estadísticas genuinamente anónimas y datos que deban mantenerse por obligación legal.
- Los datos sensibles, ubicación y salud requerirán permisos y finalidades específicas.
- A partir del tercer día pueden aparecer preguntas progresivas, inicialmente sobre intereses y dificultades.
- La frecuencia de preguntas se adapta a la disposición observada: si el usuario elige repetidamente “preguntarme más adelante”, se reduce.
- Cada pregunta puede explicar brevemente su beneficio si el usuario desea saberlo.
- Las inferencias se presentan para confirmar y pueden corregirse.
- Cuando sea necesario, se conserva la respuesta textual junto con una representación estructurada; se evita duplicar información sin utilidad.

## 17. Modelo de negocio

Primera etapa completamente gratuita:

- sin anuncios;
- sin suscripción;
- sin funciones pagas;
- sin recomendaciones comerciales;
- prioridad en valor, crecimiento, retención y aprendizaje.

La futura oferta se decidirá según problemas y necesidades comprobadas. No se adoptó todavía ningún método de monetización.

## 18. Backlog posterior confirmado

Estas funciones no pertenecen al MVP, pero no deben olvidarse:

### Salud, ejercicio y bienestar

- rutinas de gimnasio;
- series, repeticiones, peso y progreso;
- caminata, carrera y ciclismo con GPS;
- recorrido, distancia, tiempo, ritmo, parciales, velocidad y desnivel;
- registro manual sin ubicación;
- alimentación;
- sueño;
- salud y bienestar no terapéutico.

### Finanzas

- ingresos y gastos;
- categorías;
- medios de pago;
- presupuestos;
- objetivos financieros;
- análisis y automatización financiera.

### Comunidad y desafíos

- amigos por enlace, código, nombre, contactos o QR;
- grupos limitados, sin convertirse en red social;
- desafíos creados por usuarios y por la app;
- hábitos positivos, eliminación de perjudiciales, concentración, tareas, rachas y objetivos comunes;
- desafíos cooperativos donde todos ganan al cumplir;
- comparación por holgura cuando todos cumplen;
- reacciones predefinidas y resultados, sin publicaciones públicas;
- sesiones compartidas con presencia, temporizador, audio, video y chat;
- insignias visibles para amigos.

### Integraciones y plataformas

- sincronización con Outlook Calendar si se valida su utilidad;
- widgets móviles completos;
- GPS y plataformas de actividad física;
- controles avanzados de concentración por sistema operativo;
- aplicaciones nativas más profundas para móvil y escritorio.
- importación futura de otros formatos de cronograma, imágenes, capturas y enlaces institucionales.

### Producto y negocio

- comunidad voluntaria;
- productos y servicios según necesidades comprobadas;
- posible coach futuro, no incluido actualmente;
- recompensas reales solo si existe inversión y se valida su conveniencia.

## 19. Ideas pendientes de validar

- Nombre, identidad de marca y diseño definitivo.
- Fórmula exacta de puntos, rangos y pérdida de nivel.
- Límites contra manipulación de puntos.
- Alcance técnico real de audio a cronograma en la primera versión.
- Tecnología multiplataforma y costo operativo.
- Reglas exactas de planificación automática.
- Estadísticas desbloqueadas frente a estadísticas básicas.
- Definición de proyecto dentro de la jerarquía.
- Tratamiento de tareas sin fecha y tareas cotidianas.
- Pruebas de accesibilidad de personalización total de colores.
- Alcance legal y operativo para usuarios de 16 y 17 años.
- Arquitectura final para compartir una base web entre Android e iPhone y añadir capacidades nativas.
- Límite de usuarios de la prueba según infraestructura gratuita y consumo de IA.
- Métricas de éxito iniciales: actividad a siete días, satisfacción declarada y tareas completadas.

## 20. Prueba inicial confirmada

- Máximo inicial: 100 cuentas, ampliables por lotes según estabilidad y capacidad.
- Universitarios de distintas instituciones.
- Acceso por invitación y también libre mientras haya cupo.
- iPhone mediante web instalable en la primera etapa.
- Android con aplicación empaquetada y widget nativo de “Hoy”.
- Web instalable para computadora.
- Vista rápida de “Hoy” donde no haya widget nativo.
- Voz e importación disponibles como funciones experimentales, siempre con vista previa y confirmación.
- Advertencia clara de que la interpretación automatizada puede equivocarse y debe revisarse.
- Registro automático de errores técnicos y fallos de importación, respetando la privacidad.
- Feedback mediante encuestas opcionales en los días 7 y 30, más entrevistas personales.
- Métricas principales: actividad en el día 7, satisfacción declarada y tareas completadas.

## 21. Identidad y perfil de usuario

Datos iniciales mínimos:

- correo electrónico;
- nombre o apodo;
- fecha de nacimiento o rango etario;
- país y provincia;
- idioma del dispositivo, modificable.

El género es opcional y se solicita solo para análisis demográfico, con opciones mujer, hombre, no binario u otra identidad, autodescripción y prefiero no responder.

El usuario indica si estudia, trabaja, emprende o combina actividades. La app infiere progresivamente universidad, carrera, año, materias, modalidad, trabajo simultáneo, horas de cursado y fecha estimada de graduación a partir de calendarios, archivos y comportamiento; toda inferencia se muestra para confirmar o corregir. Las universidades y carreras se normalizan contra listas, conservando entrada libre cuando falten opciones.

Ingresos, ahorro, situación familiar y convivencia quedan para etapas posteriores, serán voluntarios y se solicitarán mediante rangos, importes u otras medidas combinadas solo cuando exista valor funcional claro.

## 22. Problemas, necesidades e intereses

Problemas iniciales seleccionables:

- falta de claridad sobre lo que quiere;
- exceso de objetivos;
- desorganización;
- procrastinación;
- distracciones;
- abandono de hábitos;
- mala estimación del tiempo;
- sobrecarga;
- descanso insuficiente;
- falta de constancia;
- comenzar sin terminar;
- dificultad para priorizar;
- dificultad personalizada mediante texto libre.

No se obliga al usuario a elegir un único problema urgente. Los intereses incluyen productividad, estudio, negocios, emprendimiento, finanzas, ejercicio, alimentación, salud, relaciones, idiomas, lectura, tecnología, desarrollo personal y otros. Pueden ordenarse por importancia e inferirse progresivamente con confirmación.

El sistema distingue entre interés, deseo de aprendizaje, necesidad concreta y eventual disposición a pagar. Esta última solo se investiga posteriormente y de manera voluntaria.

## 23. Analítica de producto y comportamiento

Se registran, con transparencia y controles correspondientes:

- pantallas y funciones utilizadas;
- duración técnica de sesiones;
- embudos y abandono del onboarding;
- errores y fallos;
- interacción con notificaciones;
- importaciones;
- sugerencias aceptadas o rechazadas;
- tareas, objetivos, proyectos, hábitos y progreso;
- categorías, patrones e intereses;
- factores asociados con retorno, cumplimiento y abandono.

La analítica técnica y de producto se separa del contenido personal. El sistema puede procesar ambos para personalización y análisis agregado, pero el panel ordinario no expone indiscriminadamente el contenido individual.

Se permiten análisis anónimos o agregados por segmentos, medición de efectividad de sugerencias, cohortes, factores de retorno y perfiles de riesgo de abandono. Un perfil de riesgo se utiliza para simplificar o mejorar la experiencia, no para manipular ni perjudicar al usuario.

## 24. Panel administrativo

Acceso inicial: fundador, con autenticación multifactor obligatoria.

Indicadores:

- registros y usuarios activos diarios, semanales y mensuales;
- retención D1, D7 y D30;
- onboarding;
- tareas creadas, completadas, vencidas y postergadas;
- hábitos y concentración;
- calendarios conectados e importaciones;
- errores;
- satisfacción;
- problemas, intereses, necesidades y motivos de incumplimiento;
- abandono de objetivos, interrupciones e inactividad.

Segmentación por edad, país, provincia, universidad, carrera, ocupación, disciplina, intereses, problemas, plataforma y antigüedad. Exportación a CSV o Excel. Creación de encuestas y mensajes internos segmentados sin actualizar la app.

Existe búsqueda individual para soporte. Por defecto muestra identidad, estado de cuenta, configuración técnica y métricas necesarias. El contenido personal detallado requiere un motivo autorizado, queda auditado y se limita al mínimo necesario. Todo acceso administrativo individual registra quién accedió, cuándo, por qué y qué consultó.

## 25. Investigación y futuras soluciones

La app puede realizar preguntas voluntarias sobre obstáculos, soluciones intentadas y necesidades. El usuario puede anotarse para probar productos futuros o solicitar ayuda concreta. Las necesidades forman listas internas de investigación y no generan automáticamente una oferta.

Antes de crear o recomendar un producto se valida frecuencia, gravedad, intentos previos, gasto actual, satisfacción con alternativas y disposición a pagar.

Las futuras ofertas pueden mostrarse dentro de la app o enviarse por correo únicamente después de un consentimiento comercial específico. Ese consentimiento se solicita cuando exista una propuesta concreta, no durante el onboarding inicial.

## 26. Seguridad, consentimiento y derechos

- Autenticación multifactor obligatoria para administradores.
- Registro auditable de accesos y acciones administrativas.
- Cifrado durante transferencia y almacenamiento.
- Proveedores de IA contractualmente impedidos de utilizar datos personales para entrenar modelos propios.
- Descarga de una copia de los datos por el usuario.
- Eliminación de tareas, inferencias, archivos, historial y cuenta.
- Pantalla “Qué sabemos, para qué lo usamos y cómo te beneficia”.
- Accesos internos basados en necesidad y mínimo privilegio.
- Copias de seguridad, recuperación y respuesta ante incidentes.

Los consentimientos no se agrupan en una autorización opaca. Como mínimo se distinguen: condiciones necesarias para prestar el servicio; personalización opcional cuando corresponda; investigación voluntaria; y comunicaciones comerciales. La analítica estrictamente necesaria se informa claramente; cualquier seguimiento opcional o uso adicional incorpora el control requerido por la normativa y la plataforma aplicable.
