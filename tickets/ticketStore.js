'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const dataDirectory = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDirectory, { recursive: true });

const db = new DatabaseSync(process.env.TICKET_STORE_PATH || path.join(dataDirectory, 'tickets.sqlite'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS ticket_panels (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    name TEXT NOT NULL,
    config_json TEXT NOT NULL,
    message_id TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS ticket_panels_guild_idx ON ticket_panels(guild_id);

  CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    panel_id TEXT NOT NULL,
    panel_name TEXT NOT NULL,
    category_id TEXT NOT NULL,
    category_name TEXT NOT NULL,
    channel_id TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    staff_role_ids_json TEXT NOT NULL,
    log_channel_id TEXT,
    form_answers_json TEXT NOT NULL,
    action_message_id TEXT,
    status TEXT NOT NULL DEFAULT 'open'
      CHECK(status IN ('open','closed','archived','deleted')),
    claimed_by TEXT,
    created_at INTEGER NOT NULL,
    first_response_at INTEGER,
    first_responder_id TEXT,
    closed_at INTEGER,
    archived_at INTEGER,
    close_reason TEXT,
    transcript_html TEXT,
    transcript_text TEXT
  );
  CREATE INDEX IF NOT EXISTS tickets_guild_status_idx ON tickets(guild_id, status);
  CREATE INDEX IF NOT EXISTS tickets_user_open_idx ON tickets(guild_id, user_id, status);
  CREATE INDEX IF NOT EXISTS tickets_transcripts_idx ON tickets(guild_id, closed_at DESC);

  CREATE TABLE IF NOT EXISTS ticket_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    actor_user_id TEXT,
    event_type TEXT NOT NULL,
    details TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS ticket_events_guild_idx ON ticket_events(guild_id, event_type, created_at);
  CREATE INDEX IF NOT EXISTS ticket_events_ticket_idx ON ticket_events(ticket_id, created_at);
`);

const parseJson = (value, fallback) => {
  try { return JSON.parse(value); } catch { return fallback; }
};

function mapTicket(row) {
  if (!row) return null;
  return {
    ...row,
    staff_role_ids: parseJson(row.staff_role_ids_json, []),
    form_answers: parseJson(row.form_answers_json, [])
  };
}

function mapPanel(row) {
  if (!row) return null;
  const config = parseJson(row.config_json, {});
  return { ...config, id: row.id, messageId: row.message_id };
}

const panelById = db.prepare('SELECT * FROM ticket_panels WHERE id = ? AND guild_id = ?');
const ticketById = db.prepare('SELECT * FROM tickets WHERE id = ?');

function listPanels(guildId) {
  return db.prepare('SELECT * FROM ticket_panels WHERE guild_id = ? ORDER BY created_at').all(guildId).map(mapPanel);
}

function getPanel(guildId, panelId) {
  return mapPanel(panelById.get(panelId, guildId));
}

function savePanel(panel) {
  const now = Date.now();
  db.prepare(`
    INSERT INTO ticket_panels(id, guild_id, name, config_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      config_json = excluded.config_json,
      updated_at = excluded.updated_at
  `).run(panel.id, panel.guildId, panel.name, JSON.stringify(panel), now, now);
  return getPanel(panel.guildId, panel.id);
}

function setPanelMessage(guildId, panelId, messageId) {
  db.prepare('UPDATE ticket_panels SET message_id = ?, updated_at = ? WHERE id = ? AND guild_id = ?')
    .run(messageId, Date.now(), panelId, guildId);
}

function removePanel(guildId, panelId) {
  return db.prepare('DELETE FROM ticket_panels WHERE id = ? AND guild_id = ?').run(panelId, guildId).changes > 0;
}

function createTicket(ticket) {
  const now = Date.now();
  db.prepare(`
    INSERT INTO tickets(
      id, guild_id, panel_id, panel_name, category_id, category_name,
      channel_id, user_id, user_name, staff_role_ids_json, log_channel_id,
      form_answers_json, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)
  `).run(
    ticket.id, ticket.guild_id, ticket.panel_id, ticket.panel_name,
    ticket.category_id, ticket.category_name, ticket.channel_id,
    ticket.user_id, ticket.user_name, JSON.stringify(ticket.staff_role_ids),
    ticket.log_channel_id || null, JSON.stringify(ticket.form_answers), now
  );
  recordEvent(ticket.id, ticket.guild_id, ticket.user_id, 'opened', ticket.category_name);
  return getTicketById(ticket.id);
}

function getTicketById(ticketId) {
  return mapTicket(ticketById.get(ticketId));
}

function getTicketByChannel(channelId) {
  return mapTicket(db.prepare('SELECT * FROM tickets WHERE channel_id = ?').get(channelId));
}

function countOpenTickets(guildId, userId) {
  return db.prepare("SELECT COUNT(*) AS total FROM tickets WHERE guild_id = ? AND user_id = ? AND status = 'open'")
    .get(guildId, userId).total;
}

function setActionMessage(ticketId, messageId) {
  db.prepare('UPDATE tickets SET action_message_id = ? WHERE id = ?').run(messageId, ticketId);
}

function claimTicket(ticketId, userId) {
  const ticket = getTicketById(ticketId);
  if (!ticket || ticket.status !== 'open') return { success: false, ticket };
  if (ticket.claimed_by) return { success: ticket.claimed_by === userId, ticket };
  const result = db.prepare(`
    UPDATE tickets SET claimed_by = ?
    WHERE id = ? AND status = 'open' AND claimed_by IS NULL
  `).run(userId, ticketId);
  if (result.changes) {
    recordEvent(ticketId, ticket.guild_id, userId, 'claimed', null);
    return { success: true, ticket: getTicketById(ticketId) };
  }
  return { success: false, ticket: getTicketById(ticketId) };
}

function markFirstResponse(ticketId, userId, timestamp = Date.now()) {
  const ticket = getTicketById(ticketId);
  if (!ticket || ticket.status !== 'open' || ticket.first_response_at) return false;
  const result = db.prepare(`
    UPDATE tickets SET first_response_at = ?, first_responder_id = ?
    WHERE id = ? AND status = 'open' AND first_response_at IS NULL
  `).run(timestamp, userId, ticketId);
  if (result.changes) recordEvent(ticketId, ticket.guild_id, userId, 'first_response', null);
  return result.changes > 0;
}

function recordEvent(ticketId, guildId, actorUserId, eventType, details = null) {
  db.prepare(`
    INSERT INTO ticket_events(ticket_id, guild_id, actor_user_id, event_type, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(ticketId, guildId, actorUserId || null, eventType, details, Date.now());
}

function closeTicket(ticketId, actorUserId, reason, transcriptHtml, transcriptText) {
  const ticket = getTicketById(ticketId);
  if (!ticket || ticket.status !== 'open') return null;
  const now = Date.now();
  const result = db.prepare(`
    UPDATE tickets
    SET status = 'closed', closed_at = ?, close_reason = ?, transcript_html = ?, transcript_text = ?
    WHERE id = ? AND status = 'open'
  `).run(now, reason || null, transcriptHtml, transcriptText, ticketId);
  if (!result.changes) return null;
  recordEvent(ticketId, ticket.guild_id, actorUserId, 'closed', reason || null);
  return getTicketById(ticketId);
}

function reopenTicket(ticketId, actorUserId) {
  const ticket = getTicketById(ticketId);
  if (!ticket || !['closed', 'archived'].includes(ticket.status)) return null;
  db.prepare(`
    UPDATE tickets SET status = 'open', closed_at = NULL, archived_at = NULL
    WHERE id = ?
  `).run(ticketId);
  recordEvent(ticketId, ticket.guild_id, actorUserId, 'reopened', null);
  return getTicketById(ticketId);
}

function archiveTicket(ticketId, actorUserId) {
  const ticket = getTicketById(ticketId);
  if (!ticket || !['closed', 'open'].includes(ticket.status)) return null;
  const now = Date.now();
  db.prepare('UPDATE tickets SET status = ?, archived_at = ?, closed_at = COALESCE(closed_at, ?) WHERE id = ?')
    .run('archived', now, now, ticketId);
  recordEvent(ticketId, ticket.guild_id, actorUserId, 'archived', null);
  return getTicketById(ticketId);
}

function markDeleted(ticketId, actorUserId) {
  const ticket = getTicketById(ticketId);
  if (!ticket) return null;
  db.prepare("UPDATE tickets SET status = 'deleted', closed_at = COALESCE(closed_at, ?) WHERE id = ?")
    .run(Date.now(), ticketId);
  recordEvent(ticketId, ticket.guild_id, actorUserId, 'deleted', null);
  return getTicketById(ticketId);
}

function listTranscripts(guildId, limit = 50) {
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(Number(limit) || 50)));
  return db.prepare(`
    SELECT id, panel_name, category_name, channel_id, user_id, user_name,
           status, claimed_by, created_at, closed_at, first_response_at
    FROM tickets
    WHERE guild_id = ? AND transcript_html IS NOT NULL
      AND status IN ('closed', 'archived', 'deleted')
    ORDER BY closed_at DESC
    LIMIT ?
  `).all(guildId, safeLimit);
}

function getTranscript(guildId, ticketId) {
  return db.prepare(`
    SELECT * FROM tickets
    WHERE guild_id = ? AND id = ? AND transcript_html IS NOT NULL
      AND status IN ('closed', 'archived', 'deleted')
  `)
    .get(guildId, ticketId);
}

function listEvents(guildId, ticketId) {
  return db.prepare(`
    SELECT actor_user_id, event_type, details, created_at
    FROM ticket_events WHERE guild_id = ? AND ticket_id = ?
    ORDER BY created_at
  `).all(guildId, ticketId);
}

function getStats(guildId) {
  const totals = db.prepare(`
    SELECT COUNT(*) AS total,
      SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open,
      ROUND(AVG(CASE WHEN first_response_at IS NOT NULL
        THEN (first_response_at - created_at) / 1000.0 END)) AS avg_response_seconds
    FROM tickets WHERE guild_id = ?
  `).get(guildId);
  const categories = db.prepare(`
    SELECT category_name AS name, COUNT(*) AS total
    FROM tickets WHERE guild_id = ?
    GROUP BY category_id, category_name
    ORDER BY total DESC LIMIT 5
  `).all(guildId);
  const staff = db.prepare(`
    SELECT actor_user_id AS user_id, COUNT(*) AS claimed
    FROM ticket_events
    WHERE guild_id = ? AND event_type = 'claimed' AND actor_user_id IS NOT NULL
    GROUP BY actor_user_id
    ORDER BY claimed DESC LIMIT 5
  `).all(guildId);
  return {
    total: totals.total || 0,
    open: totals.open || 0,
    avgResponseSeconds: totals.avg_response_seconds || 0,
    categories,
    staff
  };
}

module.exports = {
  listPanels,
  getPanel,
  savePanel,
  setPanelMessage,
  removePanel,
  createTicket,
  getTicketById,
  getTicketByChannel,
  countOpenTickets,
  setActionMessage,
  claimTicket,
  markFirstResponse,
  recordEvent,
  closeTicket,
  reopenTicket,
  archiveTicket,
  markDeleted,
  listTranscripts,
  getTranscript,
  listEvents,
  getStats
};
