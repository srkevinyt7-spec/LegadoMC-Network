# LegadoMC Network — Bot de Discord

## Descripción

Bot de Discord para el servidor **LegadoMC Network**. Incluye sistema de moderación, whitelist, sugerencias, anuncios y un dashboard web con OAuth2.

## Stack

- **Runtime**: Node.js
- **Bot**: discord.js v14
- **Servidor web**: Express 4
- **Sesiones**: express-session
- **HTTP client**: axios

## Estructura

```text
/
├── index.js                  # Bot + servidor web (entrada principal)
├── config.js                 # Configuración de actividad y ayuda
├── sistema_sugerencias.js    # Módulo del sistema de sugerencias
├── index.html                # Dashboard web
├── ayuda_orden.json          # Orden de ayuda
├── data/
│   ├── bot_data.json         # Persistencia existente del bot
│   └── tickets.sqlite        # Paneles, actividad y transcripciones de tickets
└── package.json
```

El almacenamiento SQLite de tickets es independiente; no migres ni reemplaces `bot_data.json`.

## Variables de entorno requeridas

- `DISCORD_TOKEN` — Token del bot
- `DISCORD_CLIENT_ID` — ID del cliente OAuth2
- `DISCORD_CLIENT_SECRET` — Secreto del cliente OAuth2
- `SESSION_SECRET` — (opcional) Secreto para las sesiones

## Comandos disponibles

### Moderación
- `/banear` `/tempban` `/desbanear` `/expulsar`
- `/silenciar` `/desilenciar`
- `/advertir` `/quitar_advertencia`

### Utilidad
- `/limpiar` `/decir` `/escribir` `/bloquear` `/desbloquear`

### Información
- `/servidorinfo` `/servidor`

### Comunicación
- `/anuncio` `/difundir`

### Sugerencias
- `/sugerencia` `/config_sugerencias`

### Configuración
- `/configurar_mensaje` `/whitelist` `/ayuda`

## Sistema de Whitelist

Los usuarios en la whitelist bypasean las verificaciones de permisos en todos los comandos de moderación. Solo los Administradores pueden gestionar la whitelist con `/whitelist añadir/remover/lista/borrar_todo`.

## Dashboard Web

Accesible desde el dominio del repl. Requiere login con Discord (OAuth2). Permite ver y configurar servidores donde el bot está presente.

## Canales importantes (LegadoMC Network — ID: 1459333418977591539)

- **Canal de actualizaciones**: `1467266107974090833` — Usar siempre para anuncios de cambios del bot
- **Canal de config por defecto**: `1459377592179101818`
