const DEFAULTS = { apiKey: '', baseUrl: 'http://localhost:3000/v1' };

document.addEventListener('DOMContentLoaded', async () => {
  const s = await chrome.storage.local.get(DEFAULTS);
  document.getElementById('apiKey').value = s.apiKey || '';
  document.getElementById('baseUrl').value = s.baseUrl || DEFAULTS.baseUrl;

  document.getElementById('save').addEventListener('click', async () => {
    const apiKey = document.getElementById('apiKey').value.trim();
    const baseUrl = document.getElementById('baseUrl').value.trim().replace(/\/+$/, '') || DEFAULTS.baseUrl;
    await chrome.storage.local.set({ apiKey, baseUrl });
    const msg = document.getElementById('msg');
    msg.textContent = 'Salvo.';
    setTimeout(() => { msg.textContent = ''; }, 1500);
  });
});
