const { EmbedBuilder, AuditLogEvent } = require('discord.js');

const AUDIT_DELAY_MS = 1400;
const AUDIT_MAX_AGE_MS = 12000;
const DUPLICATE_WINDOW_MS = 15000;
const recentAlerts = new Map();

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function getServerSecurityConfig(globalData, guildId) {
    return globalData.servidores?.[guildId]?.antiraid || {};
}

function getAlertChannel(guild, globalData) {
    const channelId = getServerSecurityConfig(globalData, guild.id).logChannel;
    const channel = channelId ? guild.channels.cache.get(channelId) : null;
    return channel && channel.guildId === guild.id && channel.isTextBased() ? channel : null;
}

function isWhitelisted(globalData, guild, userId) {
    const whitelist = globalData.servidores?.[guild.id]?.whitelist || [];
    return userId === guild.ownerId || whitelist.includes(userId);
}

function shouldSuppressDuplicate(guildId, auditType, targetId) {
    const key = `${guildId}:${auditType}:${targetId}`;
    const now = Date.now();
    if ((recentAlerts.get(key) || 0) > now) return true;
    recentAlerts.set(key, now + DUPLICATE_WINDOW_MS);
    return false;
}

async function findAuditEntry(guild, auditType, targetId) {
    await wait(AUDIT_DELAY_MS);
    const logs = await guild.fetchAuditLogs({ limit: 6, type: auditType }).catch(() => null);
    if (!logs) return null;

    return logs.entries.find(entry => entry.targetId === targetId
        && Date.now() - entry.createdTimestamp <= AUDIT_MAX_AGE_MS) || null;
}

async function sendSecurityLog(channel, embed) {
    return channel.send({ embeds: [embed], allowedMentions: { parse: [] } }).catch(error => {
        console.warn(`[SEGURIDAD] No se pudo enviar el aviso: ${error.message}`);
    });
}

async function auditResourceChange(client, globalData, guild, auditType, targetId, details) {
    if (!guild || !targetId || shouldSuppressDuplicate(guild.id, auditType, targetId)) return;
    const alertChannel = getAlertChannel(guild, globalData);
    if (!alertChannel) return;

    const entry = await findAuditEntry(guild, auditType, targetId);
    if (!entry?.executor || entry.executor.id === client.user?.id) return;

    const executor = entry.executor;
    const authorized = isWhitelisted(globalData, guild, executor.id);
    const embed = new EmbedBuilder()
        .setColor(authorized ? '#FFD700' : '#000000')
        .setTitle(`${authorized ? '✨ Acción autorizada' : '🚨 Alerta de seguridad'} — ${details.title}`)
        .addFields(
            { name: '👤 Ejecutor', value: `**${executor.tag}** (\`${executor.id}\`)`, inline: true },
            { name: details.fieldName, value: String(details.fieldValue || 'Desconocido').slice(0, 1024), inline: true },
            { name: '🛡️ Estado', value: authorized ? 'En whitelist o propietario.' : 'No autorizado: requiere revisión de staff.', inline: false }
        )
        .setTimestamp();

    await sendSecurityLog(alertChannel, embed);

    // Nunca banea por un único evento. El Anti-Raid principal del index.js es el
    // responsable de medidas activas con sus propios umbrales y configuración.
    if (!authorized) console.warn(`[SEGURIDAD] Cambio no autorizado detectado en ${guild.name}: ${details.title} por ${executor.id}`);
}

function configurarSistemasSeguridad(client, globalData) {
    client.on('channelUpdate', (oldChannel, newChannel) => {
        auditResourceChange(client, globalData, newChannel.guild, AuditLogEvent.ChannelUpdate, newChannel.id, {
            title: 'CANAL MODIFICADO',
            fieldName: '📁 Canal',
            fieldValue: `${newChannel.name} (\`${newChannel.id}\`)`
        }).catch(error => console.error('[SEGURIDAD] Error en channelUpdate:', error));
    });

    client.on('channelDelete', channel => {
        if (!channel.guild) return;
        auditResourceChange(client, globalData, channel.guild, AuditLogEvent.ChannelDelete, channel.id, {
            title: 'CANAL ELIMINADO',
            fieldName: '📁 Canal',
            fieldValue: `${channel.name} (\`${channel.id}\`)`
        }).catch(error => console.error('[SEGURIDAD] Error en channelDelete:', error));
    });

    client.on('roleUpdate', (oldRole, newRole) => {
        auditResourceChange(client, globalData, newRole.guild, AuditLogEvent.RoleUpdate, newRole.id, {
            title: 'ROL MODIFICADO',
            fieldName: '🎭 Rol',
            fieldValue: `${newRole.name} (\`${newRole.id}\`)`
        }).catch(error => console.error('[SEGURIDAD] Error en roleUpdate:', error));
    });

    client.on('roleDelete', role => {
        if (!role.guild) return;
        auditResourceChange(client, globalData, role.guild, AuditLogEvent.RoleDelete, role.id, {
            title: 'ROL ELIMINADO',
            fieldName: '🎭 Rol',
            fieldValue: `${role.name} (\`${role.id}\`)`
        }).catch(error => console.error('[SEGURIDAD] Error en roleDelete:', error));
    });

    client.on('webhookUpdate', channel => {
        // Discord no informa el webhook exacto en este evento; se deja como alerta
        // de revisión manual para evitar atribuir o sancionar a la persona equivocada.
        const guild = channel.guild;
        const alertChannel = guild ? getAlertChannel(guild, globalData) : null;
        if (!guild || !alertChannel || shouldSuppressDuplicate(guild.id, 'webhookUpdate', channel.id)) return;

        sendSecurityLog(alertChannel, new EmbedBuilder()
            .setColor('#000000')
            .setTitle('🪝 WEBHOOK MODIFICADO')
            .setDescription(`Se detectó actividad de webhook en **${channel.name}**. Revisa el registro de auditoría de Discord para confirmar el ejecutor.`)
            .setTimestamp());
    });
}

module.exports = { configurarSistemasSeguridad };
