'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');

global.window = {};
require('../public/embed-color-palette');
const palette = global.window.EmbedColorPalette;

test('renderiza una paleta accesible y marca el color seleccionado', () => {
  const markup = palette.render({
    value: '#5865f2',
    fieldName: 'embed.color',
    locale: 'es',
    paletteLabel: 'Paleta rápida',
    customLabel: 'Color personalizado'
  });

  assert.equal((markup.match(/data-embed-color-preset=/g) || []).length, 12);
  assert.match(markup, /data-field="embed\.color"/);
  assert.match(markup, /for="embed-color-embed-color"/);
  assert.match(markup, /data-embed-color-preset="#5865F2"[^>]*aria-pressed="true"/);
  assert.match(markup, /Paleta rápida/);
});
