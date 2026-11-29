'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, test } = require('node:test');
const { ChannelType, PermissionFlagsBits } = require('discord.js');

const testDataDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tickets-test-'));
process.env.TICKET_STORE_PATH = path.join(testDataDirectory, 'tickets.sqlite');

const store = require('../tickets/ticketStore');
const { createTicketSystem } = require('../tickets/ticketSystem');

after(() => {
  fs.rmSync(testDataDirectory, { recursive: true, force: true });
});

const IDs = {
  guild: '100000000000000001',
  category: '100000000000000002',
  supportRole: '100000000000000003',
  owner: '100000000000000004',
  support: '100000000000000005',
  outsider: '100000000000000006',
  invited: '100000000000000007',
  bot: '100000000000000008',
  logChannel: '100000000000000009'
};

function member(userId, roles = []) {
  return {
    user: { id: userId, username: `user-${userId.slice(-3)}` },
    permissions: { has: () => false },
    roles: { cache: new Set(roles) }
  };
}

function makeChannel(id, guildId) {
  const actionMessages = new Map();
  let nextMessageId = 1;
  const channel = {
    id,
    guildId,
    name: 'ticket-test',
    historyMessages: [],
    permissionEdits: [],
    permissionDeletes: [],
    sent: [],
    deleted: false,
    permissionOverwrites: {
      edit: async (targetId, permissions) => channel.permissionEdits.push([targetId, permissions]),
      delete: async targetId => channel.permissionDeletes.push(targetId)
    },
    messages: {
      fetch: async query => {
        if (typeof query === 'string') return actionMessages.get(query) || null;
        return new Map(channel.historyMessages.map((message, index) => [message.id || `history-${index}`, message]));
      }
    },
    send: async payload => {
      channel.sent.push(payload);
      const message = {
        id: `action-${nextMessageId++}`,
        payload,
        edit: async updatedPayload => {
          message.payload = updatedPayload;
          return message;
        }
      };
      actionMessages.set(message.id, message);
      return message;
    },
    setName: async name => { channel.name = name; },
    delete: async () => { channel.deleted = true; }
  };
  return channel;
}

function setupGuild({ guildId, withLogChannel = false } = {}) {
  const actualGuildId = guildId || `1000000000000000${Math.floor(Math.random() * 9) + 1}`;
  const logs = [];
  const logChannel = withLogChannel ? {
    id: IDs.logChannel,
    guildId: actualGuildId,
    isTextBased: () => true,
    isThread: () => false,
    send: async payload => logs.push(payload)
  } : null;
  const members = new Map([
    [IDs.owner, member(IDs.owner)],
    [IDs.support, member(IDs.support, [IDs.supportRole])],
    [IDs.outsider, member(IDs.outsider)],
    [IDs.invited, member(IDs.invited)]
  ]);
  const guild = {
    id: actualGuildId,
    name: 'Test server',
    roles: {
      everyone: { id: actualGuildId },
      fetch: async roleId => roleId === IDs.supportRole
        ? { id: roleId, guild: { id: actualGuildId } }
        : null
    },
    members: {
      fetch: async userId => {
        const found = members.get(userId);
        if (!found) throw new Error('Member not found');
        return found;
      }
    },
    channels: {
      created: [],
      fetch: async channelId => {
        if (channelId === IDs.category) {
          return { id: channelId, guildId: actualGuildId, type: ChannelType.GuildCategory };
        }
        if (logChannel && channelId === logChannel.id) return logChannel;
        return guild.channels.created.find(channel => channel.id === channelId) || null;
      },
      create: async options => {
        guild.channels.createOptions = options;
        const channel = makeChannel(`20000000000000000${guild.channels.created.length + 1}`, actualGuildId);
        channel.guild = guild;
        guild.channels.created.push(channel);
        return channel;
      }
    }
  };
  return { guild, members, logs, logChannel };
}

function client() {
  return { user: { id: IDs.bot } };
}

function makeModalInteraction(guild, userId) {
  const replies = [];
  return {
    interaction: {
      customId: 'ticket:submit:panel-main:general',
      guild,
      guildId: guild.id,
      user: { id: userId, username: 'owner', tag: 'owner#0001' },
      fields: { getTextInputValue: () => 'Necesito ayuda' },
      isChatInputCommand: () => false,
      isStringSelectMenu: () => false,
      isButton: () => false,
      isModalSubmit: () => true,
      deferReply: async () => {},
      editReply: async response => replies.push(response),
      reply: async response => replies.push(response)
    },
    replies
  };
}

function makeButtonInteraction({ guild, channel, action, ticketId, userId }) {
  const replies = [];
  const interaction = {
    customId: `ticket:${action}:${ticketId}`,
    guild,
    guildId: guild.id,
    channel,
    channelId: channel.id,
    user: { id: userId, username: `user-${userId.slice(-3)}` },
    isChatInputCommand: () => false,
    isStringSelectMenu: () => false,
    isButton: () => true,
    isModalSubmit: () => false,
    reply: async response => replies.push(response),
    update: async response => replies.push(response),
    deferUpdate: async () => {},
    followUp: async response => replies.push(response),
    deferReply: async () => {},
    editReply: async response => replies.push(response)
  };
  return { interaction, replies };
}

function makeCommandInteraction({ guild, channel, subcommand, userId, targetId }) {
  const replies = [];
  const interaction = {
    commandName: 'ticket',
    guild,
    guildId: guild.id,
    channel,
    channelId: channel.id,
    user: { id: userId, username: `user-${userId.slice(-3)}` },
    options: {
      getSubcommand: () => subcommand,
      getUser: () => ({ id: targetId }),
      getString: () => ''
    },
    isChatInputCommand: () => true,
    isStringSelectMenu: () => false,
    isButton: () => false,
    isModalSubmit: () => false,
    reply: async response => replies.push(response),
    deferReply: async () => {},
    editReply: async response => replies.push(response)
  };
  return { interaction, replies };
}

function ticketRecord({ id, guildId, channelId, userId = IDs.owner, logChannelId = null }) {
  return {
    id,
    guild_id: guildId,
    panel_id: 'panel-main',
    panel_name: 'Ayuda',
    category_id: 'general',
    category_name: 'General',
    channel_id: channelId,
    user_id: userId,
    user_name: 'owner#0001',
    staff_role_ids: [IDs.supportRole],
    log_channel_id: logChannelId,
    form_answers: []
  };
}

test('limita tickets abiertos y crea permisos privados para creador, soporte y bot', async () => {
  const { guild } = setupGuild({ guildId: IDs.guild });
  const system = createTicketSystem({ client: client(), store });
  store.savePanel({
    id: 'panel-main',
    guildId: guild.id,
    name: 'Ayuda',
    enabled: true,
    categoryChannelId: IDs.category,
    channelId: null,
    logChannelId: null,
    staffRoleIds: [IDs.supportRole],
    maxOpenPerUser: 1,
    categories: [{
      id: 'general',
      name: 'General',
      prefix: 'ticket-',
      staffRoleIds: [],
      questions: [{ label: 'Describe el problema', required: true }]
    }]
  });

  const first = makeModalInteraction(guild, IDs.owner);
  await system.handleInteraction(first.interaction);
  assert.match(String(first.replies.at(-1)), /Ticket creado/);
  assert.equal(guild.channels.created.length, 1);

  const overwrites = guild.channels.createOptions.permissionOverwrites;
  const everyone = overwrites.find(entry => entry.id === guild.id);
  const creator = overwrites.find(entry => entry.id === IDs.owner);
  const support = overwrites.find(entry => entry.id === IDs.supportRole);
  const bot = overwrites.find(entry => entry.id === IDs.bot);
  assert.ok(everyone.deny.includes(PermissionFlagsBits.ViewChannel));
  for (const permission of [
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.ReadMessageHistory
  ]) {
    assert.ok(creator.allow.includes(permission));
    assert.ok(support.allow.includes(permission));
    assert.ok(bot.allow.includes(permission));
  }
  assert.ok(bot.allow.includes(PermissionFlagsBits.ManageChannels));
  assert.ok(bot.allow.includes(PermissionFlagsBits.ManageMessages));

  const second = makeModalInteraction(guild, IDs.owner);
  await system.handleInteraction(second.interaction);
  assert.match(String(second.replies.at(-1)), /Ya tienes 1 ticket/);
  assert.equal(guild.channels.created.length, 1, 'no debe crear otro canal al alcanzar el límite');
});

test('claim, add/remove, cierre, reapertura y eliminación respetan permisos y conservan la transcripción', async () => {
  const { guild, logs } = setupGuild({ guildId: '300000000000000001', withLogChannel: true });
  const channel = makeChannel('300000000000000002', guild.id);
  channel.guild = guild;
  guild.channels.created.push(channel);
  const ticketId = 'ticket-permissions';
  store.createTicket(ticketRecord({
    id: ticketId,
    guildId: guild.id,
    channelId: channel.id,
    logChannelId: IDs.logChannel
  }));
  const system = createTicketSystem({ client: client(), store });

  const outsiderClaim = makeButtonInteraction({
    guild, channel, action: 'claim', ticketId, userId: IDs.outsider
  });
  await system.handleInteraction(outsiderClaim.interaction);
  assert.match(outsiderClaim.replies[0].content, /Solo el equipo de soporte/);
  assert.equal(store.getTicketById(ticketId).claimed_by, null);

  const outsiderClose = makeButtonInteraction({
    guild, channel, action: 'close', ticketId, userId: IDs.outsider
  });
  await system.handleInteraction(outsiderClose.interaction);
  assert.match(outsiderClose.replies[0].content, /No tienes acceso/);

  for (const subcommand of ['add', 'remove']) {
    const denied = makeCommandInteraction({
      guild, channel, subcommand, userId: IDs.outsider, targetId: IDs.invited
    });
    await system.handleInteraction(denied.interaction);
    assert.match(denied.replies[0].content, /Solo el equipo de soporte/);
  }
  assert.deepEqual(channel.permissionEdits, []);
  assert.deepEqual(channel.permissionDeletes, []);

  const staffClaim = makeButtonInteraction({
    guild, channel, action: 'claim', ticketId, userId: IDs.support
  });
  await system.handleInteraction(staffClaim.interaction);
  assert.equal(store.getTicketById(ticketId).claimed_by, IDs.support);

  const staffAdd = makeCommandInteraction({
    guild, channel, subcommand: 'add', userId: IDs.support, targetId: IDs.invited
  });
  await system.handleInteraction(staffAdd.interaction);
  assert.equal(channel.permissionEdits.at(-1)[0], IDs.invited);
  assert.equal(channel.permissionEdits.at(-1)[1].ViewChannel, true);

  const staffRemove = makeCommandInteraction({
    guild, channel, subcommand: 'remove', userId: IDs.support, targetId: IDs.invited
  });
  await system.handleInteraction(staffRemove.interaction);
  assert.equal(channel.permissionDeletes.at(-1), IDs.invited);

  const removeOwner = makeCommandInteraction({
    guild, channel, subcommand: 'remove', userId: IDs.support, targetId: IDs.owner
  });
  await system.handleInteraction(removeOwner.interaction);
  assert.match(removeOwner.replies[0].content, /No se puede retirar al creador/);
  assert.ok(!channel.permissionDeletes.includes(IDs.owner));

  channel.historyMessages = [{
    id: 'message-original',
    createdTimestamp: Date.UTC(2026, 9, 21),
    author: { tag: 'support#0001' },
    content: 'Primera transcripción',
    attachments: new Map()
  }];
  const ownerClosePrompt = makeButtonInteraction({
    guild, channel, action: 'close', ticketId, userId: IDs.owner
  });
  await system.handleInteraction(ownerClosePrompt.interaction);
  assert.match(ownerClosePrompt.replies[0].content, /Confirmas que quieres cerrar/);

  const ownerConfirmClose = makeButtonInteraction({
    guild, channel, action: 'confirmclose', ticketId, userId: IDs.owner
  });
  await system.handleInteraction(ownerConfirmClose.interaction);
  const closedTranscript = store.getTranscript(guild.id, ticketId);
  assert.ok(closedTranscript.transcript_html.includes('Primera transcripción'));
  assert.ok(closedTranscript.transcript_text.includes('Primera transcripción'));
  const transcriptLog = logs.find(payload => Array.isArray(payload.files));
  assert.ok(transcriptLog, 'el cierre debe enviar una transcripción al canal de registros');
  assert.deepEqual(
    transcriptLog.files.map(file => path.extname(file.name)).sort(),
    ['.html', '.txt']
  );

  const reopen = makeButtonInteraction({
    guild, channel, action: 'reopen', ticketId, userId: IDs.support
  });
  await system.handleInteraction(reopen.interaction);
  assert.equal(store.getTranscript(guild.id, ticketId), undefined);
  assert.equal(store.listTranscripts(guild.id).some(item => item.id === ticketId), false);

  channel.historyMessages = [{
    id: 'message-current',
    createdTimestamp: Date.UTC(2026, 9, 22),
    author: { tag: 'owner#0001' },
    content: 'Transcripción actualizada',
    attachments: new Map()
  }];
  const ownerCloseAgain = makeCommandInteraction({
    guild, channel, subcommand: 'close', userId: IDs.owner
  });
  await system.handleInteraction(ownerCloseAgain.interaction);
  const latestTranscript = store.getTranscript(guild.id, ticketId);
  assert.ok(latestTranscript.transcript_html.includes('Transcripción actualizada'));
  assert.ok(latestTranscript.transcript_text.includes('Transcripción actualizada'));
  assert.ok(!latestTranscript.transcript_text.includes('Primera transcripción'));

  store.markDeleted(ticketId, IDs.support);
  const deletedTranscript = store.getTranscript(guild.id, ticketId);
  assert.equal(deletedTranscript.status, 'deleted');
  assert.equal(deletedTranscript.transcript_html, latestTranscript.transcript_html);
  assert.equal(deletedTranscript.transcript_text, latestTranscript.transcript_text);
});

test('marca incompleta la transcripción y avisa cuando Discord falla al leer el historial', async () => {
  const { guild, logs } = setupGuild({ guildId: '400000000000000001', withLogChannel: true });
  const channel = makeChannel('400000000000000002', guild.id);
  channel.guild = guild;
  guild.channels.created.push(channel);
  const ticketId = 'ticket-history-failure';
  store.createTicket(ticketRecord({
    id: ticketId,
    guildId: guild.id,
    channelId: channel.id,
    logChannelId: IDs.logChannel
  }));

  let historyFetches = 0;
  channel.messages.fetch = async () => {
    historyFetches += 1;
    if (historyFetches > 1) throw new Error('Discord API unavailable');
    return new Map(Array.from({ length: 100 }, (_, index) => {
      const messageId = `partial-${index}`;
      return [messageId, {
        id: messageId,
        createdTimestamp: Date.UTC(2026, 9, 21) + index * 1000,
        author: { tag: 'support#0001' },
        content: `Mensaje recuperado ${index}`,
        attachments: new Map()
      }];
    }));
  };

  const system = createTicketSystem({ client: client(), store });
  const close = makeCommandInteraction({
    guild,
    channel,
    subcommand: 'close',
    userId: IDs.owner
  });
  await system.handleInteraction(close.interaction);

  const transcript = store.getTranscript(guild.id, ticketId);
  assert.equal(historyFetches, 2, 'debe intentar leer la página siguiente antes de detectar el error');
  assert.equal(transcript.status, 'closed');
  assert.match(transcript.transcript_text, /Estado: INCOMPLETA/);
  assert.match(transcript.transcript_text, /No se pudo leer todo el historial de Discord/);
  assert.match(transcript.transcript_text, /Mensaje recuperado 0/);
  assert.doesNotMatch(transcript.transcript_text, /Estado: COMPLETA(?:\n|$)/);
  assert.match(transcript.transcript_html, /Transcripción INCOMPLETA/);

  const reply = String(close.replies.at(-1));
  assert.match(reply, /INCOMPLETA/);
  assert.match(reply, /aviso para el equipo de soporte/);
  const channelAlert = channel.sent.find(payload => /No se pudo leer todo el historial de Discord/.test(payload.content));
  assert.ok(channelAlert, 'el aviso debe quedar visible en el canal del ticket');
  assert.deepEqual(channelAlert.allowedMentions.roles, [IDs.supportRole]);

  const transcriptLog = logs.find(payload => Array.isArray(payload.files));
  assert.ok(transcriptLog, 'el equipo debe recibir los archivos de la transcripción');
  assert.match(transcriptLog.content, /Transcripción INCOMPLETA/);
  assert.match(transcriptLog.embeds[0].data.title, /INCOMPLETA/);
});
