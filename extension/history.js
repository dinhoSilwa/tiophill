// tiophill — histórico local de preenchimentos.
// Funções puras no topo (sem tocar chrome.*) para poderem ser importadas
// em testes; o acesso ao storage fica encapsulado nas funções de baixo.

export const HISTORY_KEY = 'tiophill.history';
export const SETTINGS_KEY = 'tiophill.settings';
export const DEFAULT_SETTINGS = { storeValues: true, retention: 500 };
export const MAX_RETENTION = 2000;

/* ---------- funções puras ---------- */

export function truncate(value, max) {
  const str = String(value ?? '');
  return str.length <= max ? str : str.slice(0, Math.max(0, max - 1)) + '…';
}

const KIND_LABELS = {
  cpf: 'CPF',
  cnpj: 'CNPJ',
  fullName: 'Nome completo',
  firstName: 'Nome',
  lastName: 'Sobrenome',
  email: 'E-mail',
  phone: 'Telefone',
  birthdate: 'Data de nascimento',
  cep: 'CEP',
  logradouro: 'Logradouro',
  numero: 'Número',
  complemento: 'Complemento',
  bairro: 'Bairro',
  cidade: 'Cidade',
  uf: 'UF',
  cardNumber: 'Cartão',
  cardExpiry: 'Validade',
  cardCvv: 'CVV',
  cardName: 'Titular do cartão',
};

export function kindLabel(kind) {
  return KIND_LABELS[kind] || kind || 'Campo';
}

export function originOfUrl(url) {
  try { return new URL(url).origin; } catch (_) { return ''; }
}

export function eventOrigin(event) {
  return event.origin || originOfUrl(event.url || '');
}

export function eventTitle(event) {
  return event.title || eventOrigin(event) || '—';
}

export function dayKey(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dayLabel(key) {
  if (!key) return '—';
  const [y, m, d] = key.split('-').map(Number);
  const keyDate = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((today.getTime() - keyDate.getTime()) / 86400000);
  if (days === 0) return 'Hoje';
  if (days === 1) return 'Ontem';
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  }).format(keyDate);
}

export function groupByDay(events) {
  const groups = new Map();
  for (const event of events) {
    const key = dayKey(event.at);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(event);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([key, list]) => ({ key, label: dayLabel(key), events: list }));
}

export function computeKpis(events) {
  let totalFields = 0;
  const sites = new Set();
  let lastFillAt = null;
  for (const event of events) {
    totalFields += Number.isFinite(event.filled)
      ? event.filled
      : (Array.isArray(event.fields) ? event.fields.length : 0);
    const site = eventOrigin(event);
    if (site) sites.add(site);
    if (event.at && (!lastFillAt || event.at > lastFillAt)) lastFillAt = event.at;
  }
  return { totalFills: events.length, totalFields, distinctSites: sites.size, lastFillAt };
}

export function dailyCounts(events, days = 14, now = new Date()) {
  const counts = new Map();
  for (const event of events) {
    const key = dayKey(event.at);
    if (key) counts.set(key, (counts.get(key) || 0) + 1);
  }
  const out = [];
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const key = dayKey(d.toISOString());
    out.push({
      key,
      short: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
      full: new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(d),
      count: counts.get(key) || 0,
    });
  }
  return out;
}

export function matchesQuery(event, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  const parts = [event.title, event.url, eventOrigin(event)];
  for (const field of event.fields || []) {
    parts.push(field.label, field.value, kindLabel(field.kind));
  }
  const haystack = parts.filter(Boolean).join(' ').toLowerCase();
  return q.split(/\s+/).every((token) => haystack.includes(token));
}

export function filterEvents(events, { query = '', site = '' } = {}) {
  return events.filter((event) =>
    (!site || eventOrigin(event) === site) && matchesQuery(event, query));
}

export function formatDateTimeBR(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(d);
}

export function formatTimeBR(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(d);
}

export function formatRelativeBR(iso, now = Date.now()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Math.max(0, now - d.getTime());
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'agora há pouco';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `há ${days} d`;
  return formatDateTimeBR(iso);
}

/* ---------- storage (chrome.storage.local) ---------- */

function clampRetention(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_SETTINGS.retention;
  return Math.min(MAX_RETENTION, Math.max(1, Math.round(n)));
}

export async function getHistorySettings() {
  const data = await chrome.storage.local.get({ [SETTINGS_KEY]: DEFAULT_SETTINGS });
  const stored = data[SETTINGS_KEY] || {};
  return {
    storeValues: stored.storeValues === undefined
      ? DEFAULT_SETTINGS.storeValues
      : Boolean(stored.storeValues),
    retention: clampRetention(
      stored.retention === undefined ? DEFAULT_SETTINGS.retention : stored.retention,
    ),
  };
}

export async function saveHistorySettings(patch) {
  const next = { ...(await getHistorySettings()), ...patch };
  next.retention = clampRetention(next.retention);
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

export async function readHistory() {
  const data = await chrome.storage.local.get({ [HISTORY_KEY]: [] });
  return Array.isArray(data[HISTORY_KEY]) ? data[HISTORY_KEY] : [];
}

async function performWrite(mutator) {
  const settings = await getHistorySettings();
  const data = await chrome.storage.local.get({ [HISTORY_KEY]: [] });
  const current = Array.isArray(data[HISTORY_KEY]) ? data[HISTORY_KEY] : [];
  const mutated = mutator(current.slice());
  const next = (Array.isArray(mutated) ? mutated : current).slice(0, settings.retention);
  try {
    await chrome.storage.local.set({ [HISTORY_KEY]: next });
  } catch (err) {
    // Cota (~10MB): descarta metade e tenta uma vez.
    const half = next.slice(0, Math.max(1, Math.floor(next.length / 2)));
    await chrome.storage.local.set({ [HISTORY_KEY]: half });
    return half;
  }
  return next;
}

let writeQueue = Promise.resolve();

/** Serializa leitura-modificação-escrita no contexto atual (popup ou painel). */
export function withHistory(mutator) {
  const run = () => performWrite(mutator);
  const result = writeQueue.then(run, run);
  writeQueue = result.then(() => undefined, () => undefined);
  return result;
}

export function addEvent(event) {
  return withHistory((list) => [event, ...list]);
}

export function clearHistory() {
  return withHistory(() => []);
}
