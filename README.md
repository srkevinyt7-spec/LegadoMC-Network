# LegadoMC Network — Bot de Discord

Bot de **LegadoMC Network** creado con Node.js, Discord.js v14 y Express. Reúne herramientas de moderación, anuncios, sugerencias, postulaciones, tickets, un dashboard web con inicio de sesión de Discord, funciones de IA y protección Anti-Raid.

## Enlaces

- **Discord oficial:** [Únete a LegadoMC Network](https://discord.gg/QSWqWwsRrJ)
- **Repositorio:** [srkevinyt7-spec/LegadoMC-Network](https://github.com/srkevinyt7-spec/LegadoMC-Network)

¡Te esperamos en el Discord oficial! 😄

## Funciones principales

- Comandos slash para moderación y administración.
- Advertencias, whitelist y herramientas de Auto-Mod.
- Anuncios instantáneos y programados.
- Sugerencias con votación, revisión y respuesta del staff.
- Postulaciones configurables por tipo.
- Tickets con formularios, permisos y transcripciones.
- Dashboard web autenticado con Discord OAuth2.
- Funciones de IA y asistente JARVIS.
- Protección Anti-Raid, Anti-Nuke y lockdown.
- Configuración independiente por servidor.

## Tecnologías

- Node.js y Discord.js v14
- Express 4
- SQLite para información de tickets
- JSON para parte de la configuración
- OAuth2 de Discord
- Helmet, Axios, express-session y express-rate-limit

## Requisitos

- Node.js 18 o una versión compatible con las dependencias.
- Una aplicación de Discord con un bot.
- npm o pnpm.
- Un dominio HTTPS público para usar el inicio de sesión OAuth2 del dashboard.
- Almacenamiento persistente para mantener los datos entre reinicios.

## Instalación

```bash
git clone https://github.com/srkevinyt7-spec/LegadoMC-Network.git
cd LegadoMC-Network
npm install
```

Configura las variables de entorno en el panel de tu hosting o en un archivo `.env` local. No subas el `.env` al repositorio.

```env
DISCORD_TOKEN=token_del_bot
DISCORD_CLIENT_ID=id_de_la_aplicacion
DISCORD_CLIENT_SECRET=secreto_oauth_de_discord
DISCORD_REDIRECT_URI=https://tu-dominio.example/auth/discord/callback
SESSION_SECRET=secreto_largo_y_aleatorio
OWNER_ID=id_de_discord_del_propietario
PORT=5000
REPLIT_DEV_DOMAIN=tu-dominio.example
```

La integración de IA también requiere la clave del proveedor que configure `ai/aiController.js`; usa el nombre de variable definido ahí y guárdala como secreto en el hosting. **Nunca publiques tokens, claves o secretos.**

Inicia el servicio:

```bash
npm start
```

Ejecuta las pruebas disponibles:

```bash
npm test
```

## Variables de entorno

| Variable | Uso |
|---|---|
| `DISCORD_TOKEN` | Token privado del bot. Obligatorio para iniciar el cliente de Discord. |
| `DISCORD_CLIENT_ID` | ID de la aplicación de Discord usado por OAuth y enlaces de invitación. |
| `DISCORD_CLIENT_SECRET` | Secreto OAuth2 de Discord. |
| `DISCORD_REDIRECT_URI` | Callback HTTPS registrado en Discord; debe terminar en `/auth/discord/callback`. |
| `SESSION_SECRET` | Secreto persistente para firmar las sesiones web. |
| `OWNER_ID` | ID de Discord del propietario; habilita funciones privilegiadas de JARVIS. |
| `PORT` | Puerto HTTP; el código usa `5000` como valor predeterminado. |
| `REPLIT_DEV_DOMAIN` | Dominio usado por el código en entornos que lo proporcionen. |
| Clave del proveedor de IA | Configúrala según `ai/aiController.js`; guárdala como secreto. |

## Configuración de Discord

1. Crea una aplicación en el [Portal de Desarrolladores de Discord](https://discord.com/developers/applications).
2. Añade un bot y guarda el token como `DISCORD_TOKEN`.
3. Configura el ID de aplicación y el secreto OAuth en las variables indicadas.
4. En OAuth2, registra la URL exacta de callback, por ejemplo:

   ```text
   https://tu-dominio.example/auth/discord/callback
   ```

5. Para las funciones que dependen del contenido de mensajes o miembros, activa los intents necesarios en el portal de Discord y en el código.
6. Invita el bot al servidor con los scopes `bot` y `applications.commands`, concediendo solo los permisos que realmente necesite.
7. Mantén su rol por encima de los roles que tenga que moderar.

El dashboard usa OAuth2 para identificar al usuario y mostrar servidores en los que dispone de permisos de administración. El usuario también necesita autorizar el acceso solicitado por Discord.

## Despliegue en un hosting

En Bot-Hosting u otro proveedor compatible con Node.js:

- Usa `npm start` como comando de inicio.
- Configura la rama correcta del repositorio.
- Añade las variables de entorno desde la sección de secretos del panel.
- Configura el dominio HTTPS y el callback OAuth2 correspondiente.
- Activa almacenamiento persistente para los archivos de datos.
- Revisa los logs de inicio y la ruta `/health` después de desplegar.

**Importante:** si el hosting borra los archivos locales al reiniciar, los datos JSON, sesiones y la base SQLite podrían perderse. Usa un volumen persistente y respaldos externos.

## Dashboard web

El dashboard se sirve desde la ruta principal del dominio. Permite, según los módulos instalados, iniciar sesión con Discord y administrar configuraciones de los servidores autorizados: mensajes, branding, sugerencias, anuncios, postulaciones, tickets y Anti-Raid.

La aplicación valida sesión y acceso al servidor en sus rutas. Configura el callback OAuth2 para que coincida exactamente con el dominio HTTPS de producción.

## Comandos

### Moderación

| Comando | Función |
|---|---|
| `/banear usuario [razon] [pruebas]` | Banea a un usuario. |
| `/tempban usuario tiempo [razon] [pruebas]` | Banea temporalmente; duración máxima configurada: 365 días. |
| `/desbanear id` | Desbanea a partir del ID de usuario. |
| `/expulsar usuario [razon] [pruebas]` | Expulsa a un miembro. |
| `/silenciar usuario tiempo [razon] [pruebas]` | Aplica un timeout, hasta 28 días. |
| `/desilenciar usuario` | Retira el timeout. |
| `/advertir usuario razon [pruebas]` | Registra una advertencia. |
| `/quitar_advertencia usuario` | Quita una advertencia registrada. |

Ejemplos de duraciones: `10m`, `2h`, `1d`, `7d`.

### Administración y utilidad

| Comando | Función |
|---|---|
| `/limpiar [cantidad] [usuario]` | Borra mensajes del canal, opcionalmente filtrando por usuario. |
| `/decir mensaje` | Envía un mensaje desde el bot en el canal actual. |
| `/escribir canal mensaje` | Envía un mensaje a otro canal. |
| `/bloquear` y `/desbloquear` | Cambian el permiso de envío de `@everyone` en el canal actual. |
| `/servidorinfo` | Muestra información del servidor. |
| `/servidor opcion` | Muestra el icono o banner, si existe. |
| `/ayuda` | Abre la ayuda interactiva. |
| `/invitarpanel` | Muestra el panel con enlaces de invitación y soporte. |

### Anuncios

```text
/anuncio programar mensaje canal tiempo
/anuncio lista
/anuncio cancelar id
```

Los tiempos admitidos son `10m`, `2h`, `1d` o `1w`, hasta 365 días. El dashboard también ofrece rutas para gestionar anuncios programados.

### Sugerencias

- `/sugerencia` abre el formulario para enviar una idea.
- `/config_sugerencias canal` establece el canal de sugerencias.
- Los botones permiten votar; el staff puede aprobar, rechazar o responder.
- La persona que configure el canal necesita permisos adecuados y el bot debe poder enviar mensajes y gestionar las interacciones correspondientes.

### Postulaciones

```text
/postu
/postu-abierta [tipo]
/postu-cerrada [tipo]
```

Configura los tipos, mensajes y canales desde el dashboard. El bot guarda el mensaje más reciente por tipo para poder reemplazarlo al publicar el siguiente.

### Whitelist

Solo administradores pueden gestionar esta lista:

```text
/whitelist añadir usuario
/whitelist remover usuario
/whitelist lista
/whitelist borrar_todo
```

La whitelist puede eximir a las personas añadidas de ciertas comprobaciones de permisos del bot. Úsala solo para cuentas de confianza.

### IA

Los administradores pueden controlar la IA por canal:

```text
/ia activar
/ia desactivar
```

La disponibilidad depende de que la clave del proveedor esté configurada y de los límites del proveedor. Algunas herramientas de JARVIS se reservan al propietario definido por `OWNER_ID`. No introduzcas secretos ni datos privados en mensajes o archivos enviados al sistema de IA.

## Tickets

El módulo de tickets permite crear paneles y flujos de soporte con acceso restringido, formularios, actividad y transcripciones. La base SQLite y sus archivos auxiliares deben estar en almacenamiento persistente. Realiza copias de seguridad y prueba la restauración; no dependas de una única copia alojada en el mismo servidor.

## Anti-Raid y lockdown

El sistema de seguridad incluye opciones configurables para detección de entradas masivas, cuentas nuevas, bots no autorizados y acciones destructivas como eliminaciones o expulsiones en masa. También incluye un lockdown que modifica permisos y puede elevar temporalmente la verificación del servidor.

Actívalo y ajusta umbrales de forma prudente: una configuración demasiado estricta puede expulsar usuarios legítimos o bloquear canales. Verifica los permisos del bot y prueba la recuperación antes de depender de esta función en una emergencia.

## Datos y copias de seguridad

El proyecto guarda información en directorios locales. Entre los datos previstos están:

```text
data/bot_data.json      Configuración general del bot
 data/bot_data.bak      Respaldo local del JSON
 data/sessions/         Sesiones del dashboard
 data/tickets.sqlite    Base de datos SQLite de tickets
```

El nombre y la ubicación exactos dependen del código y de la configuración del hosting. No subas a GitHub datos reales de servidores, sesiones, secretos, transcripciones privadas ni bases de datos. Conserva respaldos fuera del servidor y prueba la restauración periódicamente.

## Estructura del repositorio

```text
ai/              Integración y herramientas de IA
public/          Recursos estáticos del dashboard
security/        Módulos de seguridad
suggestions/     Sistema de sugerencias
test/            Pruebas automatizadas
tickets/         Sistema de tickets y almacenamiento
utils/           Utilidades compartidas
index.js         Entrada del bot y servidor web
index.html       Dashboard web
config.js        Configuración pública y branding
package.json     Dependencias y comandos npm
threat_model.md  Modelo de amenazas y observaciones de seguridad
```

## Solución de problemas

### El bot no inicia

- Revisa los logs del hosting.
- Confirma que `DISCORD_TOKEN` esté definido y sea válido.
- Verifica que `npm install` haya terminado correctamente.
- Confirma que el proveedor mantenga los archivos y use la versión de Node compatible.

### El login de Discord falla

- Comprueba `DISCORD_CLIENT_ID` y `DISCORD_CLIENT_SECRET`.
- Verifica que la URL de callback sea HTTPS y coincida exactamente con la registrada en el portal.
- Comprueba que el dominio actual coincida con el dominio configurado.

### Los comandos no aparecen

- Comprueba que el bot se invitó con `applications.commands`.
- Revisa los logs de registro de comandos.
- Los comandos globales pueden tardar un tiempo en propagarse en Discord.

### Los datos desaparecen tras reiniciar

El hosting probablemente no conserva el sistema de archivos local. Configura un disco/volumen persistente para los datos y mantén respaldos externos.

### El endpoint de salud no responde

Comprueba que el proceso siga activo, que el puerto coincida con `PORT` y que el hosting enrute solicitudes al servicio. El endpoint básico es `/health`.

## Endpoints informativos

El servidor incluye, entre otros, `/health` para comprobar el estado y `/api/stats` para consultar estadísticas públicas. Las rutas administrativas requieren autenticación y, en muchos casos, permisos sobre el servidor correspondiente.

## Seguridad y privacidad

- No publiques tokens ni secretos, ni siquiera en capturas o logs.
- Usa el almacén de secretos del hosting para las credenciales.
- Solicita al bot únicamente los permisos que necesita.
- Protege y respalda `data/`, especialmente la base SQLite de tickets.
- Limita el acceso a JARVIS y a la whitelist.
- Considera que el contenido enviado a funciones de IA puede salir hacia un proveedor externo.
- Consulta [`threat_model.md`](threat_model.md) para observaciones y riesgos conocidos; no sustituye una auditoría ni una revisión de la configuración del despliegue.

## Pruebas

```bash
npm test
```

Ejecuta las pruebas antes de desplegar cambios. Las pruebas disponibles no garantizan por sí solas que el bot funcione en todas las configuraciones de Discord o de hosting.

## Contribuir

1. Crea una rama para tu cambio.
2. Explica claramente el problema o mejora.
3. No incluyas secretos ni datos reales.
4. Ejecuta las pruebas disponibles.
5. Envía un pull request con un resumen de los cambios.

## Licencia

Este repositorio no muestra actualmente una licencia pública. Consulta al propietario antes de reutilizar, modificar o distribuir el código.

---

¿Necesitas ayuda o quieres unirte a la comunidad? **[Entra al Discord oficial de LegadoMC Network](https://discord.gg/QSWqWwsRrJ)**. ¡QSL y que viva la auto promoción! 😄
