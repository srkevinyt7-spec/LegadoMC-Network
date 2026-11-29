'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  DEFAULT_EMBED_COLOR,
  normalizeEmbedColor,
  validateEmbedBranding
} = require('../utils/embedBranding');

test('normaliza colores HEX y usa el dorado como valor por defecto', () => {
  assert.equal(normalizeEmbedColor('#5865f2'), '#5865F2');
  assert.equal(normalizeEmbedColor('rojo'), DEFAULT_EMBED_COLOR);
  assert.equal(normalizeEmbedColor('#5865f2', null), '#5865F2');
  assert.equal(normalizeEmbedColor('rojo', null), null);
});

test('valida y normaliza la identidad del embed', () => {
  assert.deepEqual(validateEmbedBranding({
    color: '#57f287',
    footer: '  Comunidad LegadoMC  ',
    footerIcon: 'https://example.com/icon.png'
  }), {
    ok: true,
    value: {
      color: '#57F287',
      footer: 'Comunidad LegadoMC',
      footerIcon: 'https://example.com/icon.png'
    }
  });
});

test('rechaza colores inválidos y URLs de icono sin HTTPS', () => {
  assert.equal(validateEmbedBranding({
    color: 'red',
    footer: '',
    footerIcon: ''
  }).ok, false);
  assert.equal(validateEmbedBranding({
    color: '#D4AF37',
    footer: '',
    footerIcon: 'http://example.com/icon.png'
  }).ok, false);
});
