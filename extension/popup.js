import { addEvent, getHistorySettings, kindLabel } from './history.js';

const DEFAULTS = { apiKey: '', baseUrl: 'http://localhost:3000/v1' };
const $ = (id) => document.getElementById(id);

function normalizeBaseUrl(value) {
  const base = (value || DEFAULTS.baseUrl).trim().replace(/\/+$/, '');
  return base.endsWith('/v1') ? base : base + '/v1';
}

async function getSettings() {
  const s = await chrome.storage.local.get(DEFAULTS);
  return {
    apiKey: (s.apiKey || '').trim(),
    baseUrl: normalizeBaseUrl(s.baseUrl),
  };
}

async function fetchPessoa({ apiKey, baseUrl }) {
  const res = await fetch(baseUrl + '/pessoas', {
    headers: { 'x-api-key': apiKey, accept: 'application/json' },
  });
  if (!res.ok) {
    let detail = 'HTTP ' + res.status;
    try {
      const j = await res.json();
      if (j && j.error && j.error.message) detail = j.error.message;
    } catch (_) { /* ignore */ }
    if (res.status === 401) detail += ' — confira a API key nas opções.';
    throw new Error(detail);
  }
  return res.json();
}

function nationalPhone(e164) {
  let d = String(e164).replace(/\D/g, '');
  if (d.length === 13 && d.startsWith('55')) d = d.slice(2);
  return d;
}

function fmtDate(iso, type) {
  const p = String(iso).split('-');
  if (p.length !== 3) return iso;
  return type === 'date' ? p.join('-') : p[2] + '/' + p[1] + '/' + p[0];
}

function buildAssignments(fields, pessoa) {
  const tokens = String(pessoa.nome).trim().split(/\s+/);
  const first = tokens[0] || '';
  const last = tokens.slice(1).join(' ');
  const end = pessoa.endereco || {};
  const contatos = pessoa.contatos || {};
  const byKind = {
    cpf: pessoa.cpfFormatado,
    fullName: pessoa.nome,
    firstName: first,
    lastName: last,
    email: contatos.email,
    phone: contatos.telefone ? nationalPhone(contatos.telefone) : '',
    cep: end.cep,
    logradouro: end.logradouro,
    bairro: end.bairro,
    cidade: end.cidade,
    numero: end.numero,
    complemento: end.complemento,
    uf: end.uf,
  };
  const out = [];
  for (const f of fields) {
    if (!f.kind) continue;
    let value = byKind[f.kind];
    if (f.kind === 'birthdate') value = fmtDate(pessoa.dataNascimento, f.type);
    if (value !== undefined && value !== null && value !== '') {
      out.push({ ref: f.ref, value: String(value) });
    }
  }
  return out;
}

async function recordFill({ tab, fields, supported, assignments, filledRefs, filled }) {
  const settings = await getHistorySettings();
  let origin = '';
  try { origin = new URL(tab.url).origin; } catch (_) { /* aba sem URL acessível */ }
  const filledSet = new Set(filledRefs || []);
  const byRef = new Map(supported.map((f) => [f.ref, f]));
  const outFields = assignments
    .filter((a) => filledSet.has(a.ref))
    .slice(0, 100)
    .map((a) => {
      const f = byRef.get(a.ref) || {};
      const item = { kind: f.kind || null, label: f.label || kindLabel(f.kind) };
      if (settings.storeValues) item.value = a.value;
      return item;
    });
  await addEvent({
    id: 'fill_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8),
    at: new Date().toISOString(),
    origin,
    url: tab.url || '',
    title: tab.title || '',
    scan: fields.length,
    matched: supported.length,
    filled: Number.isFinite(filled) ? filled : outFields.length,
    storeValues: settings.storeValues,
    fields: outFields,
  });
}

async function runFill() {
  const statusEl = $('status');
  const btn = $('fill');
  btn.disabled = true;
  statusEl.className = 'status';
  statusEl.textContent = 'Lendo página...';
  try {
    const settings = await getSettings();
    if (!settings.apiKey) {
      statusEl.textContent = 'Defina a API key nas opções.';
      return;
    }
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) {
      statusEl.textContent = 'Nenhuma aba ativa.';
      return;
    }

    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    } catch (_) {
      statusEl.textContent = 'Não consigo acessar esta página.';
      return;
    }

    const scan = await chrome.tabs.sendMessage(tab.id, { type: 'TIOPHILL_SCAN' });
    const fields = (scan && scan.fields) || [];
    const supported = fields.filter((f) => f.kind);
    if (!supported.length) {
      statusEl.textContent = 'Nenhum campo reconhecido nesta página.';
      return;
    }

    statusEl.textContent = 'Gerando dados...';
    const pessoa = await fetchPessoa(settings);
    const assignments = buildAssignments(supported, pessoa);
    if (!assignments.length) {
      statusEl.textContent = 'Nada a preencher.';
      return;
    }

    const res = await chrome.tabs.sendMessage(tab.id, { type: 'TIOPHILL_FILL', assignments });
    try {
      // Histórico é best-effort: nunca deve quebrar a mensagem de sucesso.
      await recordFill({
        tab, fields, supported, assignments,
        filledRefs: res.filledRefs, filled: res.filled,
      });
    } catch (_) { /* ignore */ }
    statusEl.className = 'status ok';
    statusEl.textContent = 'Preenchidos ' + res.filled + ' de ' + assignments.length + ' campo(s).';
  } catch (err) {
    statusEl.className = 'status err';
    statusEl.textContent = 'Erro: ' + (err && err.message ? err.message : err);
  } finally {
    btn.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  $('fill').addEventListener('click', runFill);
  $('options').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
  $('dashboard').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
  });
});
