(() => {
  'use strict';

  const TEXT = {
    es: {
      title: 'Sistema de Tickets', subtitle: 'Configura paneles y revisa la actividad de soporte desde el dashboard.',
      open: 'Tickets abiertos', total: 'Tickets registrados', response: 'Primera respuesta promedio', categories: 'Categorías activas',
      panels: 'Paneles de tickets', newPanel: '+ Crear panel', choosePanel: 'Selecciona un panel o crea uno nuevo.',
      panelName: 'Nombre del panel', publishChannel: 'Canal donde publicar', parentCategory: 'Categoría para crear tickets',
      logChannel: 'Canal de transcripciones y logs', staffRoles: 'Roles de soporte generales', maxOpen: 'Tickets abiertos por usuario',
      menuType: 'Selector de categorías', menuSelect: 'Menú desplegable', menuButtons: 'Botones (máximo 5)',
      embedTitle: 'Título', embedDescription: 'Descripción', embedFooter: 'Footer', embedColor: 'Color',
      colorPalette: 'Paleta rápida', colorCustom: 'Color personalizado',
      thumbnail: 'URL de miniatura (HTTPS)', image: 'URL de imagen (HTTPS)', preview: 'Vista previa en vivo',
      categoriesTitle: 'Categorías de tickets', addCategory: '+ Añadir categoría', categoryName: 'Nombre', emoji: 'Emoji',
      categoryDescription: 'Descripción corta', prefix: 'Prefijo del canal', categoryRoles: 'Roles que atienden esta categoría',
      categoryIntro: 'Abre una categoría para editarla. Los roles y las preguntas están en Opciones avanzadas.',
      categoryBasic: 'Datos básicos', categoryBasicHelp: 'Nombre, emoji, prefijo y descripción.',
      categoryAdvanced: 'Opciones avanzadas',
      categoryAdvancedHelp: 'Elige quién atiende y qué datos pedir al abrir un ticket.',
      categoryQuestionHelp: 'Estas preguntas aparecerán antes de crear el ticket.',
      oneQuestion: 'pregunta', manyQuestions: 'preguntas', oneRole: 'rol', manyRoles: 'roles',
      questions: 'Preguntas del formulario', addQuestion: '+ Pregunta', questionLabel: 'Pregunta (máx. 45 caracteres)',
      questionPlaceholder: 'Texto de ayuda', questionStyle: 'Tipo de respuesta', short: 'Respuesta corta', paragraph: 'Párrafo',
      required: 'Obligatoria', remove: 'Quitar', save: 'Guardar cambios', publish: 'Publicar / actualizar panel',
      deletePanel: 'Eliminar panel', transcripts: 'Transcripciones guardadas', viewTranscript: 'Ver HTML',
      noPanels: 'Todavía no hay paneles. Crea uno para empezar.', noTranscripts: 'Aún no hay transcripciones cerradas.',
      emptyCategory: 'Añade una categoría para que los usuarios puedan abrir tickets.',
      limits: 'Discord permite 25 opciones por menú y 5 preguntas por formulario. Usa varios paneles para más opciones.',
      saved: 'Configuración guardada.', published: 'Panel publicado o actualizado en Discord.',
      created: 'Panel creado. Completa canales y roles, guarda y publícalo.', deleted: 'Panel y mensaje publicados eliminados. El historial se conserva.',
      confirmDelete: '¿Eliminar este panel y su mensaje de Discord? Los tickets y transcripciones no se borran.',
      error: 'No se pudo completar la operación.', loading: 'Cargando tickets…', avgNone: 'Sin respuestas registradas',
      claimLeader: 'Reclamaciones por staff', topCategories: 'Categorías más solicitadas', categoryTop: 'Categoría más solicitada', claims: 'tickets reclamados', status: 'Estado',
      category: 'Categoría', requester: 'Solicitante', claimed: 'Reclamado por', date: 'Fecha de cierre',
      close: 'Cerrar', savedPanel: 'Panel guardado', chooseChannel: 'Selecciona un canal', chooseCategory: 'Selecciona una categoría',
      roleHelp: 'Marca cada rango para seleccionarlo. Puedes buscar por nombre.',
      roleSearch: 'Buscar rango…', roleSelected: 'rangos seleccionados',
      roleNoResults: 'No hay rangos que coincidan con la búsqueda.',
      roleNoRoles: 'No hay rangos disponibles.', roleLimit: 'Puedes seleccionar hasta 20 rangos.',
      transcriptEvents: 'Actividad',
      noClaim: 'Sin asignar', deleteCategory: 'Eliminar categoría', unsaved: 'Hay cambios sin guardar.',
      avgPrefix: 'Últimos tickets'
    },
    en: {
      title: 'Ticket system', subtitle: 'Configure panels and review support activity from the dashboard.',
      open: 'Open tickets', total: 'Tickets recorded', response: 'Average first response', categories: 'Active categories',
      panels: 'Ticket panels', newPanel: '+ Create panel', choosePanel: 'Choose a panel or create a new one.',
      panelName: 'Panel name', publishChannel: 'Panel channel', parentCategory: 'Ticket category', logChannel: 'Transcript and log channel',
      staffRoles: 'General support roles', maxOpen: 'Open tickets per user', menuType: 'Category selector',
      menuSelect: 'Dropdown menu', menuButtons: 'Buttons (maximum 5)', embedTitle: 'Title', embedDescription: 'Description',
      embedFooter: 'Footer', embedColor: 'Color', colorPalette: 'Quick palette', colorCustom: 'Custom color',
      thumbnail: 'Thumbnail URL (HTTPS)', image: 'Image URL (HTTPS)',
      preview: 'Live preview', categoriesTitle: 'Ticket categories', addCategory: '+ Add category', categoryName: 'Name',
      emoji: 'Emoji', categoryDescription: 'Short description', prefix: 'Channel prefix', categoryRoles: 'Roles for this category',
      categoryIntro: 'Open a category to edit it. Support roles and questions are under Advanced options.',
      categoryBasic: 'Basic details', categoryBasicHelp: 'Name, emoji, channel prefix, and description.',
      categoryAdvanced: 'Advanced options',
      categoryAdvancedHelp: 'Choose who handles tickets and what users should provide.',
      categoryQuestionHelp: 'Users will answer these questions before opening a ticket.',
      oneQuestion: 'question', manyQuestions: 'questions', oneRole: 'role', manyRoles: 'roles',
      questions: 'Form questions', addQuestion: '+ Question', questionLabel: 'Question (max 45 characters)',
      questionPlaceholder: 'Helper text', questionStyle: 'Answer type', short: 'Short answer', paragraph: 'Paragraph',
      required: 'Required', remove: 'Remove', save: 'Save changes', publish: 'Publish / update panel',
      deletePanel: 'Delete panel', transcripts: 'Saved transcripts', viewTranscript: 'View HTML',
      noPanels: 'There are no panels yet. Create one to get started.', noTranscripts: 'No closed tickets have transcripts yet.',
      emptyCategory: 'Add a category so users can open tickets.',
      limits: 'Discord allows 25 menu options and 5 form questions. Use multiple panels for more options.',
      saved: 'Configuration saved.', published: 'Panel published or updated in Discord.',
      created: 'Panel created. Choose channels and roles, save, then publish.', deleted: 'Panel and published message deleted. Ticket history is retained.',
      confirmDelete: 'Delete this panel and its Discord message? Tickets and transcripts will remain.',
      error: 'The operation could not be completed.', loading: 'Loading tickets…', avgNone: 'No responses recorded',
      claimLeader: 'Staff claims', topCategories: 'Top categories', categoryTop: 'Most requested category', claims: 'tickets claimed', status: 'Status',
      category: 'Category', requester: 'Requester', claimed: 'Claimed by', date: 'Closed',
      close: 'Close', savedPanel: 'Panel saved', chooseChannel: 'Choose a channel', chooseCategory: 'Choose a category',
      roleHelp: 'Check each rank to select it. Search by name to find a role.',
      roleSearch: 'Search roles…', roleSelected: 'roles selected',
      roleNoResults: 'No roles match this search.',
      roleNoRoles: 'No roles available.', roleLimit: 'You can select up to 20 roles.',
      transcriptEvents: 'Activity',
      noClaim: 'Unassigned', deleteCategory: 'Delete category', unsaved: 'You have unsaved changes.',
      avgPrefix: 'Recent tickets'
    }
  };

  let state = { guildId: null, data: null, panelId: null, draft: null, busy: false, boundRoot: null, expandedCategoryId: undefined, advancedCategoryIds: new Set() };
  const t = () => TEXT[state.root?.dataset.lang === 'en' ? 'en' : 'es'];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const shortDate = value => value ? new Date(value).toLocaleString() : '—';
  const roleName = id => state.data?.roles?.find(role => role.id === id)?.name || id;
  const categoryById = id => state.draft?.categories?.find(category => category.id === id);

  function rootElement() {
    state.root = document.getElementById('tickets-dashboard-root');
    return state.root;
  }

  function defaultEmbedColor() {
    return window.EmbedColorPalette?.normalize(state.root?.dataset.defaultEmbedColor) || '#D4AF37';
  }

  async function request(url, options = {}) {
    const response = await fetch(url, {
      credentials: 'include',
      ...options,
      headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) }
    });
    const type = response.headers.get('content-type') || '';
    const body = type.includes('application/json') ? await response.json() : await response.text();
    if (!response.ok) throw new Error(body?.error || body || `HTTP ${response.status}`);
    return body;
  }

  function notify(message, error = false) {
    const old = document.querySelector('.ticket-toast');
    old?.remove();
    const toast = document.createElement('div');
    toast.className = `ticket-toast${error ? ' error' : ''}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3800);
  }

  function defaultPanel() {
    return {
      name: 'Panel de soporte',
      channelId: '',
      categoryChannelId: '',
      logChannelId: '',
      staffRoleIds: [],
      maxOpenPerUser: 1,
      menuType: 'select',
      enabled: true,
      embed: {
        title: 'Centro de soporte',
        description: 'Elige una categoría para abrir un ticket. Nuestro equipo te atenderá pronto.',
        footer: 'LegadoMC Network · Soporte',
        thumbnailUrl: '',
        imageUrl: '',
        color: defaultEmbedColor()
      },
      categories: [{
        id: makeId(),
        name: 'Soporte técnico',
        emoji: '🛠️',
        description: 'Ayuda con problemas técnicos.',
        prefix: 'ticket-',
        staffRoleIds: [],
        questions: [{ label: 'Describe tu solicitud', placeholder: 'Cuéntanos qué necesitas', style: 'paragraph', required: true, maxLength: 1000 }]
      }]
    };
  }

  function makeId() {
    return (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`).replace(/-/g, '').slice(0, 16);
  }

  function averageLabel(seconds) {
    if (!seconds) return t().avgNone;
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
    return `${(seconds / 3600).toFixed(1)} h`;
  }

  function renderStats() {
    const stats = state.data.stats || {};
    const firstCategory = stats.categories?.[0]?.name || '—';
    return `<div class="ticket-stats">
      <div class="ticket-stat"><strong>${Number(stats.open || 0)}</strong><span>${esc(t().open)}</span></div>
      <div class="ticket-stat"><strong>${Number(stats.total || 0)}</strong><span>${esc(t().total)}</span></div>
      <div class="ticket-stat"><strong>${esc(averageLabel(Number(stats.avgResponseSeconds || 0)))}</strong><span>${esc(t().response)}</span></div>
      <div class="ticket-stat"><strong>${esc(firstCategory)}</strong><span>${esc(t().categoryTop)}</span></div>
    </div>
    <div class="ticket-analytics-grid">
      <div class="ticket-card ticket-analytics-card"><h3>${esc(t().topCategories)}</h3>${stats.categories?.length
        ? stats.categories.map(row => `<div class="ticket-analytics-row"><span>${esc(row.name)}</span><strong>${Number(row.total || 0)}</strong></div>`).join('')
        : `<div class="ticket-muted">—</div>`}</div>
      <div class="ticket-card ticket-analytics-card"><h3>${esc(t().claimLeader)}</h3>${stats.staff?.length
        ? stats.staff.map(row => `<div class="ticket-analytics-row"><span>@${esc(row.user_id)}</span><strong>${Number(row.claimed || 0)} ${esc(t().claims)}</strong></div>`).join('')
        : `<div class="ticket-muted">—</div>`}</div>
    </div>`;
  }

  function roleColor(value) {
    return /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#99AAB5';
  }

  function renderRolePicker(selected = [], categoryId = '', label = t().staffRoles) {
    const selectedIds = new Set(selected);
    const roles = state.data.roles || [];
    const roleRows = roles.map(role => {
      const isSelected = selectedIds.has(role.id);
      const disabled = !isSelected && selectedIds.size >= 20;
      return `<label class="ticket-role-option" data-role-option data-search="${esc(role.name.toLocaleLowerCase())}" style="--ticket-role-color:${roleColor(role.color)}">
        <input type="checkbox" data-role-checkbox value="${esc(role.id)}" ${isSelected ? 'checked' : ''} ${disabled ? 'disabled' : ''}>
        <span class="ticket-role-color" aria-hidden="true"></span>
        <span class="ticket-role-name">${esc(role.name)}</span>
      </label>`;
    }).join('');
    return `<div class="ticket-role-picker" data-role-picker data-category-id="${esc(categoryId)}">
      <input class="ticket-role-search" type="search" data-role-search placeholder="${esc(t().roleSearch)}" aria-label="${esc(t().roleSearch)}" autocomplete="off">
      <div class="ticket-role-picker-meta"><span data-role-count>${selectedIds.size}/20 ${esc(t().roleSelected)}</span></div>
      <div class="ticket-role-list" role="group" aria-label="${esc(label)}">
        ${roleRows || `<div class="ticket-role-empty">${esc(t().roleNoRoles)}</div>`}
        <div class="ticket-role-empty" data-role-empty hidden>${esc(t().roleNoResults)}</div>
      </div>
    </div>`;
  }

  function renderChannelOptions(selected, includeCategories = false) {
    const rows = includeCategories ? state.data.categories || [] : state.data.channels || [];
    return `<option value="">${esc(includeCategories ? t().chooseCategory : t().chooseChannel)}</option>` +
      rows.map(channel => `<option value="${esc(channel.id)}" ${selected === channel.id ? 'selected' : ''}>${esc(includeCategories ? channel.name : `#${channel.name}`)}</option>`).join('');
  }

  function renderPanelList() {
    const panels = state.data.panels || [];
    if (!panels.length) return `<div class="ticket-empty">${esc(t().noPanels)}</div>`;
    return panels.map(panel => `<button type="button" class="ticket-panel-item ${panel.id === state.panelId ? 'active' : ''}" data-action="select-panel" data-id="${esc(panel.id)}">
      <strong>${esc(panel.name)}</strong><small>${panel.menuType === 'buttons' ? 'Botones' : 'Menú'} · ${panel.categories?.length || 0} categorías${panel.messageId ? ' · Publicado' : ' · Borrador'}</small>
    </button>`).join('');
  }

  function renderQuestion(question, categoryId, index) {
    return `<div class="ticket-question" data-question-row="${esc(categoryId)}" data-index="${index}">
      <input type="text" maxlength="45" value="${esc(question.label)}" placeholder="${esc(t().questionLabel)}" data-question-field="label" data-category-id="${esc(categoryId)}" data-index="${index}" aria-label="${esc(t().questionLabel)}">
      <select data-question-field="style" data-category-id="${esc(categoryId)}" data-index="${index}" aria-label="${esc(t().questionStyle)}">
        <option value="short" ${question.style === 'short' ? 'selected' : ''}>${esc(t().short)}</option>
        <option value="paragraph" ${question.style !== 'short' ? 'selected' : ''}>${esc(t().paragraph)}</option>
      </select>
      <label class="ticket-check"><input type="checkbox" data-question-field="required" data-category-id="${esc(categoryId)}" data-index="${index}" ${question.required !== false ? 'checked' : ''}>${esc(t().required)}</label>
      <button type="button" class="ticket-btn danger" data-action="remove-question" data-category-id="${esc(categoryId)}" data-index="${index}" aria-label="${esc(t().remove)}">×</button>
      <input class="ticket-question-placeholder" type="text" maxlength="100" value="${esc(question.placeholder || '')}" placeholder="${esc(t().questionPlaceholder)}" data-question-field="placeholder" data-category-id="${esc(categoryId)}" data-index="${index}">
      <input type="number" min="1" max="${question.style === 'short' ? 256 : 4000}" value="${Number(question.maxLength || (question.style === 'short' ? 200 : 1000))}" aria-label="Longitud máxima" data-question-field="maxLength" data-category-id="${esc(categoryId)}" data-index="${index}">
    </div>`;
  }

  function categoryCounts(category) {
    const questions = (category.questions || []).length;
    const roles = (category.staffRoleIds || []).length;
    return `${questions} ${questions === 1 ? t().oneQuestion : t().manyQuestions} · ${roles} ${roles === 1 ? t().oneRole : t().manyRoles}`;
  }

  function updateCategorySummary(category) {
    const details = [...(state.root?.querySelectorAll('[data-category-details]') || [])]
      .find(item => item.dataset.categoryId === category.id);
    if (!details) return;
    const index = (state.draft?.categories?.indexOf(category) ?? -1) + 1;
    const title = details.querySelector('[data-category-title]');
    if (title) title.textContent = `${category.emoji || '🎟️'} ${category.name || `${t().category} ${index}`}`;
    const countText = categoryCounts(category);
    const count = details.querySelector('[data-category-count]');
    const advancedCount = details.querySelector('[data-category-advanced-count]');
    if (count) count.textContent = countText;
    if (advancedCount) advancedCount.textContent = countText;
  }

  function renderCategory(category, index) {
    const categoryId = esc(category.id);
    const title = `${category.emoji || '🎟️'} ${category.name || `${t().category} ${index + 1}`}`;
    const questionCount = (category.questions || []).length;
    return `<details class="ticket-category" data-category-details data-category-id="${categoryId}" ${state.expandedCategoryId === category.id ? 'open' : ''}>
      <summary class="ticket-category-summary" data-category-summary>
        <span class="ticket-category-summary-copy">
          <strong data-category-title>${esc(title)}</strong>
          <small data-category-count>${esc(categoryCounts(category))}</small>
        </span>
      </summary>
      <div class="ticket-category-body">
        <div class="ticket-category-head">
          <span class="ticket-help">${esc(t().categoryBasicHelp)}</span>
          <button type="button" class="ticket-btn danger" data-action="remove-category" data-category-id="${categoryId}">${esc(t().deleteCategory)}</button>
        </div>
        <div class="ticket-category-section-heading"><strong>${esc(t().categoryBasic)}</strong></div>
        <div class="ticket-form-grid">
          <div class="ticket-field"><label>${esc(t().categoryName)}</label><input maxlength="80" value="${esc(category.name)}" data-category-field="name" data-category-id="${categoryId}"></div>
          <div class="ticket-field"><label>${esc(t().emoji)}</label><input maxlength="64" value="${esc(category.emoji)}" data-category-field="emoji" data-category-id="${categoryId}"></div>
          <div class="ticket-field"><label>${esc(t().prefix)}</label><input maxlength="30" value="${esc(category.prefix)}" data-category-field="prefix" data-category-id="${categoryId}"></div>
          <div class="ticket-field full"><label>${esc(t().categoryDescription)}</label><input maxlength="100" value="${esc(category.description)}" data-category-field="description" data-category-id="${categoryId}"></div>
        </div>
        <details class="ticket-category-advanced" data-category-advanced data-category-id="${categoryId}" ${state.advancedCategoryIds.has(category.id) ? 'open' : ''}>
          <summary data-category-advanced-summary>
            <span><strong>${esc(t().categoryAdvanced)}</strong><small>${esc(t().categoryAdvancedHelp)}</small></span>
            <small data-category-advanced-count>${esc(categoryCounts(category))}</small>
          </summary>
          <div class="ticket-category-advanced-body">
            <div class="ticket-field full"><label>${esc(t().categoryRoles)}</label>${renderRolePicker(category.staffRoleIds || [], category.id, t().categoryRoles)}<span class="ticket-help">${esc(t().roleHelp)}</span></div>
            <div class="ticket-section-title ticket-category-question-heading">
              <div><h4>${esc(t().questions)} (${questionCount}/5)</h4><p class="ticket-help">${esc(t().categoryQuestionHelp)}</p></div>
              <button type="button" class="ticket-btn" data-action="add-question" data-category-id="${categoryId}" ${questionCount >= 5 ? 'disabled' : ''}>${esc(t().addQuestion)}</button>
            </div>
            <div class="ticket-question-list">${(category.questions || []).map((question, questionIndex) => renderQuestion(question, category.id, questionIndex)).join('') || `<div class="ticket-help">Si no agregas preguntas, el modal solicitará una descripción del problema.</div>`}</div>
          </div>
        </details>
      </div>
    </details>`;
  }

  function renderEditor() {
    const panel = state.draft;
    if (!panel) return `<div class="ticket-empty">${esc(t().choosePanel)}</div>`;
    const embed = panel.embed || {};
    return `<div class="ticket-card">
      <div class="ticket-head"><div><h2>${esc(panel.name || t().savedPanel)}</h2><p>${esc(t().limits)}</p></div></div>
      <div class="ticket-section-title"><h3>1. Configuración del panel</h3></div>
      <div class="ticket-form-grid">
        <div class="ticket-field"><label>${esc(t().panelName)}</label><input data-field="name" maxlength="80" value="${esc(panel.name)}"></div>
        <div class="ticket-field"><label>${esc(t().maxOpen)}</label><input type="number" min="1" max="10" data-field="maxOpenPerUser" value="${Number(panel.maxOpenPerUser || 1)}"></div>
        <div class="ticket-field"><label>${esc(t().publishChannel)}</label><select data-field="channelId">${renderChannelOptions(panel.channelId)}</select></div>
        <div class="ticket-field"><label>${esc(t().parentCategory)}</label><select data-field="categoryChannelId">${renderChannelOptions(panel.categoryChannelId, true)}</select></div>
        <div class="ticket-field"><label>${esc(t().logChannel)}</label><select data-field="logChannelId">${renderChannelOptions(panel.logChannelId)}</select></div>
        <div class="ticket-field"><label>${esc(t().menuType)}</label><select data-field="menuType">
          <option value="select" ${panel.menuType !== 'buttons' ? 'selected' : ''}>${esc(t().menuSelect)}</option>
          <option value="buttons" ${panel.menuType === 'buttons' ? 'selected' : ''}>${esc(t().menuButtons)}</option>
        </select></div>
        <div class="ticket-field full"><label>${esc(t().staffRoles)}</label>${renderRolePicker(panel.staffRoleIds || [])}<span class="ticket-help">${esc(t().roleHelp)}</span></div>
      </div>
      <div class="ticket-section-title"><h3>2. Personalización visual</h3></div>
      <div class="ticket-preview-wrap">
        <div class="ticket-form-grid">
          <div class="ticket-field full"><label>${esc(t().embedTitle)}</label><input data-field="embed.title" maxlength="256" value="${esc(embed.title)}"></div>
          <div class="ticket-field full"><label>${esc(t().embedDescription)}</label><textarea data-field="embed.description" maxlength="4000">${esc(embed.description)}</textarea></div>
          <div class="ticket-field"><label>${esc(t().embedFooter)}</label><input data-field="embed.footer" maxlength="2048" value="${esc(embed.footer)}"></div>
          <div class="ticket-field"><label>${esc(t().embedColor)}</label>${window.EmbedColorPalette.render({
            value: embed.color || defaultEmbedColor(),
            fieldName: 'embed.color',
            locale: state.root?.dataset.lang,
            paletteLabel: t().colorPalette,
            customLabel: t().colorCustom
          })}</div>
          <div class="ticket-field"><label>${esc(t().thumbnail)}</label><input type="url" data-field="embed.thumbnailUrl" value="${esc(embed.thumbnailUrl)}" placeholder="https://…"></div>
          <div class="ticket-field"><label>${esc(t().image)}</label><input type="url" data-field="embed.imageUrl" value="${esc(embed.imageUrl)}" placeholder="https://…"></div>
        </div>
        <div><h4>${esc(t().preview)}</h4><div class="ticket-discord-preview" id="ticket-panel-preview"></div></div>
      </div>
      <div class="ticket-section-title ticket-category-list-heading"><div><h3>3. Categorías de tickets (${panel.categories.length}/25)</h3><p class="ticket-help">${esc(t().categoryIntro)}</p></div>
        <button type="button" class="ticket-btn" data-action="add-category" ${panel.categories.length >= 25 ? 'disabled' : ''}>${esc(t().addCategory)}</button></div>
      <div class="ticket-categories">${panel.categories.map(renderCategory).join('') || `<div class="ticket-empty">${esc(t().emptyCategory)}</div>`}</div>
      <div class="ticket-actions">
        <button type="button" class="ticket-btn primary" data-action="save-panel">${esc(t().save)}</button>
        <button type="button" class="ticket-btn" data-action="publish-panel">${esc(t().publish)}</button>
        <button type="button" class="ticket-btn danger" data-action="delete-panel">${esc(t().deletePanel)}</button>
      </div>
    </div>`;
  }

  function renderTranscripts() {
    const rows = state.data.transcripts || [];
    if (!rows.length) return `<div class="ticket-empty">${esc(t().noTranscripts)}</div>`;
    return `<div class="ticket-table-wrap"><table class="ticket-table"><thead><tr><th>${esc(t().category)}</th><th>${esc(t().requester)}</th><th>${esc(t().claimed)}</th><th>${esc(t().date)}</th><th></th></tr></thead><tbody>
      ${rows.map(row => `<tr><td>${esc(row.category_name)}</td><td>${esc(row.user_name)}</td><td>${esc(row.claimed_by || t().noClaim)}</td><td>${esc(shortDate(row.closed_at))}</td><td><button class="ticket-link" data-action="view-transcript" data-id="${esc(row.id)}">${esc(t().viewTranscript)}</button></td></tr>`).join('')}
    </tbody></table></div>`;
  }

  function render() {
    const root = rootElement();
    if (!root || !state.data) return;
    const language = root.dataset.lang === 'en' ? 'en' : 'es';
    root.innerHTML = `<div class="ticket-dashboard">
      <div class="ticket-head"><div><h2>${esc(TEXT[language].title)}</h2><p>${esc(TEXT[language].subtitle)}</p></div></div>
      ${renderStats()}
      <div class="ticket-layout">
        <aside class="ticket-card"><div class="ticket-section-title"><h3>${esc(t().panels)}</h3><button type="button" class="ticket-btn" data-action="new-panel">${esc(t().newPanel)}</button></div>
          <div class="ticket-panel-list">${renderPanelList()}</div></aside>
        <section>${renderEditor()}</section>
      </div>
      <div class="ticket-card"><div class="ticket-section-title"><h3>${esc(t().transcripts)}</h3><span class="ticket-help">${esc(t().avgPrefix)} · ${state.data.transcripts.length}</span></div>${renderTranscripts()}</div>
    </div>`;
    renderPreview();
  }

  function renderPreview() {
    const preview = document.getElementById('ticket-panel-preview');
    const panel = state.draft;
    if (!preview || !panel) return;
    const embed = panel.embed || {};
    const safeImage = value => /^https:\/\/[^\s]+$/i.test(value || '') ? value : '';
    const choices = panel.categories.map(category =>
      `<span class="ticket-preview-option">${esc(category.emoji || '🎟️')} ${esc(category.name || 'Categoría')}</span>`
    ).join('');
    preview.innerHTML = `<div class="ticket-preview-embed" style="border-left-color:${/^#[0-9a-fA-F]{6}$/.test(embed.color || '') ? embed.color : '#d4af37'}">
      ${embed.thumbnailUrl && safeImage(embed.thumbnailUrl) ? `<img class="ticket-preview-image" style="width:54px;height:54px" src="${esc(safeImage(embed.thumbnailUrl))}" alt="">` : ''}
      <div class="ticket-preview-title">${esc(embed.title || panel.name || 'Centro de soporte')}</div>
      <div class="ticket-preview-desc">${esc(embed.description || '')}</div>
      ${embed.imageUrl && safeImage(embed.imageUrl) ? `<img class="ticket-preview-image" src="${esc(safeImage(embed.imageUrl))}" alt="">` : ''}
      ${embed.footer ? `<div class="ticket-preview-footer">${esc(embed.footer)}</div>` : ''}
    </div><div class="ticket-preview-options">${choices}</div>`;
  }

  function setPath(object, path, value) {
    const parts = path.split('.');
    let cursor = object;
    for (const part of parts.slice(0, -1)) cursor = cursor[part] ||= {};
    cursor[parts.at(-1)] = value;
  }

  function bindRoot(root) {
    if (!root || root.dataset.ticketBound) return;
    root.dataset.ticketBound = '1';
    root.addEventListener('input', onFieldChange);
    root.addEventListener('change', onFieldChange);
    root.addEventListener('click', onClick);
  }

  function onFieldChange(event) {
    const target = event.target;
    if (!state.draft) return;
    if (target.matches('[data-role-search]')) {
      const picker = target.closest('[data-role-picker]');
      const query = target.value.trim().toLocaleLowerCase();
      let visible = 0;
      picker?.querySelectorAll('[data-role-option]').forEach(option => {
        const matches = option.dataset.search.includes(query);
        option.hidden = !matches;
        if (matches) visible += 1;
      });
      const empty = picker?.querySelector('[data-role-empty]');
      if (empty) empty.hidden = visible > 0;
      return;
    }
    if (target.matches('[data-role-checkbox]')) {
      const picker = target.closest('[data-role-picker]');
      const category = categoryById(picker?.dataset.categoryId);
      const selectedIds = new Set(category
        ? category.staffRoleIds || []
        : state.draft.staffRoleIds || []);
      if (target.checked && !selectedIds.has(target.value) && selectedIds.size >= 20) {
        target.checked = false;
        notify(t().roleLimit, true);
        return;
      }
      if (target.checked) selectedIds.add(target.value);
      else selectedIds.delete(target.value);
      const selected = [...selectedIds];
      if (category) category.staffRoleIds = selected;
      else state.draft.staffRoleIds = selected;
      const count = picker?.querySelector('[data-role-count]');
      if (count) count.textContent = `${selected.length}/20 ${t().roleSelected}`;
      picker?.querySelectorAll('[data-role-checkbox]').forEach(checkbox => {
        checkbox.disabled = !checkbox.checked && selected.length >= 20;
      });
      if (category) updateCategorySummary(category);
      return;
    }
    const field = target.dataset.field;
    const categoryField = target.dataset.categoryField;
    const questionField = target.dataset.questionField;
    const selectedValues = () => [...target.selectedOptions].map(option => option.value);

    if (field) {
      const value = target.multiple ? selectedValues() :
        target.type === 'number' ? Number(target.value) :
        target.value;
      setPath(state.draft, field, value);
      renderPreview();
    } else if (categoryField) {
      const category = categoryById(target.dataset.categoryId);
      if (!category) return;
      category[categoryField] = target.multiple ? selectedValues() : target.value;
      if (categoryField === 'name' || categoryField === 'emoji') updateCategorySummary(category);
      renderPreview();
    } else if (questionField) {
      const category = categoryById(target.dataset.categoryId);
      const question = category?.questions?.[Number(target.dataset.index)];
      if (!question) return;
      question[questionField] = target.type === 'checkbox' ? target.checked :
        target.type === 'number' ? Number(target.value) : target.value;
    }
  }

  async function savePanel(button = null, showMessage = true) {
    if (!state.draft || state.busy) return false;
    const draft = clone(state.draft);
    state.busy = true;
    if (button) { button.disabled = true; button.classList.add('loading'); }
    try {
      const body = JSON.stringify(draft);
      const saved = await request(`/api/guilds/${encodeURIComponent(state.guildId)}/tickets/panels/${encodeURIComponent(draft.id)}`, {
        method: 'PUT',
        body
      });
      state.draft = clone(saved.panel);
      state.panelId = saved.panel.id;
      await refreshData();
      if (showMessage) notify(t().saved);
      return true;
    } catch (error) {
      notify(error.message || t().error, true);
      return false;
    } finally {
      state.busy = false;
      if (button) { button.disabled = false; button.classList.remove('loading'); }
    }
  }

  async function refreshData() {
    const data = await request(`/api/guilds/${encodeURIComponent(state.guildId)}/tickets`);
    const nextDraft = clone(data.panels.find(panel => panel.id === state.panelId) || data.panels[0] || null);
    if (nextDraft?.id !== state.panelId) {
      state.expandedCategoryId = nextDraft?.categories?.[0]?.id || null;
      state.advancedCategoryIds = new Set();
    }
    state.data = data;
    state.draft = nextDraft;
    if (state.draft) state.panelId = state.draft.id;
    render();
  }

  async function createPanel(button) {
    state.busy = true;
    button.disabled = true;
    button.classList.add('loading');
    try {
      const created = await request(`/api/guilds/${encodeURIComponent(state.guildId)}/tickets/panels`, {
        method: 'POST',
        body: JSON.stringify(defaultPanel())
      });
      state.panelId = created.panel.id;
      state.draft = clone(created.panel);
      state.expandedCategoryId = state.draft.categories?.[0]?.id || null;
      state.advancedCategoryIds = new Set();
      await refreshData();
      notify(t().created);
    } catch (error) {
      notify(error.message || t().error, true);
    } finally {
      state.busy = false;
      button.disabled = false;
      button.classList.remove('loading');
    }
  }

  async function publishPanel(button) {
    if (!await savePanel(button, false)) return;
    button.disabled = true;
    button.classList.add('loading');
    try {
      await request(`/api/guilds/${encodeURIComponent(state.guildId)}/tickets/panels/${encodeURIComponent(state.panelId)}/publish`, { method: 'POST', body: '{}' });
      await refreshData();
      notify(t().published);
    } catch (error) {
      notify(error.message || t().error, true);
    } finally {
      button.disabled = false;
      button.classList.remove('loading');
    }
  }

  async function deletePanel() {
    if (!state.panelId || !confirm(t().confirmDelete)) return;
    try {
      await request(`/api/guilds/${encodeURIComponent(state.guildId)}/tickets/panels/${encodeURIComponent(state.panelId)}`, { method: 'DELETE' });
      state.panelId = null;
      state.draft = null;
      await refreshData();
      notify(t().deleted);
    } catch (error) {
      notify(error.message || t().error, true);
    }
  }

  async function showTranscript(ticketId) {
    try {
      const url = `/api/guilds/${encodeURIComponent(state.guildId)}/tickets/transcripts/${encodeURIComponent(ticketId)}`;
      const html = await request(url);
      const modal = document.createElement('div');
      modal.className = 'ticket-modal';
      modal.innerHTML = `<div class="ticket-modal-card"><div class="ticket-modal-head"><span>${esc(t().viewTranscript)}</span><button type="button" data-close-ticket-modal aria-label="${esc(t().close)}">×</button></div><iframe title="${esc(t().viewTranscript)}" sandbox=""></iframe></div>`;
      modal.addEventListener('click', event => {
        if (event.target === modal || event.target.closest('[data-close-ticket-modal]')) modal.remove();
      });
      document.body.appendChild(modal);
      modal.querySelector('iframe').srcdoc = html;
    } catch (error) {
      notify(error.message || t().error, true);
    }
  }

  function addCategory() {
    if (!state.draft || state.draft.categories.length >= 25) return;
    const category = {
      id: makeId(), name: `Categoría ${state.draft.categories.length + 1}`, emoji: '🎟️',
      description: 'Abre un ticket de esta categoría.', prefix: 'ticket-',
      staffRoleIds: [], questions: []
    };
    state.draft.categories.push(category);
    state.expandedCategoryId = category.id;
    render();
  }

  async function onClick(event) {
    const advancedSummary = event.target.closest('[data-category-advanced-summary]');
    if (advancedSummary) {
      const details = advancedSummary.closest('[data-category-advanced]');
      const categoryId = details?.dataset.categoryId;
      if (categoryId) {
        if (details.open) state.advancedCategoryIds.delete(categoryId);
        else state.advancedCategoryIds.add(categoryId);
      }
      return;
    }
    const categorySummary = event.target.closest('[data-category-summary]');
    if (categorySummary) {
      const details = categorySummary.closest('[data-category-details]');
      if (!details) return;
      if (details.open) {
        state.expandedCategoryId = null;
      } else {
        state.expandedCategoryId = details.dataset.categoryId;
        state.root?.querySelectorAll('[data-category-details][open]').forEach(other => {
          if (other !== details) other.open = false;
        });
      }
      return;
    }
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'new-panel') return createPanel(button);
    if (action === 'select-panel') {
      state.panelId = button.dataset.id;
      state.draft = clone(state.data.panels.find(panel => panel.id === state.panelId) || null);
      state.expandedCategoryId = state.draft?.categories?.[0]?.id || null;
      state.advancedCategoryIds = new Set();
      return render();
    }
    if (action === 'save-panel') return savePanel(button);
    if (action === 'publish-panel') return publishPanel(button);
    if (action === 'delete-panel') return deletePanel();
    if (action === 'add-category') return addCategory();
    if (action === 'remove-category') {
      if (state.draft.categories.length <= 1) return notify(t().emptyCategory, true);
      const removedId = button.dataset.categoryId;
      state.draft.categories = state.draft.categories.filter(category => category.id !== removedId);
      state.advancedCategoryIds.delete(removedId);
      if (state.expandedCategoryId === removedId) state.expandedCategoryId = state.draft.categories[0]?.id || null;
      return render();
    }
    if (action === 'add-question') {
      const category = categoryById(button.dataset.categoryId);
      if (!category || category.questions.length >= 5) return;
      category.questions.push({ label: '', placeholder: '', style: 'paragraph', required: true, maxLength: 1000 });
      return render();
    }
    if (action === 'remove-question') {
      const category = categoryById(button.dataset.categoryId);
      if (!category) return;
      category.questions.splice(Number(button.dataset.index), 1);
      return render();
    }
    if (action === 'view-transcript') return showTranscript(button.dataset.id);
  }

  async function load(guildId) {
    const root = rootElement();
    if (!root || !guildId) return;
    bindRoot(root);
    if (state.guildId !== guildId) {
      state = { guildId, data: null, panelId: null, draft: null, busy: false, root, expandedCategoryId: undefined, advancedCategoryIds: new Set() };
    } else {
      state.root = root;
    }
    root.innerHTML = `<div class="ticket-loading-card">${esc(t().loading)}</div>`;
    try {
      await refreshData();
    } catch (error) {
      root.innerHTML = `<div class="ticket-empty">${esc(error.message || t().error)}</div>`;
    }
  }

  function reset() {
    state = { guildId: null, data: null, panelId: null, draft: null, busy: false, root: null, expandedCategoryId: undefined, advancedCategoryIds: new Set() };
  }

  window.TicketDashboard = { load, reset };
})();
