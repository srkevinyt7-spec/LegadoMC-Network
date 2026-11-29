# Modelo de amenazas — LegadoMC Network

Revisión estática del código y las pruebas del repositorio. No es una prueba de intrusión ni una auditoría de la configuración del despliegue. No se abrieron ni modificaron archivos reales de `data/`.

## Resumen del proyecto

Bot de Discord con dashboard Express autenticado mediante OAuth2 de Discord, configuración por servidor, moderación, anuncios, sugerencias y tickets. El backend también llama a Mistral para el chat de IA y para una función de reparación de código. La configuración general se persiste en JSON; los tickets, eventos y transcripciones se guardan en SQLite.

Los usuarios relevantes son el propietario del bot, las personas que autorizan la gestión de un servidor, el personal de soporte y los miembros que usan comandos o abren tickets. El proceso de entrada es `index.js` (`node index.js`).

## Activos

- **Credenciales y secretos:** token del bot, credenciales OAuth de Discord, secreto de firma de sesión y clave de Mistral. Su exposición puede permitir controlar el bot, falsificar sesiones o consumir el servicio de IA.
- **Sesiones del dashboard:** identificador y perfil del usuario, fecha de inicio de sesión y copia de servidores/permisos OAuth. Una sesión válida habilita operaciones del dashboard.
- **Configuración de servidores:** canales, plantillas de moderación, whitelist, anuncios, sugerencias, estado Anti-Raid y postulaciones. Algunos cambios se convierten en acciones del bot en Discord.
- **Tickets y transcripciones:** IDs y nombres de usuarios, respuestas a formularios, motivos de cierre, historial de mensajes, eventos de soporte y enlaces a adjuntos. Pueden contener información privada o sensible.
- **Código y contexto enviado a IA:** la reparación asistida envía a Mistral el contenido completo del archivo seleccionado; el chat admite texto e imágenes y, para el propietario, herramientas que leen o cambian configuración y anuncios.
- **Estado de Discord:** permisos, roles, canales y mensajes creados o modificados por el bot. Un error de autorización puede afectar un servidor o exponer conversaciones de tickets.

## Límites de confianza

- **Navegador ↔ Express:** el cliente controla rutas, parámetros y cuerpos de solicitud. El servidor debe autenticar cada operación y volver a comprobar el servidor y el recurso afectado.
- **Discord OAuth ↔ sesión local:** Discord autentica la identidad y entrega la lista de servidores y permisos al iniciar sesión. La aplicación almacena esa lista en la sesión local.
- **Usuario ↔ servidor de Discord:** el acceso del dashboard se decide por servidor. Los IDs de canal, rol, panel y ticket no deben permitir cruzar a otro servidor.
- **Bot ↔ Discord:** el bot usa un token y los permisos que se le concedieron para gestionar moderación, canales, tickets y anuncios.
- **Backend ↔ Mistral:** prompts, adjuntos y, en reparación, código del proyecto salen del proceso hacia un proveedor externo.
- **Proceso ↔ almacenamiento local:** JSON, SQLite/WAL, sesiones y el secreto de sesión quedan bajo el mismo directorio local `data/`; el repositorio no muestra un respaldo remoto coordinado.
- **Personal de soporte ↔ solicitante:** los canales de tickets restringen la vista por sobrescrituras de permisos, y las acciones de soporte pueden añadir personas al canal o conservar transcripciones.

## Controles observados

- OAuth usa `identify` y `guilds`, un `state` aleatorio ligado a la sesión y regeneración del ID de sesión tras el login (`index.js:2463-2552`).
- Durante el login se seleccionan servidores donde el usuario tiene `Administrator` o `ManageGuild`; las rutas del dashboard exigen sesión y verifican el ID de servidor (`index.js:2453-2458, 2523-2552, 2593-2599`; `ticketSystem.js:405-415`).
- Las mutaciones del dashboard usan `requireSameOrigin`; CORS está limitado a un origen configurado. El middleware acepta cookies `HttpOnly` y `SameSite=Lax`, y la sesión vence como máximo a los 15 días (`index.js:197-229, 236-249, 275-299`).
- La configuración normal valida canales dentro del servidor seleccionado; los paneles de tickets también validan categorías, canales y roles. Los anuncios programados vuelven a comprobar que el canal pertenezca al servidor guardado (`index.js:263-273, 2652-2655`; `ticketSystem.js:241-283`; `index.js:750-755`).
- El JSON principal se escribe mediante temporal y renombrado; al cargar se intenta principal, respaldo local y luego estado vacío (`index.js:346-403`).
- SQLite activa WAL, claves foráneas y espera por contención; las consultas de paneles y transcripciones filtran por servidor (`ticketStore.js:10-68, 89-120, 234-261`).
- Los canales de ticket niegan la vista a `@everyone` y conceden acceso al solicitante, roles de soporte validados y al bot (`ticketSystem.js:577-621`). Las interacciones comprueban servidor/canal del ticket y rol de soporte o identidad del solicitante (`ticketSystem.js:512-516, 774-788, 842-888`).
- El HTML de transcripción escapa contenido y URLs; el endpoint añade CSP y el dashboard lo presenta en un iframe con `sandbox` vacío (`ticketSystem.js:172-197, 504-509`; `public/tickets-dashboard.js:553-565`).
- La IA de chat sólo ejecuta herramientas cuando la sesión pertenece al propietario. La reparación de código comprueba `OWNER_ID`, limita rutas a archivos dentro del proyecto y extensiones permitidas, crea una copia `.bak` y limita el tamaño del archivo (`index.js:3286-3289, 3345-3384`; `aiController.js:28-58, 72-97, 122-134`).
- Hay límites de frecuencia para autenticación, API y chat de IA (`index.js:153-191`). Se implementan en memoria del proceso; no son un contador compartido entre instancias ni sobreviven a un reinicio.

## Persistencia y recuperación observadas

### Configuración JSON

`data/bot_data.json` mantiene configuración por servidor y anuncios; incluye, entre otros, whitelist, sugerencias, advertencias, baneos temporales, postulaciones y ajustes Anti-Raid. `data/bot_data.bak` es una sola copia local del mismo estado, actualizada en cada guardado y también al cargar un JSON principal válido (`index.js:327-343, 346-403`).

La escritura principal usa `bot_data.json.tmp` y `rename`, lo que reduce el riesgo de dejar el archivo principal a medio escribir. No es un historial de versiones ni una copia fuera del almacenamiento local. La copia `.bak` se escribe directamente y los errores de esa copia se ignoran. Si principal y respaldo no se pueden parsear, el arranque crea estado vacío y escribe sobre el principal. Los errores de `saveData()` se registran pero no se devuelven al llamador; por ejemplo, la ruta de configuración responde éxito después de llamarlo (`index.js:390-403, 2680-2683`).

### SQLite de tickets

`data/tickets.sqlite` guarda paneles, estado e identidad del ticket, respuestas de formularios, actividad y los textos HTML/planos de las transcripciones (`ticketStore.js:16-68`). No se observó una copia de seguridad, restauración o retención automática para SQLite. WAL puede contener cambios recientes fuera del archivo principal mientras la base está abierta; copiar únicamente `tickets.sqlite` en caliente no es una garantía de copia coherente. Para respaldarla se necesita un mecanismo de snapshot compatible con SQLite o una parada/checkpoint coordinado.

Eliminar un panel no elimina el historial de tickets. Los tickets cerrados, archivados o marcados como eliminados siguen disponibles en la base, sin una política de borrado por antigüedad (`ticketStore.js:118-120, 225-253`). Al cerrar, el bot obtiene hasta 100 páginas de 100 mensajes; si Discord falla, guarda los mensajes recuperados y lo marca como incompleto. El transcript guarda nombres, contenido y URLs de adjuntos, pero no descarga los archivos (`ticketSystem.js:183-235, 701-718`; `ticketStore.js:190-201`).

### Sesiones y secreto

`session-file-store` mantiene sesiones bajo `data/sessions` por hasta 15 días. Si no se configura `SESSION_SECRET`, el servidor genera uno y lo guarda en `data/.session_secret` con modo `0600` al crearlo; si no puede persistirlo, usa un valor temporal (`index.js:55-77, 212-229`). Sesiones y secreto no forman parte del respaldo JSON ni del almacenamiento de tickets. Perderlos invalida sesiones o impide conservarlas entre reinicios, pero no recupera datos de negocio.

El `.gitignore` excluye las sesiones, JSON y archivos SQLite, pero no enumera `data/.session_secret` ni `data/bot_data.json.tmp` (`.gitignore:51-57`). Esto es un riesgo de inclusión accidental en Git; esta revisión no comprobó si esos archivos existen o están versionados.

## Hallazgos priorizados

Las prioridades expresan impacto potencial en este código; no significan que se haya confirmado un ataque o una pérdida de datos.

### P1 — El acceso a un servidor puede seguir vigente después de revocar permisos

**Hecho observado:** OAuth filtra servidores por `Administrator` o `ManageGuild` y guarda esa lista en `req.session.guilds`. Las rutas comprueban la sesión y esa lista, pero no vuelven a consultar los permisos actuales del usuario en Discord. La sesión puede durar 15 días (`index.js:236-249, 2523-2552, 2593-2599`; `ticketSystem.js:405-415`).

**Riesgo:** si se quita al usuario del servidor o se le retira el permiso después de iniciar sesión, su sesión podría conservar acceso a configuración y operaciones de ese servidor hasta vencer o ser destruida.

**Recomendación (no implementada):** revalidar autorización vigente para cada operación sensible o usar sesiones cortas revocables; invalidar sesiones al cerrar sesión y cuando se detecten cambios de acceso.

### P1 — La recuperación de tickets depende de una base local sin respaldo visible

**Hecho observado:** SQLite usa WAL, pero el código revisado no crea snapshots, copias externas ni un proceso de restauración. Los datos y transcripciones se guardan en `tickets.sqlite`; no se incluyen en el respaldo JSON (`ticketStore.js:10-68`; `index.js:327-330`).

**Riesgo:** pérdida, corrupción o indisponibilidad del almacenamiento local puede eliminar simultáneamente tickets, formularios, actividad y transcripciones. Un copiado manual del archivo principal mientras SQLite está activo puede omitir cambios que sigan en WAL.

**Recomendación (no implementada):** establecer copias verificables fuera del mismo almacenamiento, usar snapshots coherentes de SQLite y probar periódicamente la restauración en un directorio temporal aislado.

### P1 — Un fallo de escritura JSON puede presentarse como guardado correcto

**Hecho observado:** `saveData()` captura errores y no informa el resultado; la escritura del `.bak` además descarta errores. Las rutas que llaman a `saveData()` pueden responder `{ success: true }` sin comprobar que el disco aceptó los cambios. Si ambos JSON son inválidos, `loadData()` crea un estado vacío y lo escribe en el archivo principal (`index.js:346-403, 2680-2683`).

**Riesgo:** una falla de permisos o disco lleno puede causar cambios no persistidos con confirmación aparente. Si principal y único respaldo están dañados, el reinicio deja la configuración en blanco y puede reemplazar el principal dañado.

**Recomendación (no implementada):** propagar el resultado del guardado, preservar los archivos inválidos para recuperación manual y mantener versiones independientes con retención fuera del mismo disco. Probar la restauración sólo sobre copias temporales.

### P2 — La cookie de sesión no exige HTTPS y el secreto local no está excluido de Git

**Hecho observado:** la cookie se configura con `secure: false` pese a que el servidor confía en un proxy; el secreto generado se guarda en `data/.session_secret`. Ese archivo no está en los patrones visibles de `.gitignore` (`index.js:148, 212-229, 60-76`; `.gitignore:51-57`).

**Riesgo:** si se permite acceso HTTP en el despliegue, la cookie podría viajar sin protección de transporte. Un commit accidental del secreto aumenta el impacto de una exposición de sesiones. No se inspeccionó el despliegue ni se verificó que el archivo se haya versionado.

**Recomendación (no implementada):** exigir cookies `Secure` detrás del proxy HTTPS confiable, guardar el secreto en Secrets y añadir los archivos sensibles/temporales a exclusiones de Git; rotar el secreto si alguna vez se publica.

### P2 — La validación CSRF admite solicitudes sin encabezados de origen

**Hecho observado:** `requireSameOrigin` acepta solicitudes cuando faltan tanto `Origin` como `Referer`; cuando compara un origen, compara el host, no el origen completo (`index.js:275-299`). CORS está limitado a un origen configurado y la cookie usa `SameSite=Lax`, controles que reducen algunos escenarios.

**Riesgo:** la defensa depende de los encabezados que envíe el navegador/proxy y no falla de forma cerrada si faltan. Esto debilita la garantía para rutas que modifican configuración, publican mensajes o activan/desactivan el lockdown. No se confirmó una explotación CSRF en navegador.

**Recomendación (no implementada):** exigir un origen permitido exacto en todas las mutaciones y rechazar encabezados ausentes; considerar un token CSRF de sesión como control adicional.

### P2 — Una transcripción puede llamarse completa aunque alcance el límite de 10.000 mensajes

**Hecho observado:** `buildTranscript()` recorre como máximo 100 páginas de 100 mensajes y devuelve el resultado sin marcar límite alcanzado como incompleto. Sólo marca incompleto cuando falla la lectura; la prueba existente cubre ese fallo de API, no el tope de páginas (`ticketSystem.js:181-235`; `test/ticketSystem.test.js:395-453`).

**Riesgo:** un ticket con más de 10.000 mensajes puede perder el inicio del historial y aun así quedar etiquetado como completo. Además, los adjuntos se representan con nombre y URL, no con una copia del archivo.

**Recomendación (no implementada):** detectar explícitamente el límite de páginas y marcar la transcripción como incompleta; si se requiere recuperación de adjuntos, definir retención y almacenamiento de archivos aparte.

### P2 — El chat de IA está disponible a toda sesión autenticada y envía contenido a un tercero

**Hecho observado:** `/api/admin/ai-chat` exige sesión y origen, pero no exige que la sesión sea del propietario; sólo el propietario entra al ciclo de herramientas. El cuerpo admite imágenes y texto, y el backend envía prompts/adjuntos a Mistral. La reparación `/api/admin/ai-fix` sí comprueba `OWNER_ID`, pero envía el archivo elegido completo al modelo y reemplaza el archivo con salida de IA tras una comprobación de tamaño; la copia `.bak` es única (`index.js:3270-3384`; `aiController.js:72-142`).

**Riesgo:** una persona con una sesión dashboard válida puede consumir IA y compartir contenido con el proveedor. En la reparación, un resultado suficientemente largo pero incorrecto puede reemplazar un archivo; el respaldo local puede ser sobrescrito en usos posteriores y no se comprueba sintaxis antes del reinicio.

**Recomendación (no implementada):** limitar el chat por rol y presupuesto, avisar qué contenido se envía a Mistral y evitar adjuntos con secretos. Para reparación, exigir revisión humana/diff y validación antes de reemplazar archivos; conservar versiones recuperables.

### P3 — El enlace de invitación solicita permiso de Administrador

**Hecho observado:** `/api/admin/invite-link` requiere una sesión, no una sesión del propietario, y devuelve un enlace con `permissions=8`; también se usa ese permiso para servidores donde falta el bot (`index.js:34, 2577-2588, 2913-2920`).

**Riesgo:** una persona autenticada puede obtener un enlace que solicita todos los permisos de Discord para el bot. Discord aún exige que quien lo use pueda añadir el bot; el endpoint por sí solo no concede acceso a un servidor.

**Recomendación (no implementada):** revisar si se necesita `Administrator`; pedir sólo permisos requeridos y reservar la función de invitación a quienes deban administrar la instalación del bot.

## Categorías de amenaza y garantías necesarias

### Suplantación

El login OAuth tiene `state` aleatorio y regenera la sesión tras autenticarse. La garantía pendiente es que el acceso por servidor refleje permisos actuales, no sólo una fotografía tomada al iniciar sesión. Las cookies de sesión deben viajar únicamente por HTTPS y el secreto de firma no debe quedar en archivos versionables.

### Manipulación

Las rutas de escritura usan autenticación, validaciones de forma y comprobaciones de origen; las consultas SQLite usan parámetros. Canales, roles y paneles se resuelven dentro del servidor seleccionado en los flujos revisados. Toda mutación debe volver a comprobar autorización y pertenencia del recurso en el servidor, y fallar si la persistencia no se completa.

### Repudio

`ticket_events` registra actor, tipo, detalle y hora, pero reside en la misma base local que los tickets y no es un registro inmutable. No se observó un historial equivalente para cada cambio del dashboard. Las operaciones administrativas relevantes deberían conservar evidencia protegida contra modificación y pérdida.

### Divulgación de información

Los tickets contienen respuestas, historial y referencias a adjuntos; el dashboard los limita a usuarios autorizados para el servidor y el HTML se escapa/aisla. La IA envía texto, imágenes y código a Mistral. Las transcripciones y sesiones no tienen cifrado implementado por la aplicación; no se evaluaron controles de cifrado del almacenamiento o del proveedor de despliegue. Las rutas públicas `/health` y `/api/stats` revelan estado y totales agregados, no el contenido de tickets (`index.js:2882-2911`).

### Denegación de servicio

Hay límites de frecuencia y tamaños de cuerpo, pero los contadores son locales al proceso. El endpoint de IA permite hasta 18 solicitudes por cada 10 minutos por IP y acepta cuerpos de hasta 6 MB (`index.js:181-210`). La garantía requerida es que el gasto y la concurrencia sigan limitados aunque se reinicie o escale el proceso.

### Elevación de privilegios

El propietario es una frontera privilegiada: puede usar herramientas JARVIS y la reparación automática de código. En comandos de Discord, las personas en whitelist omiten comprobaciones de permisos de moderación; la gestión de la whitelist se reserva a administradores (`index.js:481-489, 1909-1963`; `replit.md:61-63`). La garantía es que cambios de whitelist y funciones del propietario se autoricen y auditen en servidor, nunca por controles de interfaz.

## Validación realizada

- Revisión estática de los middlewares, rutas, almacenamiento y flujos de tickets/IA citados arriba.
- Las pruebas de tickets crean SQLite en un directorio temporal mediante `TICKET_STORE_PATH` y limpian ese directorio (`test/ticketSystem.test.js:10-18`).
- No se hizo una prueba de restauración: no hay una rutina de backup/restore JSON o SQLite probada en el repositorio. No se leyeron, alteraron ni copiaron datos reales de `data/`.
