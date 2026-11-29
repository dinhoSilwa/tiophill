import {
  HISTORY_KEY,
  SETTINGS_KEY,
  clearHistory,
  computeKpis,
  dailyCounts,
  eventOrigin,
  eventTitle,
  filterEvents,
  formatDateTimeBR,
  formatRelativeBR,
  formatTimeBR,
  getHistorySettings,
  groupByDay,
  kindLabel,
  readHistory,
  saveHistorySettings,
} from './history.js';

const $ = (id) => document.getElementById(id);

const state = {
  events: [],
  query: '',
  site: '',
  settings: { storeValues: true, retention: 500 },
};

// Cria elementos sempre via textContent — dados vindos das páginas nunca
// viram HTML (evita XSS no painel).
function h(tag, props = {}, children = []) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null) continue;
    if (key === 'class') el.className = value;
    else if (key === 'text') el.textContent = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key === 'style') Object.assign(el.style, value);
    else el.setAttribute(key, value);
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined) continue;
    el.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return el;
}

function render() {
  renderKpis();
  renderChart();
  renderSiteOptions();
  renderList();
}

function renderKpis() {
  const kpis = computeKpis(state.events);
  $('kpiFills').textContent = kpis.totalFills.toLocaleString('pt-BR');
  $('kpiFields').textContent = kpis.totalFields.toLocaleString('pt-BR');
  $('kpiSites').textContent = kpis.distinctSites.toLocaleString('pt-BR');
  $('kpiLast').textContent = kpis.lastFillAt ? formatRelativeBR(kpis.lastFillAt) : '—';
  $('kpiLast').title = kpis.lastFillAt ? formatDateTimeBR(kpis.lastFillAt) : '';
  $('kpiLastAt').textContent = kpis.lastFillAt ? formatDateTimeBR(kpis.lastFillAt) : 'sem registros';
}

function renderChart() {
  const days = dailyCounts(state.events, 14);
  const max = Math.max(1, ...days.map((d) => d.count));
  const chart = $('chart');
  chart.textContent = '';
  for (const day of days) {
    const bar = h('div', {
      class: 'chart__bar',
      title: day.full + ': ' + day.count + ' preenchimento(s)',
      style: { height: (day.count ? Math.round((day.count / max) * 96) : 2) + 'px' },
    });
    if (!day.count) bar.dataset.empty = 'true';
    chart.append(h('div', { class: 'chart__col' }, [
      bar,
      h('span', { class: 'chart__label', text: day.short }),
    ]));
  }
  chart.setAttribute('aria-label',
    'Preenchimentos nos últimos 14 dias: ' + days.map((d) => d.count).join(', '));
}

function renderSiteOptions() {
  const select = $('siteFilter');
  const sites = [...new Set(state.events.map(eventOrigin).filter(Boolean))].sort();
  if (state.site && !sites.includes(state.site)) state.site = '';
  select.textContent = '';
  select.append(h('option', { value: '' }, 'Todos os sites'));
  for (const site of sites) {
    select.append(h('option', { value: site }, site.replace(/^https?:\/\//, '')));
  }
  select.value = state.site;
}

function renderList() {
  const filtered = filterEvents(state.events, state);
  const historyEl = $('history');
  historyEl.textContent = '';
  const isEmpty = state.events.length === 0;
  $('empty').hidden = !isEmpty;
  $('noResults').hidden = isEmpty || filtered.length > 0;
  historyEl.hidden = isEmpty || filtered.length === 0;
  if (isEmpty || filtered.length === 0) return;

  for (const group of groupByDay(filtered)) {
    historyEl.append(h('section', { class: 'day-group' }, [
      h('h2', { class: 'day-group__title', text: group.label }),
      ...group.events.map(entryNode),
    ]));
  }
}

function entryNode(event) {
  const fields = Array.isArray(event.fields) ? event.fields : [];
  const matched = Number.isFinite(event.matched) ? event.matched : '?';
  const filled = Number.isFinite(event.filled) ? event.filled : fields.length;
  const summary = h('summary', {}, [
    h('span', { class: 'entry__time', text: formatTimeBR(event.at) }),
    h('span', { class: 'entry__title', text: eventTitle(event), title: event.url || '' }),
    h('span', {
      class: 'entry__meta',
      text: filled + '/' + matched + ' campo(s) · ' + formatRelativeBR(event.at),
    }),
  ]);

  const body = fields.length
    ? h('div', { class: 'entry__fields' }, fields.map((field) =>
        h('div', { class: 'field-row' }, [
          h('span', { class: 'field-row__label', text: field.label || kindLabel(field.kind) }),
          field.value !== undefined && field.value !== null
            ? h('span', { class: 'field-row__value', text: field.value })
            : h('span', {
                class: 'field-row__value field-row__value--off',
                text: '(valor não armazenado)',
              }),
        ])))
    : h('div', { class: 'entry__fields' }, [
        h('p', { class: 'muted', text: 'Nenhum campo registrado neste preenchimento.' }),
      ]);

  return h('details', { class: 'entry' }, [summary, body]);
}

async function onExport() {
  const blob = new Blob([JSON.stringify(state.events, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
  const link = h('a', { href: url, download: 'tiophill-historico-' + stamp + '.json' });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function onClear() {
  if (!confirm('Apagar todo o histórico? Esta ação não pode ser desfeita.')) return;
  await clearHistory();
  state.events = [];
  render();
}

async function onStoreValuesToggle() {
  const storeValues = $('storeValues').checked;
  state.settings = await saveHistorySettings({ storeValues });
}

async function onRetentionChange() {
  const next = await saveHistorySettings({ retention: $('retention').value });
  state.settings = next;
  $('retention').value = next.retention;
}

function bind() {
  $('search').addEventListener('input', (e) => {
    state.query = e.target.value;
    renderList();
  });
  $('siteFilter').addEventListener('change', (e) => {
    state.site = e.target.value;
    renderList();
  });
  $('export').addEventListener('click', onExport);
  $('clear').addEventListener('click', onClear);
  $('storeValues').addEventListener('change', onStoreValuesToggle);
  $('retention').addEventListener('change', onRetentionChange);
  $('openOptions').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
  $('closeTab').addEventListener('click', () => {
    window.close();
    chrome.tabs.getCurrent((tab) => { if (tab) chrome.tabs.remove(tab.id); });
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes[HISTORY_KEY]) {
      state.events = Array.isArray(changes[HISTORY_KEY].newValue)
        ? changes[HISTORY_KEY].newValue
        : [];
      render();
    }
    if (changes[SETTINGS_KEY] && changes[SETTINGS_KEY].newValue) {
      const settings = changes[SETTINGS_KEY].newValue;
      $('storeValues').checked = settings.storeValues !== false;
      $('retention').value = settings.retention || 500;
    }
  });
}

async function init() {
  state.settings = await getHistorySettings();
  state.events = await readHistory();
  $('storeValues').checked = state.settings.storeValues;
  $('retention').value = state.settings.retention;
  bind();
  render();
}

init();
