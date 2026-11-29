const DEFAULTS = { apiKey: '', baseUrl: 'http://localhost:3000/v1' };

function normalizeBaseUrl(value) {
  const base = (value || DEFAULTS.baseUrl).trim().replace(/\/+$/, '');
  return base.endsWith('/v1') ? base : base + '/v1';
}

document.addEventListener('DOMContentLoaded', async () => {
  const s = await chrome.storage.local.get(DEFAULTS);
  document.getElementById('apiKey').value = s.apiKey || '';
  document.getElementById('baseUrl').value = normalizeBaseUrl(s.baseUrl);

  document.getElementById('save').addEventListener('click', async () => {
    const apiKey = document.getElementById('apiKey').value.trim();
    const baseUrl = normalizeBaseUrl(document.getElementById('baseUrl').value);
    document.getElementById('baseUrl').value = baseUrl;
    await chrome.storage.local.set({ apiKey, baseUrl });
    const msg = document.getElementById('msg');
    msg.textContent = 'Salvo.';
    setTimeout(() => { msg.textContent = ''; }, 1500);
  });

  document.getElementById('openDashboard').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
  });
});
