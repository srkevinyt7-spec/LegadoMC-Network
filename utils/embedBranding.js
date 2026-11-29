'use strict';

const DEFAULT_EMBED_COLOR = '#D4AF37';
const HEX_COLOR_PATTERN = /^#[0-9A-F]{6}$/;

function normalizeEmbedColor(value, fallback = DEFAULT_EMBED_COLOR) {
  const color = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return HEX_COLOR_PATTERN.test(color) ? color : fallback;
}

function validateEmbedBranding(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'La configuración de identidad no es válida.' };
  }

  const color = normalizeEmbedColor(input.color, null);
  if (!color) return { ok: false, error: 'Selecciona un color HEX válido.' };

  if (typeof input.footer !== 'string' || input.footer.length > 2048) {
    return { ok: false, error: 'El pie del embed no puede superar 2048 caracteres.' };
  }

  if (typeof input.footerIcon !== 'string' || input.footerIcon.length > 2048) {
    return { ok: false, error: 'La URL del icono no puede superar 2048 caracteres.' };
  }

  const footerIcon = input.footerIcon.trim();
  if (footerIcon) {
    let parsed;
    try {
      parsed = new URL(footerIcon);
    } catch {
      return { ok: false, error: 'La URL del icono no es válida.' };
    }
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return { ok: false, error: 'El icono del pie debe usar una URL HTTPS válida.' };
    }
  }

  return {
    ok: true,
    value: {
      color,
      footer: input.footer.trim(),
      footerIcon
    }
  };
}

module.exports = {
  DEFAULT_EMBED_COLOR,
  normalizeEmbedColor,
  validateEmbedBranding
};
