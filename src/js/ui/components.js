// Componentes accesibles reutilizables. Req 10.2, 12.2
import { html, raw, $, $$, announce } from './dom.js';
import { PRIVACY_VERSION } from '../store/repository.js';

let seq = 0;
/** Campo con etiqueta visible, ayuda y zona de error enlazadas por aria-describedby. */
export function field({ name, label, type = 'text', value = '', required = false, hint = '', autocomplete = '', inputmode = '', options = null, attrs = '', id }) {
  const fid = id || `f-${name}-${++seq}`;
  const hintId = hint ? `${fid}-hint` : '';
  const errId = `${fid}-error`;
  const req = required ? html` <span class="req" aria-hidden="true">*</span>` : '';
  const describedby = [hintId, errId].filter(Boolean).join(' ');
  let control;
  if (options) {
    control = html`<select id="${fid}" name="${name}" ${raw(required ? 'required aria-required="true"' : '')} aria-describedby="${describedby}">
      ${options.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return html`<option value="${v}" ${raw(String(v) === String(value) ? 'selected' : '')}>${t}</option>`; })}
    </select>`;
  } else if (type === 'textarea') {
    control = html`<textarea id="${fid}" name="${name}" rows="4" ${raw(required ? 'required aria-required="true"' : '')} aria-describedby="${describedby}">${value}</textarea>`;
  } else {
    control = html`<input id="${fid}" name="${name}" type="${type}" value="${value}" ${raw(required ? 'required aria-required="true"' : '')} ${raw(autocomplete ? `autocomplete="${autocomplete}"` : '')} ${raw(inputmode ? `inputmode="${inputmode}"` : '')} aria-describedby="${describedby}" ${raw(attrs)}>`;
  }
  return html`<div class="field" data-field="${name}">
    <label for="${fid}">${label}${req}</label>
    ${hint ? html`<p class="hint" id="${hintId}">${hint}</p>` : ''}
    ${control}
    <p class="error" id="${errId}" hidden></p>
  </div>`;
}

/** Capa básica de información sobre protección de datos + casilla SIN marcar (Req 12.2, LOPDGDD art. 11). */
export function privacyNotice(entity, { purpose = 'Gestionar tu donación, emitir tu certificado fiscal y presentar la declaración informativa (modelo 182) ante la Agencia Tributaria.' } = {}) {
  return html`<section class="privacy-box" aria-labelledby="privacy-title">
    <h3 id="privacy-title">Información básica sobre protección de datos</h3>
    <dl class="privacy-table">
      <dt>Responsable</dt><dd>${entity.name} (NIF ${entity.nif})</dd>
      <dt>Finalidad</dt><dd>${purpose}</dd>
      <dt>Legitimación</dt><dd>Tu consentimiento y el cumplimiento de obligaciones legales (Ley 49/2002 y normativa tributaria).</dd>
      <dt>Destinatarios</dt><dd>Agencia Tributaria. No se ceden datos a terceros con otros fines.</dd>
      <dt>Derechos</dt><dd>Acceder, rectificar, suprimir, oponerte, limitar y portar tus datos desde <a href="#/mi-area">Mi área</a> o escribiendo a ${entity.email}.</dd>
      <dt>Más información</dt><dd><a href="#/legal/privacidad">Política de privacidad</a> (versión ${PRIVACY_VERSION}).</dd>
    </dl>
    <div class="field check" data-field="consent">
      <input type="checkbox" id="consent" name="consent" aria-describedby="consent-error" required aria-required="true">
      <label for="consent">He leído y acepto la <a href="#/legal/privacidad">política de privacidad</a> (versión ${PRIVACY_VERSION}). <span class="req" aria-hidden="true">*</span></label>
      <p class="error" id="consent-error" hidden></p>
    </div>
  </section>`;
}

export const requiredNote = () => html`<p class="hint">Los campos marcados con <span class="req" aria-hidden="true">*</span><span class="visually-hidden">asterisco</span> son obligatorios.</p>`;

/** Muestra errores en línea + resumen enfocable. errors: { campo: mensaje } */
export function showErrors(form, errors) {
  clearErrors(form);
  const entries = Object.entries(errors);
  if (!entries.length) return;
  let summary = $('.error-summary', form);
  if (!summary) { summary = document.createElement('div'); summary.className = 'error-summary'; summary.tabIndex = -1; summary.setAttribute('role', 'alert'); form.prepend(summary); }
  const items = entries.map(([name, msg]) => {
    const wrap = $(`[data-field="${name}"]`, form);
    const input = wrap?.querySelector('input,select,textarea');
    const err = wrap?.querySelector('.error');
    if (err) { err.textContent = msg; err.hidden = false; }
    if (input) input.setAttribute('aria-invalid', 'true');
    return html`<li><a href="#${input?.id || ''}" data-focus="${input?.id || ''}">${msg}</a></li>`;
  });
  summary.innerHTML = String(html`<h2 class="h4">Revisa ${entries.length === 1 ? 'el siguiente campo' : `los siguientes ${entries.length} campos`}:</h2><ul>${items}</ul>`);
  summary.hidden = false;
  $$('[data-focus]', summary).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); document.getElementById(a.dataset.focus)?.focus(); }));
  summary.focus();
}
export function clearErrors(form) {
  $$('.error', form).forEach((e) => { e.hidden = true; e.textContent = ''; });
  $$('[aria-invalid]', form).forEach((e) => e.removeAttribute('aria-invalid'));
  const s = $('.error-summary', form); if (s) s.hidden = true;
}

export function notice(message, type = 'success') {
  const region = document.getElementById('toast');
  region.innerHTML = String(html`<div class="toast toast-${type}"><p>${message}</p></div>`);
  announce(message);
  clearTimeout(notice.t);
  notice.t = setTimeout(() => { region.innerHTML = ''; }, 6000);
}

export const badge = (text, kind = 'info') => html`<span class="badge badge-${kind}">${text}</span>`;

/** Bloque de lectura fácil (visible con el modo lectura fácil). Req 10.4 */
export const easyRead = (items) => html`<aside class="easy-read" aria-label="Resumen en lectura fácil"><h2 class="h4"><span aria-hidden="true">📖</span> En pocas palabras</h2><ul>${items.map((i) => html`<li>${i}</li>`)}</ul></aside>`;

export const PROVINCES = ['Álava', 'Albacete', 'Alicante', 'Almería', 'Asturias', 'Ávila', 'Badajoz', 'Barcelona', 'Bizkaia', 'Burgos', 'Cáceres', 'Cádiz', 'Cantabria', 'Castellón', 'Ceuta', 'Ciudad Real', 'Córdoba', 'A Coruña', 'Cuenca', 'Gipuzkoa', 'Girona', 'Granada', 'Guadalajara', 'Huelva', 'Huesca', 'Illes Balears', 'Jaén', 'León', 'Lleida', 'Lugo', 'Madrid', 'Málaga', 'Melilla', 'Murcia', 'Navarra', 'Ourense', 'Palencia', 'Las Palmas', 'Pontevedra', 'La Rioja', 'Salamanca', 'Santa Cruz de Tenerife', 'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Zamora', 'Zaragoza'];

/** Bloque de campos de persona donante (Req 2.1, 2.4). */
export function donorFields(d = {}) {
  const a = d.address || {};
  return html`
  <fieldset class="radio-group" data-field="type">
    <legend>Dono como</legend>
    <div class="radio-row">
      <label class="radio-card"><input type="radio" name="type" value="F" ${raw(d.type !== 'J' ? 'checked' : '')}> Persona física</label>
      <label class="radio-card"><input type="radio" name="type" value="J" ${raw(d.type === 'J' ? 'checked' : '')}> Empresa o entidad</label>
    </div>
  </fieldset>
  <div class="grid-2 only-F">
    ${field({ name: 'firstName', label: 'Nombre', value: d.firstName, required: true, autocomplete: 'given-name' })}
    ${field({ name: 'lastName1', label: 'Primer apellido', value: d.lastName1, required: true, autocomplete: 'family-name' })}
    ${field({ name: 'lastName2', label: 'Segundo apellido', value: d.lastName2, autocomplete: 'additional-name' })}
  </div>
  <div class="only-J" hidden>${field({ name: 'businessName', label: 'Razón social', value: d.businessName, required: true, autocomplete: 'organization' })}</div>
  ${field({ name: 'nif', label: 'NIF', value: d.nif, required: true, hint: 'DNI, NIE o NIF de la entidad. Lo necesitamos para tu certificado y para Hacienda. Ejemplo: 12345678Z', autocomplete: 'off', attrs: 'maxlength="12" spellcheck="false"' })}
  ${field({ name: 'street', label: 'Domicilio fiscal (calle y número)', value: a.street, required: true, autocomplete: 'street-address' })}
  <div class="grid-3">
    ${field({ name: 'postalCode', label: 'Código postal', value: a.postalCode, required: true, autocomplete: 'postal-code', inputmode: 'numeric', attrs: 'maxlength="5" pattern="[0-9]{5}"' })}
    ${field({ name: 'city', label: 'Municipio', value: a.city, required: true, autocomplete: 'address-level2' })}
    ${field({ name: 'province', label: 'Provincia', value: a.province || '', options: [['', 'Selecciona…'], ...PROVINCES.map((p) => [p, p])] })}
  </div>
  ${field({ name: 'email', label: 'Correo electrónico (opcional)', type: 'email', value: d.email, autocomplete: 'email', hint: 'Solo para enviarte el certificado. No es obligatorio.' })}`;
}

/** Alterna campos de persona física / jurídica. */
export function bindDonorType(form) {
  const update = () => {
    const isJ = form.querySelector('input[name="type"]:checked')?.value === 'J';
    $$('.only-F', form).forEach((el) => { el.hidden = isJ; $$('input', el).forEach((i) => { i.disabled = isJ; }); });
    $$('.only-J', form).forEach((el) => { el.hidden = !isJ; $$('input', el).forEach((i) => { i.disabled = !isJ; }); });
  };
  $$('input[name="type"]', form).forEach((r) => r.addEventListener('change', update));
  update();
}

export function donorFromForm(v) {
  return { type: v.type, firstName: v.firstName, lastName1: v.lastName1, lastName2: v.lastName2, businessName: v.businessName, nif: v.nif, email: v.email,
    address: { street: v.street, postalCode: v.postalCode, city: v.city, province: v.province }, consent: v.consent };
}
