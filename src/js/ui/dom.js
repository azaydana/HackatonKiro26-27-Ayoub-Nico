// Plantillas HTML con escape automático (prevención de XSS).
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class SafeHtml { constructor(v) { this.value = v; } toString() { return this.value; } }
export const raw = (v) => new SafeHtml(String(v));
const fmt = (v) => (v instanceof SafeHtml ? v.value : Array.isArray(v) ? v.map(fmt).join('') : v == null || v === false ? '' : escapeHtml(v));

/** html`<p>${valor}</p>` escapa los valores; usa raw() solo para HTML de confianza. */
export function html(strings, ...values) {
  let out = '';
  strings.forEach((s, i) => { out += s; if (i < values.length) out += fmt(values[i]); });
  return new SafeHtml(out);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function announce(message) {
  const el = document.getElementById('sr-announcer');
  if (!el) return;
  el.textContent = '';
  setTimeout(() => { el.textContent = message; }, 50);
}

/** Lee un formulario como objeto plano (checkbox → boolean). */
export function formData(form) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled) continue;
    if (el.type === 'checkbox') out[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; }
    else out[el.name] = el.value.trim();
  }
  return out;
}
