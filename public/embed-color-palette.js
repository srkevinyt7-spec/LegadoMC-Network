(() => {
  'use strict';

  const PRESETS = Object.freeze([
    { color: '#D4AF37', es: 'Oro', en: 'Gold' },
    { color: '#5865F2', es: 'Discord', en: 'Discord' },
    { color: '#57F287', es: 'Verde', en: 'Green' },
    { color: '#ED4245', es: 'Rojo', en: 'Red' },
    { color: '#FEE75C', es: 'Amarillo', en: 'Yellow' },
    { color: '#EB459E', es: 'Rosa', en: 'Pink' },
    { color: '#00A8FC', es: 'Azul', en: 'Blue' },
    { color: '#1ABC9C', es: 'Turquesa', en: 'Teal' },
    { color: '#9B59B6', es: 'Violeta', en: 'Violet' },
    { color: '#E67E22', es: 'Naranja', en: 'Orange' },
    { color: '#2ECC71', es: 'Esmeralda', en: 'Emerald' },
    { color: '#95A5A6', es: 'Pizarra', en: 'Slate' }
  ]);

  const normalize = value => /^#[0-9a-f]{6}$/i.test(String(value || '').trim())
    ? String(value).trim().toUpperCase()
    : '#D4AF37';
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));

  function render({ value, fieldName = '', id = '', locale = 'es', paletteLabel, customLabel } = {}) {
    const color = normalize(value);
    const language = locale === 'en' ? 'en' : 'es';
    const texts = language === 'en'
      ? { palette: 'Quick palette', custom: 'Custom color' }
      : { palette: 'Paleta rápida', custom: 'Color personalizado' };
    const safeFieldName = escapeHtml(fieldName);
    const inputId = id || (fieldName ? `embed-color-${fieldName.replace(/[^a-z0-9_-]/gi, '-')}` : '');
    const safeId = escapeHtml(inputId);
    const inputAttributes = [
      fieldName ? `data-field="${safeFieldName}"` : '',
      inputId ? `id="${safeId}"` : ''
    ].filter(Boolean).join(' ');

    return `<div class="embed-color-control" data-embed-color-control>
      <div class="embed-color-swatches" role="group" aria-label="${escapeHtml(paletteLabel || texts.palette)}">
        ${PRESETS.map(preset => {
          const name = preset[language];
          return `<button type="button" class="embed-color-swatch" data-embed-color-preset="${preset.color}" aria-label="${escapeHtml(name)} ${preset.color}" title="${escapeHtml(name)} · ${preset.color}" aria-pressed="${color === preset.color}" style="--swatch-color:${preset.color}"></button>`;
        }).join('')}
      </div>
      <div class="embed-color-custom">
        <label class="embed-color-custom-label" ${inputId ? `for="${safeId}"` : ''}>${escapeHtml(customLabel || texts.custom)}</label>
        <input type="color" value="${color}" aria-label="${escapeHtml(customLabel || texts.custom)}" ${inputAttributes}>
        <output data-embed-color-value>${color}</output>
      </div>
    </div>`;
  }

  function updateControl(control, value) {
    const color = normalize(value);
    control.querySelectorAll('[data-embed-color-preset]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.embedColorPreset === color));
    });
    const output = control.querySelector('[data-embed-color-value]');
    if (output) output.textContent = color;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('click', event => {
      const button = event.target.closest?.('[data-embed-color-preset]');
      if (!button) return;
      const control = button.closest('[data-embed-color-control]');
      const input = control?.querySelector('input[type="color"]');
      if (!input) return;
      input.value = normalize(button.dataset.embedColorPreset);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    document.addEventListener('input', event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.type !== 'color') return;
      const control = input.closest('[data-embed-color-control]');
      if (control) updateControl(control, input.value);
    });
  }

  window.EmbedColorPalette = Object.freeze({ presets: PRESETS, normalize, render });
})();
