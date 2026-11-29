'use strict';

const { randomUUID } = require('node:crypto');
const {
  SlashCommandBuilder,
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  AttachmentBuilder
} = require('discord.js');
const defaultStore = require('./ticketStore');
const { normalizeEmbedColor } = require('../utils/embedBranding');

const MAX_CATEGORIES = 25;
const MAX_QUESTIONS = 5;
const OPEN_STATUSES = new Set(['open']);

const ticketCommand = new SlashCommandBuilder()
  .setName('ticket')
  .setDescription('Gestiona el ticket actual')
  .addSubcommand(s => s.setName('add').setDescription('Añade una persona al ticket')
    .addUserOption(o => o.setName('usuario').setDescription('Persona que podrá ver el ticket').setRequired(true)))
  .addSubcommand(s => s.setName('remove').setDescription('Retira a una persona del ticket')
    .addUserOption(o => o.setName('usuario').setDescription('Persona que dejará de ver el ticket').setRequired(true)))
  .addSubcommand(s => s.setName('close').setDescription('Cierra el ticket actual')
    .addStringOption(o => o.setName('razon').setDescription('Motivo del cierre').setMaxLength(300)))
  .addSubcommand(s => s.setName('claim').setDescription('Reclama el ticket actual'))
  .addSubcommand(s => s.setName('rename').setDescription('Cambia el nombre del ticket')
    .addStringOption(o => o.setName('nuevo_nombre').setDescription('Nuevo nombre del canal').setRequired(true).setMaxLength(90)));

const cleanText = (value, maxLength, fallback = '') => {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim().slice(0, maxLength) || fallback;
};

const safeChannelName = (value, fallback = 'ticket') => {
  const normalized = String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
  return normalized || fallback;
};

const validSnowflake = value => typeof value === 'string' && /^\d{15,22}$/.test(value);
const roleIdList = value => Array.isArray(value) ? [...new Set(value.filter(validSnowflake))].slice(0, 20) : [];

function safeHttpsUrl(value, label) {
  const raw = cleanText(value, 2048);
  if (!raw) return '';
  let parsed;
  try { parsed = new URL(raw); } catch { throw new Error(`${label}: URL no válida.`); }
  if (parsed.protocol !== 'https:') throw new Error(`${label}: solo se permiten enlaces HTTPS.`);
  return parsed.toString();
}

function validateEmoji(value) {
  const emoji = cleanText(value, 64);
  if (!emoji) return '';
  try {
    new ButtonBuilder().setCustomId('emoji-check').setLabel('x').setEmoji(emoji).toJSON();
    return emoji;
  } catch {
    throw new Error('Una categoría tiene un emoji no válido.');
  }
}

function roleMember(member, roleIds) {
  if (!member || !Array.isArray(roleIds)) return false;
  return roleIds.some(id => member.roles?.cache?.has(id));
}

function isStaff(member, ticket) {
  if (member?.permissions?.has(PermissionFlagsBits.Administrator)
    || member?.permissions?.has(PermissionFlagsBits.ManageChannels)
    || member?.permissions?.has(PermissionFlagsBits.ManageGuild)) return true;
  return roleMember(member, ticket.staff_role_ids);
}

function buildPanelEmbed(panel) {
  const embed = new EmbedBuilder()
    .setColor(Number.parseInt((panel.embed.color || '#D4AF37').replace('#', ''), 16))
    .setTitle(panel.embed.title || panel.name || 'Centro de soporte')
    .setDescription(panel.embed.description || 'Elige una categoría para abrir un ticket. Nuestro equipo te atenderá pronto.')
    .setTimestamp();
  if (panel.embed.footer) embed.setFooter({ text: panel.embed.footer });
  if (panel.embed.thumbnailUrl) embed.setThumbnail(panel.embed.thumbnailUrl);
  if (panel.embed.imageUrl) embed.setImage(panel.embed.imageUrl);
  return embed;
}

function panelComponents(panel) {
  if (panel.menuType === 'buttons') {
    const buttons = panel.categories.slice(0, 5).map(category => {
      const button = new ButtonBuilder()
        .setCustomId(`ticket:open:${panel.id}:${category.id}`)
        .setLabel(category.name.slice(0, 80))
        .setStyle(ButtonStyle.Secondary);
      if (category.emoji) {
        try { button.setEmoji(category.emoji); } catch {}
      }
      return button;
    });
    return buttons.length ? [new ActionRowBuilder().addComponents(buttons)] : [];
  }

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`ticket:select:${panel.id}`)
    .setPlaceholder('Selecciona el tipo de ayuda')
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(panel.categories.slice(0, MAX_CATEGORIES).map(category => ({
      label: category.name.slice(0, 100),
      value: category.id,
      description: (category.description || category.name).slice(0, 100),
      ...(category.emoji ? { emoji: category.emoji } : {})
    })));
  return [new ActionRowBuilder().addComponents(menu)];
}

function ticketEmbed(ticket, status = ticket.status) {
  const colors = { open: 0xD4AF37, closed: 0x64748B, archived: 0x475569, deleted: 0x334155 };
  const answers = Array.isArray(ticket.form_answers) ? ticket.form_answers : [];
  const embed = new EmbedBuilder()
    .setColor(colors[status] || colors.open)
    .setTitle(`Ticket · ${ticket.category_name}`)
    .setDescription([
      `**Estado:** ${status === 'open' ? 'Abierto' : status === 'closed' ? 'Cerrado' : 'Archivado'}`,
      `**Solicitante:** <@${ticket.user_id}>`,
      ticket.claimed_by ? `**Atendido por:** <@${ticket.claimed_by}>` : '**Atendido por:** Sin asignar',
      ticket.close_reason ? `**Motivo de cierre:** ${ticket.close_reason}` : ''
    ].filter(Boolean).join('\n'))
    .setFooter({ text: 'LegadoMC Network · Sistema de Tickets' })
    .setTimestamp(new Date(ticket.created_at));
  for (const answer of answers.slice(0, MAX_QUESTIONS)) {
    const name = cleanText(answer.question, 256, 'Respuesta');
    const value = cleanText(answer.answer, 1000, '—');
    embed.addFields({ name, value, inline: false });
  }
  return embed;
}

function actionComponents(ticket) {
  if (ticket.status === 'open') {
    return [new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`ticket:close:${ticket.id}`).setLabel('Cerrar').setEmoji('🔒').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(`ticket:claim:${ticket.id}`).setLabel('Reclamar').setEmoji('🙋').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`ticket:transcript:${ticket.id}`).setLabel('Transcripción').setEmoji('📄').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(`ticket:notify:${ticket.id}`).setLabel('Notificar').setEmoji('🔔').setStyle(ButtonStyle.Secondary)
    )];
  }

  const buttons = [
    new ButtonBuilder().setCustomId(`ticket:reopen:${ticket.id}`).setLabel('Reabrir').setEmoji('🔁').setStyle(ButtonStyle.Success),
    ...(ticket.status === 'closed' ? [
      new ButtonBuilder().setCustomId(`ticket:archive:${ticket.id}`).setLabel('Archivar').setEmoji('📦').setStyle(ButtonStyle.Secondary)
    ] : []),
    new ButtonBuilder().setCustomId(`ticket:delete:${ticket.id}`).setLabel('Eliminar').setEmoji('🗑️').setStyle(ButtonStyle.Danger)
  ];
  return [new ActionRowBuilder().addComponents(buttons)];
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const TRANSCRIPT_INCOMPLETE_NOTICE = 'No se pudo leer todo el historial de Discord. La transcripción puede omitir mensajes; el equipo debe revisar el historial disponible antes de utilizarla.';

function transcriptDocuments(ticket, messages, { incompleteReason = null } = {}) {
  const rows = messages.map(message => {
    const author = escapeHtml(message.author?.tag || message.author?.username || 'Usuario');
    const timestamp = escapeHtml(new Date(message.createdTimestamp).toLocaleString('es-VE', { timeZone: 'America/Caracas' }));
    const content = escapeHtml(message.content || '').replace(/\r?\n/g, '<br>');
    const attachments = [...(message.attachments?.values?.() || [])]
      .map(file => `<div class="attachment">Adjunto: ${escapeHtml(file.name || file.url)} — ${escapeHtml(file.url)}</div>`)
      .join('');
    return `<article><header><strong>${author}</strong><time>${timestamp}</time></header><p>${content || '<em>Sin texto</em>'}</p>${attachments}</article>`;
  });

  const status = incompleteReason
    ? `<aside class="warning"><strong>Transcripción INCOMPLETA.</strong> ${escapeHtml(incompleteReason)}</aside>`
    : '<p><strong>Estado:</strong> COMPLETA</p>';
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Transcripción ${escapeHtml(ticket.id)}</title><style>body{font:15px/1.55 system-ui,sans-serif;background:#101114;color:#e5e7eb;margin:0;padding:24px}.wrap{max-width:900px;margin:auto}.head{border-bottom:1px solid #373a42;padding-bottom:16px;margin-bottom:20px}h1{font-size:22px;margin:0 0 8px;color:#f0cf65}.meta{color:#9ca3af;font-size:13px}.warning{padding:14px;margin:16px 0;background:#422006;color:#fde68a;border:1px solid #b45309;border-radius:8px}article{padding:14px 0;border-bottom:1px solid #292c33}header{display:flex;gap:14px;justify-content:space-between}time,.attachment{font-size:12px;color:#9ca3af}p{margin:8px 0;white-space:normal;overflow-wrap:anywhere}.attachment{overflow-wrap:anywhere}</style></head><body><main class="wrap"><div class="head"><h1>Transcripción de ticket</h1><div class="meta">Ticket ${escapeHtml(ticket.id)} · ${escapeHtml(ticket.category_name)} · ${escapeHtml(ticket.user_name)} · ${escapeHtml(new Date(ticket.created_at).toLocaleString('es-VE'))}</div></div>${status}${rows.join('') || '<p>No hay mensajes en el canal.</p>'}</main></body></html>`;
  const text = [
    `Transcripción de ticket ${ticket.id}`,
    `Categoría: ${ticket.category_name}`,
    `Solicitante: ${ticket.user_name}`,
    `Creado: ${new Date(ticket.created_at).toISOString()}`,
    `Estado: ${incompleteReason ? 'INCOMPLETA' : 'COMPLETA'}`,
    ...(incompleteReason ? [`Aviso: ${incompleteReason}`] : []),
    '',
    ...messages.map(message => {
      const time = new Date(message.createdTimestamp).toISOString();
      const author = message.author?.tag || message.author?.username || 'Usuario';
      const attachments = [...(message.attachments?.values?.() || [])].map(file => `\nAdjunto: ${file.url}`).join('');
      return `[${time}] ${author}: ${message.content || ''}${attachments}`;
    })
  ].join('\n');
  return { html, text };
}

async function buildTranscript(ticket, channel) {
  const allMessages = [];
  let before;
  try {
    for (let page = 0; page < 100; page++) {
      const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
      if (!batch.size) break;
      allMessages.push(...batch.values());
      const oldest = [...batch.values()].reduce((a, b) => a.createdTimestamp < b.createdTimestamp ? a : b);
      if (!oldest || oldest.id === before || batch.size < 100) break;
      before = oldest.id;
    }
  } catch (cause) {
    const error = new Error('No se pudo recopilar el historial completo del canal.');
    error.cause = cause;
    error.messages = allMessages;
    throw error;
  }
  allMessages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
  return transcriptDocuments(ticket, allMessages);
}

function createTicketSystem({ client, store = defaultStore }) {
  const openingUsers = new Set();

  async function validatePanelInput(raw, guild, panelId) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('La configuración del panel no es válida.');
    const name = cleanText(raw.name, 80, 'Panel de soporte');
    const menuType = raw.menuType === 'buttons' ? 'buttons' : 'select';
    const maxOpenPerUser = Number(raw.maxOpenPerUser);
    if (!Number.isInteger(maxOpenPerUser) || maxOpenPerUser < 1 || maxOpenPerUser > 10) {
      throw new Error('El límite de tickets debe ser un número entero entre 1 y 10.');
    }

    const validateTextChannel = async (id, label) => {
      if (!id) return '';
      if (!validSnowflake(id)) throw new Error(`${label}: selecciona un canal válido.`);
      const channel = await guild.channels.fetch(id).catch(() => null);
      if (!channel || channel.guildId !== guild.id || !channel.isTextBased?.() || channel.isThread?.()) {
        throw new Error(`${label}: el canal no pertenece a este servidor o no es de texto.`);
      }
      return channel.id;
    };

    let categoryChannelId = '';
    if (raw.categoryChannelId) {
      if (!validSnowflake(raw.categoryChannelId)) throw new Error('La categoría de canales no es válida.');
      const categoryChannel = await guild.channels.fetch(raw.categoryChannelId).catch(() => null);
      if (!categoryChannel || categoryChannel.guildId !== guild.id || categoryChannel.type !== ChannelType.GuildCategory) {
        throw new Error('La categoría debe ser una categoría de canales de este servidor.');
      }
      categoryChannelId = categoryChannel.id;
    }

    const panelChannelId = await validateTextChannel(raw.channelId, 'Canal del panel');
    const logChannelId = await validateTextChannel(raw.logChannelId, 'Canal de registros');
    const validateRoles = async (ids, label) => {
      const unique = roleIdList(ids);
      for (const id of unique) {
        const role = await guild.roles.fetch(id).catch(() => null);
        if (!role || role.guild.id !== guild.id || role.id === guild.id) {
          throw new Error(`${label}: uno de los roles seleccionados no es válido.`);
        }
      }
      return unique;
    };

    const staffRoleIds = await validateRoles(raw.staffRoleIds, 'Roles de soporte');
    if (!Array.isArray(raw.categories) || raw.categories.length < 1 || raw.categories.length > MAX_CATEGORIES) {
      throw new Error(`Cada panel debe tener entre 1 y ${MAX_CATEGORIES} categorías (límite de Discord).`);
    }
    if (menuType === 'buttons' && raw.categories.length > 5) {
      throw new Error('Discord permite hasta 5 botones por panel. Usa el menú desplegable para más categorías.');
    }

    const usedIds = new Set();
    const categories = [];
    for (const [index, source] of raw.categories.entries()) {
      if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error('Una categoría no es válida.');
      const id = /^[a-zA-Z0-9_-]{1,40}$/.test(source.id || '') ? source.id : randomUUID().replace(/-/g, '').slice(0, 16);
      if (usedIds.has(id)) throw new Error('Hay categorías con identificadores duplicados.');
      usedIds.add(id);
      const categoryStaffRoleIds = await validateRoles(source.staffRoleIds, 'Roles de una categoría');
      const questionsInput = Array.isArray(source.questions) ? source.questions : [];
      if (questionsInput.length > MAX_QUESTIONS) throw new Error('Cada formulario admite hasta 5 preguntas por límite de Discord.');
      const questions = questionsInput.map((question, questionIndex) => {
        if (!question || typeof question !== 'object' || Array.isArray(question)) throw new Error('Una pregunta del formulario no es válida.');
        const style = question.style === 'short' ? 'short' : 'paragraph';
        const maxLength = Number(question.maxLength) || (style === 'short' ? 200 : 1000);
        return {
          label: cleanText(question.label, 45, `Pregunta ${questionIndex + 1}`),
          placeholder: cleanText(question.placeholder, 100),
          style,
          required: question.required !== false,
          maxLength: Math.min(style === 'short' ? 256 : 4000, Math.max(1, maxLength))
        };
      });
      categories.push({
        id,
        name: cleanText(source.name, 80, `Categoría ${index + 1}`),
        emoji: validateEmoji(source.emoji),
        description: cleanText(source.description, 100, 'Abre un ticket de esta categoría.'),
        staffRoleIds: categoryStaffRoleIds,
        prefix: safeChannelName(source.prefix, 'ticket').replace(/-?$/, '-'),
        questions
      });
    }

    const embedSource = raw.embed && typeof raw.embed === 'object' ? raw.embed : {};
    const color = normalizeEmbedColor(embedSource.color);
    const embed = {
      title: cleanText(embedSource.title, 256, name),
      description: cleanText(embedSource.description, 4000, 'Elige una categoría para abrir un ticket. Nuestro equipo te atenderá pronto.'),
      footer: cleanText(embedSource.footer, 2048),
      thumbnailUrl: safeHttpsUrl(embedSource.thumbnailUrl, 'Miniatura'),
      imageUrl: safeHttpsUrl(embedSource.imageUrl, 'Imagen'),
      color
    };

    const panel = {
      id: panelId,
      guildId: guild.id,
      name,
      channelId: panelChannelId,
      categoryChannelId,
      logChannelId,
      staffRoleIds,
      maxOpenPerUser,
      menuType,
      enabled: raw.enabled !== false,
      embed,
      categories
    };
    if (panelChannelId && (!categoryChannelId || !logChannelId)) {
      throw new Error('Al configurar el panel, selecciona también la categoría de tickets y el canal de registros.');
    }
    return panel;
  }

  function publishRequirements(panel) {
    if (!panel.channelId) throw new Error('Selecciona el canal donde publicar el panel.');
    if (!panel.categoryChannelId) throw new Error('Selecciona la categoría donde se crearán los tickets.');
    if (!panel.logChannelId) throw new Error('Selecciona el canal de registros.');
    if (!panel.categories.length) throw new Error('Añade al menos una categoría de tickets.');
    if (panel.categories.some(category => !panel.staffRoleIds.length && !category.staffRoleIds.length)) {
      throw new Error('Asigna al menos un rol de soporte general o por categoría.');
    }
  }

  async function publishPanel(guild, panel) {
    publishRequirements(panel);
    const channel = await guild.channels.fetch(panel.channelId).catch(() => null);
    if (!channel || channel.guildId !== guild.id || !channel.isTextBased?.() || channel.isThread?.()) {
      throw new Error('El canal del panel ya no está disponible.');
    }
    const payload = {
      embeds: [buildPanelEmbed(panel)],
      components: panelComponents(panel),
      allowedMentions: { parse: [] }
    };
    let message = panel.messageId ? await channel.messages.fetch(panel.messageId).catch(() => null) : null;
    if (message && message.guildId !== guild.id) message = null;
    if (message) await message.edit(payload);
    else message = await channel.send(payload);
    store.setPanelMessage(guild.id, panel.id, message.id);
    return message;
  }

  async function sendActivityLog(ticket, guild, title, actorId, details = '') {
    if (!ticket?.log_channel_id || !guild) return;
    const channel = await guild.channels.fetch(ticket.log_channel_id).catch(() => null);
    if (!channel || channel.guildId !== guild.id || !channel.isTextBased?.() || channel.isThread?.()) return;
    const embed = new EmbedBuilder()
      .setColor(0xD4AF37)
      .setTitle(cleanText(title, 256, 'Actividad de ticket'))
      .setDescription([
        `**Ticket:** <#${ticket.channel_id}>`,
        `**Categoría:** ${ticket.category_name}`,
        `**Solicitante:** <@${ticket.user_id}>`,
        actorId ? `**Acción de:** <@${actorId}>` : '',
        details ? `**Detalle:** ${cleanText(details, 900)}` : ''
      ].filter(Boolean).join('\n'))
      .setTimestamp();
    await channel.send({
      embeds: [embed],
      allowedMentions: { users: [ticket.user_id, ...(actorId ? [actorId] : [])], parse: [] }
    }).catch(() => {});
  }

  function registerDashboardRoutes(app, { requireAuth, requireSameOrigin }) {
    const guildAccess = (req, res, next) => {
      const { guildId } = req.params;
      if (!validSnowflake(guildId)) return res.status(400).json({ error: 'ID de servidor no válido.' });
      if (!req.session.guilds?.some(guild => guild.id === guildId)) {
        return res.status(403).json({ error: 'No tienes acceso a este servidor.' });
      }
      const guild = client.guilds.cache.get(guildId);
      if (!guild) return res.status(404).json({ error: 'El bot no está en este servidor.' });
      req.ticketGuild = guild;
      next();
    };

    app.get('/api/guilds/:guildId/tickets', requireAuth, guildAccess, (req, res) => {
      const guild = req.ticketGuild;
      const channels = [...guild.channels.cache.values()]
        .filter(channel => [ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type))
        .sort((a, b) => a.position - b.position)
        .map(channel => ({ id: channel.id, name: channel.name, type: channel.type }));
      const categories = [...guild.channels.cache.values()]
        .filter(channel => channel.type === ChannelType.GuildCategory)
        .sort((a, b) => a.position - b.position)
        .map(channel => ({ id: channel.id, name: channel.name }));
      const roles = [...guild.roles.cache.values()]
        .filter(role => role.id !== guild.id && !role.managed)
        .sort((a, b) => b.position - a.position)
        .map(role => ({ id: role.id, name: role.name, color: role.hexColor }));
      res.json({
        panels: store.listPanels(guild.id),
        channels,
        categories,
        roles,
        stats: store.getStats(guild.id),
        transcripts: store.listTranscripts(guild.id, 30)
      });
    });

    app.post('/api/guilds/:guildId/tickets/panels', requireAuth, requireSameOrigin, guildAccess, async (req, res) => {
      try {
        const panel = await validatePanelInput(req.body, req.ticketGuild, randomUUID());
        store.savePanel(panel);
        res.status(201).json({ success: true, panel: store.getPanel(req.ticketGuild.id, panel.id) });
      } catch (error) {
        res.status(400).json({ error: error.message || 'No se pudo guardar el panel.' });
      }
    });

    app.put('/api/guilds/:guildId/tickets/panels/:panelId', requireAuth, requireSameOrigin, guildAccess, async (req, res) => {
      const current = store.getPanel(req.ticketGuild.id, req.params.panelId);
      if (!current) return res.status(404).json({ error: 'No se encontró el panel.' });
      try {
        const panel = await validatePanelInput(req.body, req.ticketGuild, current.id);
        store.savePanel(panel);
        res.json({ success: true, panel: store.getPanel(req.ticketGuild.id, panel.id) });
      } catch (error) {
        res.status(400).json({ error: error.message || 'No se pudo guardar el panel.' });
      }
    });

    app.delete('/api/guilds/:guildId/tickets/panels/:panelId', requireAuth, requireSameOrigin, guildAccess, async (req, res) => {
      const panel = store.getPanel(req.ticketGuild.id, req.params.panelId);
      if (!panel) return res.status(404).json({ error: 'No se encontró el panel.' });
      if (panel.messageId && panel.channelId) {
        const channel = await req.ticketGuild.channels.fetch(panel.channelId).catch(() => null);
        const message = channel?.isTextBased?.() ? await channel.messages.fetch(panel.messageId).catch(() => null) : null;
        if (message?.guildId === req.ticketGuild.id) {
          try {
            await message.delete();
          } catch {
            await message.edit({
              content: 'Este panel de tickets fue retirado por la administración.',
              embeds: [],
              components: [],
              allowedMentions: { parse: [] }
            }).catch(() => {});
          }
        }
      }
      store.removePanel(req.ticketGuild.id, panel.id);
      res.json({ success: true });
    });

    app.post('/api/guilds/:guildId/tickets/panels/:panelId/publish', requireAuth, requireSameOrigin, guildAccess, async (req, res) => {
      const panel = store.getPanel(req.ticketGuild.id, req.params.panelId);
      if (!panel) return res.status(404).json({ error: 'No se encontró el panel.' });
      try {
        const message = await publishPanel(req.ticketGuild, panel);
        res.json({ success: true, messageId: message.id, channelId: message.channelId });
      } catch (error) {
        res.status(400).json({ error: error.message || 'No se pudo publicar el panel.' });
      }
    });

    app.get('/api/guilds/:guildId/tickets/transcripts/:ticketId/events', requireAuth, guildAccess, (req, res) => {
      const transcript = store.getTranscript(req.ticketGuild.id, req.params.ticketId);
      if (!transcript) return res.status(404).json({ error: 'No se encontró la transcripción.' });
      res.json(store.listEvents(req.ticketGuild.id, req.params.ticketId));
    });

    app.get('/api/guilds/:guildId/tickets/transcripts/:ticketId', requireAuth, guildAccess, (req, res) => {
      const transcript = store.getTranscript(req.ticketGuild.id, req.params.ticketId);
      if (!transcript) return res.status(404).json({ error: 'No se encontró la transcripción.' });
      res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'");
      res.type('html').send(transcript.transcript_html);
    });
  }

  async function fetchTicket(interaction, ticketId) {
    if (!interaction.guildId || !interaction.channelId) return null;
    const ticket = store.getTicketById(ticketId);
    if (!ticket || ticket.guild_id !== interaction.guildId || ticket.channel_id !== interaction.channelId) return null;
    return ticket;
  }

  async function fetchMember(guild, userId) {
    return guild.members.fetch(userId).catch(() => null);
  }

  async function showOpenModal(interaction, panelId, categoryId) {
    const guild = interaction.guild;
    if (!guild) return interaction.reply({ content: 'Los tickets solo se pueden abrir dentro de un servidor.', ephemeral: true });
    const panel = store.getPanel(guild.id, panelId);
    const category = panel?.categories?.find(item => item.id === categoryId);
    if (!panel?.enabled || !category) {
      return interaction.reply({ content: 'Este panel ya no está disponible. Pide al equipo que lo actualice.', ephemeral: true });
    }
    const questions = category.questions.length
      ? category.questions
      : [{ label: 'Describe tu solicitud', placeholder: 'Cuéntanos qué necesitas', style: 'paragraph', required: true, maxLength: 1000 }];
    const modal = new ModalBuilder()
      .setCustomId(`ticket:submit:${panel.id}:${category.id}`)
      .setTitle(`Ticket · ${category.name}`.slice(0, 45));
    modal.addComponents(questions.slice(0, MAX_QUESTIONS).map((question, index) => {
      const input = new TextInputBuilder()
        .setCustomId(`q${index}`)
        .setLabel(question.label.slice(0, 45))
        .setStyle(question.style === 'short' ? TextInputStyle.Short : TextInputStyle.Paragraph)
        .setRequired(question.required !== false)
        .setMaxLength(question.maxLength || (question.style === 'short' ? 200 : 1000));
      if (question.placeholder) input.setPlaceholder(question.placeholder.slice(0, 100));
      return new ActionRowBuilder().addComponents(input);
    }));
    return interaction.showModal(modal);
  }

  async function createTicketFromModal(interaction, panelId, categoryId) {
    const guild = interaction.guild;
    if (!guild) return interaction.reply({ content: 'Los tickets solo se pueden abrir dentro de un servidor.', ephemeral: true });
    const panel = store.getPanel(guild.id, panelId);
    const category = panel?.categories?.find(item => item.id === categoryId);
    if (!panel?.enabled || !category) {
      return interaction.reply({ content: 'La configuración de este panel cambió. Inténtalo de nuevo.', ephemeral: true });
    }

    const lockKey = `${guild.id}:${interaction.user.id}`;
    if (openingUsers.has(lockKey)) {
      return interaction.reply({ content: 'Ya estoy creando uno de tus tickets. Espera unos segundos.', ephemeral: true });
    }
    openingUsers.add(lockKey);
    await interaction.deferReply({ ephemeral: true });
    let createdChannel;
    let persistedTicketId;
    try {
      const count = store.countOpenTickets(guild.id, interaction.user.id);
      if (count >= panel.maxOpenPerUser) {
        return interaction.editReply(`Ya tienes ${count} ticket(s) abierto(s). Cierra uno antes de abrir otro.`);
      }

      const categoryChannel = await guild.channels.fetch(panel.categoryChannelId).catch(() => null);
      if (!categoryChannel || categoryChannel.guildId !== guild.id || categoryChannel.type !== ChannelType.GuildCategory) {
        return interaction.editReply('La categoría configurada ya no existe. Contacta con el equipo.');
      }
      const staffRoleIds = [...new Set([...panel.staffRoleIds, ...category.staffRoleIds])];
      if (!staffRoleIds.length) return interaction.editReply('Esta categoría no tiene roles de soporte configurados.');
      const validRoles = [];
      for (const id of staffRoleIds) {
        const role = await guild.roles.fetch(id).catch(() => null);
        if (role && role.guild.id === guild.id && role.id !== guild.id) validRoles.push(role.id);
      }
      if (!validRoles.length) return interaction.editReply('Los roles de soporte ya no existen. Contacta con el equipo.');

      const channelPrefix = safeChannelName(category.prefix, 'ticket-');
      const channelName = `${channelPrefix}${safeChannelName(interaction.user.username, 'usuario').slice(0, 52)}-${interaction.user.id.slice(-4)}`.slice(0, 100);
      const permissionOverwrites = [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: interaction.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks
          ]
        },
        ...validRoles.map(id => ({
          id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks
          ]
        })),
        ...(client.user?.id ? [{
          id: client.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.ManageMessages,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks
          ]
        }] : [])
      ];
      const ticketId = randomUUID();
      persistedTicketId = ticketId;
      createdChannel = await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        parent: categoryChannel.id,
        topic: `LegadoMC ticket ${ticketId}`,
        permissionOverwrites,
        reason: 'Apertura de ticket desde el panel web'
      });

      const answers = (category.questions.length ? category.questions : [
        { label: 'Describe tu solicitud', required: true }
      ]).slice(0, MAX_QUESTIONS).map((question, index) => ({
        question: question.label,
        answer: interaction.fields.getTextInputValue(`q${index}`).trim()
      })).filter(answer => answer.answer);

      let ticket = store.createTicket({
        id: ticketId,
        guild_id: guild.id,
        panel_id: panel.id,
        panel_name: panel.name,
        category_id: category.id,
        category_name: category.name,
        channel_id: createdChannel.id,
        user_id: interaction.user.id,
        user_name: interaction.user.tag || interaction.user.username,
        staff_role_ids: validRoles,
        log_channel_id: panel.logChannelId,
        form_answers: answers
      });
      const mentions = validRoles.map(id => `<@&${id}>`).join(' ');
      const actionMessage = await createdChannel.send({
        content: `${mentions} <@${interaction.user.id}>`,
        embeds: [ticketEmbed(ticket)],
        components: actionComponents(ticket),
        allowedMentions: { users: [interaction.user.id], roles: validRoles, parse: [] }
      });
      store.setActionMessage(ticket.id, actionMessage.id);
      ticket = store.getTicketById(ticket.id);
      await sendActivityLog(ticket, guild, 'Ticket abierto', interaction.user.id, category.name);
      await interaction.editReply(`✅ Ticket creado: <#${createdChannel.id}>`);
    } catch (error) {
      let channelRemoved = !createdChannel;
      if (createdChannel) {
        try {
          await createdChannel.delete('No se pudo completar el registro del ticket');
          channelRemoved = true;
        } catch {
          console.error('[TICKETS] No se pudo limpiar un canal de ticket incompleto.');
        }
      }
      if (persistedTicketId && channelRemoved) {
        try { store.markDeleted(persistedTicketId, interaction.user.id); } catch {}
      }
      console.error('[TICKETS] No se pudo crear un ticket.');
      await interaction.editReply('No se pudo crear el ticket. Inténtalo de nuevo o avisa al equipo.').catch(() => {});
    } finally {
      openingUsers.delete(lockKey);
    }
  }

  async function updateTicketActionMessage(ticket, channel) {
    const payload = {
      embeds: [ticketEmbed(ticket)],
      components: actionComponents(ticket),
      allowedMentions: { parse: [] }
    };
    const oldMessage = ticket.action_message_id
      ? await channel.messages.fetch(ticket.action_message_id).catch(() => null)
      : null;
    if (oldMessage) return oldMessage.edit(payload);
    const newMessage = await channel.send(payload);
    store.setActionMessage(ticket.id, newMessage.id);
    return newMessage;
  }

  async function closeTicket(ticket, channel, actorId, reason = '') {
    if (!ticket || ticket.status !== 'open') return null;
    await channel.permissionOverwrites.edit(ticket.user_id, { SendMessages: false, AddReactions: false });
    let docs;
    let transcriptComplete = true;
    try {
      docs = await buildTranscript(ticket, channel);
    } catch (error) {
      transcriptComplete = false;
      console.error('[TICKETS] No se pudo recopilar la transcripción completa.', {
        ticketId: ticket.id,
        error: error.cause?.message || error.message
      });
      docs = transcriptDocuments(ticket, error.messages || [], {
        incompleteReason: TRANSCRIPT_INCOMPLETE_NOTICE
      });
    }
    const closedRecord = store.closeTicket(ticket.id, actorId, cleanText(reason, 300), docs.html, docs.text);
    if (!closedRecord) return null;
    const closed = { ...closedRecord, transcript_complete: transcriptComplete };
    await updateTicketActionMessage(closed, channel).catch(() => {});

    let supportAlertSent = false;
    if (!transcriptComplete) {
      const supportRoleIds = Array.isArray(closed.staff_role_ids) ? closed.staff_role_ids : [];
      const supportMentions = supportRoleIds.map(roleId => `<@&${roleId}>`).join(' ');
      try {
        await channel.send({
          content: `${supportMentions ? `${supportMentions} ` : ''}⚠️ ${TRANSCRIPT_INCOMPLETE_NOTICE} Si el solicitante necesita recuperar mensajes, debe contactar al equipo de soporte.`,
          allowedMentions: { roles: supportRoleIds, parse: [] }
        });
        supportAlertSent = true;
      } catch {}
    }

    const logChannel = closed.log_channel_id
      ? await channel.guild.channels.fetch(closed.log_channel_id).catch(() => null)
      : null;
    if (logChannel?.guildId === closed.guild_id && logChannel.isTextBased?.() && !logChannel.isThread?.()) {
      const safeName = safeChannelName(`${closed.category_name}-${closed.id.slice(0, 8)}`, 'ticket-transcripcion');
      const htmlFile = new AttachmentBuilder(Buffer.from(docs.html, 'utf8'), { name: `${safeName}.html` });
      const textFile = new AttachmentBuilder(Buffer.from(docs.text, 'utf8'), { name: `${safeName}.txt` });
      await logChannel.send({
        content: `${transcriptComplete ? '' : `⚠️ Transcripción INCOMPLETA: ${TRANSCRIPT_INCOMPLETE_NOTICE}\n`}` +
          `Transcripción de **${closed.category_name}** · ticket de <@${closed.user_id}>`,
        embeds: [new EmbedBuilder()
          .setColor(0x64748B)
          .setTitle(transcriptComplete ? 'Ticket cerrado' : 'Ticket cerrado · transcripción INCOMPLETA')
          .setDescription(`**Canal:** <#${closed.channel_id}>\n**Solicitante:** <@${closed.user_id}>\n**Estado de transcripción:** ${transcriptComplete ? 'Completa' : 'INCOMPLETA — revisar el historial disponible'}${closed.close_reason ? `\n**Motivo:** ${closed.close_reason}` : ''}`)
          .setTimestamp()],
        files: [htmlFile, textFile],
        allowedMentions: { users: [closed.user_id], parse: [] }
      }).then(() => {
        if (!transcriptComplete) supportAlertSent = true;
      }).catch(() => {});
    }
    return { ...closed, support_alert_sent: supportAlertSent };
  }

  function transcriptWarning(closed) {
    if (closed?.transcript_complete !== false) return '';
    const alertStatus = closed.support_alert_sent
      ? 'Se dejó un aviso para el equipo de soporte.'
      : 'No se pudo enviar un aviso automático al equipo; notifícalo directamente.';
    return `\n⚠️ La transcripción está INCOMPLETA y conserva solo los mensajes recuperados. ${alertStatus} Si faltan mensajes, contacta al equipo de soporte para que revise el historial.`;
  }

  function closeReply(closed) {
    if (!closed) return 'No se pudo cerrar el ticket.';
    if (closed.transcript_complete) return '🔒 Ticket cerrado y transcripción guardada.';
    return `🔒 Ticket cerrado. Se guardó una transcripción INCOMPLETA.${transcriptWarning(closed)}`;
  }

  async function handleTicketCommand(interaction) {
    const guild = interaction.guild;
    if (!guild || !interaction.channel) {
      return interaction.reply({ content: 'Este comando solo funciona dentro de un ticket del servidor.', ephemeral: true });
    }
    const ticket = store.getTicketByChannel(interaction.channelId);
    if (!ticket || ticket.guild_id !== guild.id) {
      return interaction.reply({ content: 'Este canal no está registrado como ticket.', ephemeral: true });
    }
    const subcommand = interaction.options.getSubcommand();
    const member = await fetchMember(guild, interaction.user.id);
    const staff = isStaff(member, ticket);
    if (!staff && !(subcommand === 'close' && interaction.user.id === ticket.user_id)) {
      return interaction.reply({ content: 'Solo el equipo de soporte puede gestionar este ticket.', ephemeral: true });
    }

    if (subcommand === 'claim') {
      if (!OPEN_STATUSES.has(ticket.status)) return interaction.reply({ content: 'El ticket ya está cerrado.', ephemeral: true });
      const result = store.claimTicket(ticket.id, interaction.user.id);
      if (!result.success) return interaction.reply({ content: 'Este ticket ya fue reclamado por otra persona.', ephemeral: true });
      const name = `atendido-${safeChannelName(member?.user?.username || interaction.user.username, 'staff')}`.slice(0, 100);
      await interaction.channel.setName(name).catch(() => {});
      await updateTicketActionMessage(result.ticket, interaction.channel);
      await sendActivityLog(result.ticket, guild, 'Ticket reclamado', interaction.user.id);
      return interaction.reply({ content: '🙋 Ticket asignado a tu nombre.', ephemeral: true });
    }

    if (subcommand === 'close') {
      if (ticket.status !== 'open') return interaction.reply({ content: 'El ticket ya está cerrado.', ephemeral: true });
      await interaction.deferReply({ ephemeral: true });
      const closed = await closeTicket(ticket, interaction.channel, interaction.user.id, interaction.options.getString('razon') || '');
      return interaction.editReply(closeReply(closed));
    }

    if (subcommand === 'rename') {
      if (ticket.status !== 'open') return interaction.reply({ content: 'Solo se pueden renombrar tickets abiertos.', ephemeral: true });
      const name = safeChannelName(interaction.options.getString('nuevo_nombre'), '');
      if (!name) return interaction.reply({ content: 'Escribe un nombre válido para el canal.', ephemeral: true });
      await interaction.channel.setName(name.slice(0, 100));
      store.recordEvent(ticket.id, guild.id, interaction.user.id, 'renamed', name);
      await sendActivityLog(ticket, guild, 'Ticket renombrado', interaction.user.id, name);
      return interaction.reply({ content: `✏️ Canal renombrado a **${name}**.`, ephemeral: true });
    }

    if (subcommand === 'add') {
      const target = interaction.options.getUser('usuario', true);
      const targetMember = await fetchMember(guild, target.id);
      if (!targetMember) return interaction.reply({ content: 'Ese usuario ya no está en el servidor.', ephemeral: true });
      await interaction.channel.permissionOverwrites.edit(target.id, {
        ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true
      });
      store.recordEvent(ticket.id, guild.id, interaction.user.id, 'user_added', target.id);
      await sendActivityLog(ticket, guild, 'Acceso añadido', interaction.user.id, target.id);
      return interaction.reply({ content: `✅ <@${target.id}> ya puede ver y responder en este ticket.`, ephemeral: true });
    }

    if (subcommand === 'remove') {
      const target = interaction.options.getUser('usuario', true);
      if (target.id === ticket.user_id) {
        return interaction.reply({ content: 'No se puede retirar al creador del ticket.', ephemeral: true });
      }
      await interaction.channel.permissionOverwrites.delete(target.id).catch(() => {});
      store.recordEvent(ticket.id, guild.id, interaction.user.id, 'user_removed', target.id);
      await sendActivityLog(ticket, guild, 'Acceso retirado', interaction.user.id, target.id);
      return interaction.reply({ content: `✅ Se retiró el acceso de <@${target.id}>.`, ephemeral: true });
    }
  }

  async function handleTicketButton(interaction, action, ticketId) {
    const ticket = await fetchTicket(interaction, ticketId);
    if (!ticket) return interaction.reply({ content: 'Este ticket ya no está disponible.', ephemeral: true });
    const member = await fetchMember(interaction.guild, interaction.user.id);
    const staff = isStaff(member, ticket);
    const isOwner = interaction.user.id === ticket.user_id;
    const channel = interaction.channel;

    if (action === 'close') {
      if (!staff && !isOwner) return interaction.reply({ content: 'No tienes acceso para cerrar este ticket.', ephemeral: true });
      if (ticket.status !== 'open') return interaction.reply({ content: 'El ticket ya está cerrado.', ephemeral: true });
      return interaction.reply({
        content: '¿Confirmas que quieres cerrar este ticket y guardar la transcripción? Se te avisará si no se puede leer todo el historial.',
        components: [new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`ticket:confirmclose:${ticket.id}`).setLabel('Confirmar cierre').setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId(`ticket:cancelclose:${ticket.id}`).setLabel('Cancelar').setStyle(ButtonStyle.Secondary)
        )],
        ephemeral: true
      });
    }

    if (action === 'cancelclose') {
      return interaction.update({ content: 'Cierre cancelado.', components: [] });
    }

    if (action === 'confirmclose') {
      if (!staff && !isOwner) return interaction.reply({ content: 'No tienes acceso para cerrar este ticket.', ephemeral: true });
      await interaction.deferUpdate();
      const closed = await closeTicket(ticket, channel, interaction.user.id);
      return interaction.followUp({ content: closed ? closeReply(closed) : 'El ticket ya estaba cerrado.', ephemeral: true });
    }

    if (action === 'claim') {
      if (!staff) return interaction.reply({ content: 'Solo el equipo de soporte puede reclamar tickets.', ephemeral: true });
      if (ticket.status !== 'open') return interaction.reply({ content: 'El ticket ya está cerrado.', ephemeral: true });
      const result = store.claimTicket(ticket.id, interaction.user.id);
      if (!result.success) return interaction.reply({ content: 'Este ticket ya fue reclamado por otra persona.', ephemeral: true });
      const name = `atendido-${safeChannelName(member?.user?.username || interaction.user.username, 'staff')}`.slice(0, 100);
      await channel.setName(name).catch(() => {});
      await updateTicketActionMessage(result.ticket, channel);
      await sendActivityLog(result.ticket, interaction.guild, 'Ticket reclamado', interaction.user.id);
      return interaction.reply({ content: '🙋 Ticket reclamado. Se actualizó su asignación.', ephemeral: true });
    }

    if (action === 'transcript') {
      if (!staff && !isOwner) return interaction.reply({ content: 'No tienes acceso a esta transcripción.', ephemeral: true });
      await interaction.deferReply({ ephemeral: true });
      const docs = await buildTranscript(ticket, channel);
      const name = safeChannelName(`transcripcion-${ticket.id.slice(0, 8)}`, 'transcripcion');
      return interaction.editReply({
        content: 'Transcripción actual del ticket:',
        files: [
          new AttachmentBuilder(Buffer.from(docs.html, 'utf8'), { name: `${name}.html` }),
          new AttachmentBuilder(Buffer.from(docs.text, 'utf8'), { name: `${name}.txt` })
        ]
      });
    }

    if (action === 'notify') {
      if (!staff) return interaction.reply({ content: 'Solo el equipo de soporte puede notificar al solicitante.', ephemeral: true });
      const recipient = await client.users.fetch(ticket.user_id).catch(() => null);
      if (!recipient) return interaction.reply({ content: 'No pude localizar al solicitante.', ephemeral: true });
      try {
        await recipient.send(`🔔 El equipo de soporte tiene una actualización sobre tu ticket **${ticket.category_name}** en **${interaction.guild.name}**: <#${channel.id}>`);
        store.recordEvent(ticket.id, interaction.guildId, interaction.user.id, 'notified', null);
        await sendActivityLog(ticket, interaction.guild, 'Solicitante notificado', interaction.user.id);
        return interaction.reply({ content: '✅ Se envió una notificación privada al solicitante.', ephemeral: true });
      } catch {
        return interaction.reply({ content: 'No se pudo enviar el mensaje privado; probablemente tiene los DM cerrados.', ephemeral: true });
      }
    }

    if (action === 'reopen') {
      if (!staff) return interaction.reply({ content: 'Solo el equipo de soporte puede reabrir tickets.', ephemeral: true });
      const reopened = store.reopenTicket(ticket.id, interaction.user.id);
      if (!reopened) return interaction.reply({ content: 'El ticket no se puede reabrir.', ephemeral: true });
      await channel.permissionOverwrites.edit(ticket.user_id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true });
      const originalName = `ticket-${safeChannelName(ticket.user_name, 'usuario').slice(0, 55)}-${ticket.user_id.slice(-4)}`.slice(0, 100);
      await channel.setName(originalName).catch(() => {});
      await updateTicketActionMessage(reopened, channel);
      await sendActivityLog(reopened, interaction.guild, 'Ticket reabierto', interaction.user.id);
      return interaction.reply({ content: '🔁 Ticket reabierto.', ephemeral: true });
    }

    if (action === 'archive') {
      if (!staff) return interaction.reply({ content: 'Solo el equipo de soporte puede archivar tickets.', ephemeral: true });
      let ticketToArchive = ticket;
      if (ticket.status === 'open') {
        const closed = await closeTicket(ticket, channel, interaction.user.id, 'Archivado por el equipo de soporte');
        if (!closed) return interaction.reply({ content: 'No se pudo cerrar el ticket antes de archivarlo.', ephemeral: true });
        ticketToArchive = closed;
      }
      await channel.permissionOverwrites.edit(ticket.user_id, { SendMessages: false, AddReactions: false }).catch(() => {});
      const archived = store.archiveTicket(ticketToArchive.id, interaction.user.id);
      if (!archived) return interaction.reply({ content: 'El ticket no se puede archivar.', ephemeral: true });
      await updateTicketActionMessage(archived, channel);
      await sendActivityLog(archived, interaction.guild, 'Ticket archivado', interaction.user.id);
      return interaction.reply({
        content: `📦 Ticket archivado. La transcripción se conserva en el panel.${transcriptWarning(ticketToArchive)}`,
        ephemeral: true
      });
    }

    if (action === 'delete') {
      if (!staff) return interaction.reply({ content: 'Solo el equipo de soporte puede eliminar tickets.', ephemeral: true });
      return interaction.reply({
        content: 'Esta acción eliminará el canal en 5 segundos; la transcripción guardada se conservará. ¿Continuar?',
        components: [new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`ticket:confirmdelete:${ticket.id}`).setLabel('Eliminar en 5 s').setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId(`ticket:canceldelete:${ticket.id}`).setLabel('Cancelar').setStyle(ButtonStyle.Secondary)
        )],
        ephemeral: true
      });
    }

    if (action === 'canceldelete') {
      return interaction.update({ content: 'Eliminación cancelada.', components: [] });
    }

    if (action === 'confirmdelete') {
      if (!staff) return interaction.reply({ content: 'Solo el equipo de soporte puede eliminar tickets.', ephemeral: true });
      await interaction.deferUpdate();
      let closedDuringDelete = null;
      if (ticket.status === 'open') {
        closedDuringDelete = await closeTicket(ticket, channel, interaction.user.id, 'Eliminado por el equipo de soporte');
        if (!closedDuringDelete) return interaction.editReply({ content: 'No se pudo guardar la transcripción; el canal no fue eliminado.', components: [] });
      }
      for (let seconds = 5; seconds > 0; seconds--) {
        await interaction.editReply({ content: `El canal se eliminará en ${seconds}…`, components: [] });
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      await sendActivityLog(ticket, interaction.guild, 'Ticket eliminado', interaction.user.id);
      await channel.delete('Ticket eliminado por el equipo de soporte');
      await store.markDeleted(ticket.id, interaction.user.id);
      const transcriptStatus = closedDuringDelete?.transcript_complete === false
        ? '⚠️ La transcripción INCOMPLETA sigue disponible en el panel.'
        : 'La transcripción sigue disponible en el panel.';
      return interaction.editReply({
        content: `🗑️ Canal eliminado. ${transcriptStatus}${transcriptWarning(closedDuringDelete)}`,
        components: []
      });
    }
    return interaction.reply({ content: 'Acción de ticket no reconocida.', ephemeral: true });
  }

  async function handleInteraction(interaction) {
    if (interaction.isChatInputCommand() && interaction.commandName === 'ticket') {
      await handleTicketCommand(interaction);
      return true;
    }
    if (!interaction.customId?.startsWith('ticket:')) return false;

    const [namespace, action, id, extra] = interaction.customId.split(':');
    if (namespace !== 'ticket') return false;

    if (interaction.isStringSelectMenu() && action === 'select') {
      await showOpenModal(interaction, id, interaction.values?.[0]);
      return true;
    }
    if (interaction.isButton() && action === 'open') {
      await showOpenModal(interaction, id, extra);
      return true;
    }
    if (interaction.isModalSubmit() && action === 'submit') {
      await createTicketFromModal(interaction, id, extra);
      return true;
    }
    if (interaction.isButton()) {
      await handleTicketButton(interaction, action, id);
      return true;
    }
    return false;
  }

  async function handleMessage(message) {
    if (!message.guild || message.author?.bot) return;
    const ticket = store.getTicketByChannel(message.channelId);
    if (!ticket || ticket.guild_id !== message.guild.id || ticket.status !== 'open') return;
    if (message.author.id === ticket.user_id) return;
    const member = message.member || await fetchMember(message.guild, message.author.id);
    if (member && isStaff(member, ticket)) {
      if (store.markFirstResponse(ticket.id, message.author.id, message.createdTimestamp || Date.now())) {
        await sendActivityLog(ticket, message.guild, 'Primera respuesta del equipo', message.author.id);
      }
    }
  }

  return {
    command: ticketCommand.toJSON(),
    registerDashboardRoutes,
    handleInteraction,
    handleMessage
  };
}

module.exports = { createTicketSystem };
