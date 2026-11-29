// tiophill content script — identifica campos e preenche com dados sintéticos.
(() => {
  if (window.__tiophillReady) return;
  window.__tiophillReady = true;

  const FILLABLE_TYPES = new Set([
    'text', 'email', 'tel', 'search', 'url', 'number', 'date', 'month', 'password', ''
  ]);

  function labelText(el) {
    try {
      if (el.labels && el.labels.length) {
        return Array.from(el.labels).map((l) => l.innerText || '').join(' ');
      }
      if (el.id) {
        const lab = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
        if (lab) return lab.innerText || '';
      }
      const wrap = el.closest('label');
      if (wrap) return wrap.innerText || '';
    } catch (_) { /* ignore */ }
    return '';
  }

  function shortLabel(el) {
    const raw = labelText(el)
      || el.getAttribute('placeholder')
      || el.getAttribute('aria-label')
      || el.getAttribute('name')
      || el.id
      || '';
    return String(raw).replace(/\s+/g, ' ').trim().slice(0, 40);
  }

  function isVisible(el) {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isFillable(el) {
    if (el.disabled || el.readOnly) return false;
    if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return isVisible(el);
    if (el.tagName !== 'INPUT') return false;
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (!FILLABLE_TYPES.has(type)) return false;
    return isVisible(el);
  }

  function classify(el) {
    const s = [
      el.getAttribute('type'),
      el.name,
      el.id,
      el.placeholder,
      el.getAttribute('aria-label'),
      el.autocomplete,
      labelText(el),
    ].filter(Boolean).join(' ').toLowerCase();

    if (/cvv|cvc|codigo.?de.?seguranca|cod.?seguranca|security.?code/.test(s)) return 'cardCvv';
    if (/validade|expiry|expira|vencimento/.test(s)) return 'cardExpiry';
    if (/titular|nome.?no.?cart|cardholder|nome.?do.?cart/.test(s)) return 'cardName';
    if (/cart[aã]o|card.?number|cc-number|credit.?card/.test(s)) return 'cardNumber';
    if (/cnpj/.test(s)) return 'cnpj';
    if (/cpf/.test(s)) return 'cpf';
    if (el.getAttribute('type') === 'email' || /e-?mail/.test(s)) return 'email';
    if (el.getAttribute('type') === 'tel' || /telefone|fone|celular|whatsapp|mobile|phone|\btel\b/.test(s)) return 'phone';
    if (el.getAttribute('type') === 'date' || /nascimento|birth|data.?de.?nasc|dob/.test(s)) return 'birthdate';
    if (/\bcep\b|postal|zip/.test(s)) return 'cep';
    if (/bairro|neighborhood|district/.test(s)) return 'bairro';
    if (/complemento|complement/.test(s)) return 'complemento';
    if (/numero|n[uú]mero|address.?number|\bnumber\b/.test(s)) return 'numero';
    if (/cidade|city|municipio/.test(s)) return 'cidade';
    if (/\buf\b|\bestado\b|\bstate\b/.test(s)) return 'uf';
    if (/logradouro|endere[cç]o|rua|street|address|avenida|road/.test(s)) return 'logradouro';
    if (/sobrenome|surname|last.?name|apellido/.test(s)) return 'lastName';
    if (/primeiro.?nome|first.?name|given.?name/.test(s)) return 'firstName';
    if (/\bnome\b|\bname\b|full.?name|completo/.test(s)) return 'fullName';
    return null;
  }

  let counter = 0;
  function collect() {
    const els = document.querySelectorAll('input, textarea, select');
    const fields = [];
    els.forEach((el) => {
      if (!isFillable(el)) return;
      const ref = String(counter++);
      el.setAttribute('data-tiophill-ref', ref);
      const type = (el.getAttribute('type') || el.tagName.toLowerCase()).toLowerCase();
      fields.push({ ref, kind: classify(el), type, label: shortLabel(el) });
    });
    return fields;
  }

  function setValue(el, value) {
    const tag = el.tagName;
    const proto = tag === 'TEXTAREA' ? HTMLTextAreaElement.prototype
                : tag === 'SELECT' ? HTMLSelectElement.prototype
                : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(el, value); else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  function fill(assignments) {
    const filledRefs = [];
    for (const a of assignments) {
      const el = document.querySelector('[data-tiophill-ref="' + a.ref + '"]');
      if (!el) continue;
      try {
        if (el.tagName === 'SELECT') {
          const target = String(a.value).toLowerCase();
          const opt = Array.from(el.options).find((o) =>
            (o.value || '').toLowerCase() === target ||
            (o.text || '').trim().toLowerCase() === target
          );
          if (!opt) continue;
          setValue(el, opt.value);
        } else {
          setValue(el, String(a.value));
        }
        filledRefs.push(a.ref);
      } catch (_) { /* ignore */ }
    }
    return { filled: filledRefs.length, filledRefs };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || !msg.type) return undefined;
    if (msg.type === 'TIOPHILL_SCAN') {
      sendResponse({ fields: collect() });
      return true;
    }
    if (msg.type === 'TIOPHILL_FILL') {
      sendResponse(fill(msg.assignments || []));
      return true;
    }
    return undefined;
  });
})();
