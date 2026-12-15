// Paso 2 del recorrido: la persona se registra y dona. Req 2, 3, 7.1, 8.5, 12.2
// Si la persona ya ha entrado en «Mi área», se usan sus datos guardados (Req 2.6–2.8).
import { html, $, $$, formData } from '../ui/dom.js';
import { getEntity, createDonor, createDonation, createPlan, findDonorByNif, setDonorAccess, acceptPrivacy, validateDonor, ValidationError, METHODS, PRIVACY_VERSION, today, getDonor } from '../store/repository.js';
import { field, privacyNotice, showErrors, donorFields, bindDonorType, donorFromForm, requiredNote, easyRead, notice } from '../ui/components.js';
import { parseAmountToCents, formatCents } from '../domain/money.js';
import { maskNif } from '../domain/mask.js';
import { AMOUNTS, taxSummary } from './public.js';
import { generateAccessCode, hashSecret } from '../store/crypto.js';
import { loginDonor, logoutDonor, donorSession } from '../store/session.js';
import { donorDisplayName, formatAddress } from '../domain/certificate.js';
import { render } from '../ui/router.js';

const FREQ = [['puntual', 'Una vez'], ['mensual', 'Cada mes'], ['trimestral', 'Cada trimestre'], ['anual', 'Cada año']];
let lastResult = null;

/** Persona donante con la sesión de «Mi área» iniciada (y no bloqueada). */
function sessionDonor() {
  const id = donorSession();
  const d = id && getDonor(id);
  return d && d.status !== 'bloqueado' ? d : null;
}

/** Bloque 2 para quien ya tiene sesión: sus datos guardados, sin volver a pedirlos (Req 2.6). */
const savedDataBlock = (me) => html`
  <fieldset><legend>2. Tus datos fiscales</legend>
    <p>Donarás como <strong>${donorDisplayName(me)}</strong>. Usaremos los datos guardados en tu área para emitir el certificado:</p>
    <dl class="kv">
      <dt>${me.type === 'J' ? 'Razón social' : 'Nombre y apellidos'}</dt><dd>${donorDisplayName(me)}</dd>
      <dt>NIF</dt><dd>${maskNif(me.nif)}</dd>
      <dt>Domicilio fiscal</dt><dd>${formatAddress(me.address)}</dd>
    </dl>
    <div class="btn-row"><a href="#/mi-area">Revisar mis datos en Mi área</a><button type="button" class="link-button" id="not-me">¿No eres tú? Cerrar sesión</button></div>
  </fieldset>`;

export function donateView({ query }) {
  const e = getEntity();
  const me = sessionDonor();
  const needsPrivacy = !me || me.consent?.version !== PRIVACY_VERSION; // Req 2.7
  const preset = Number(query.importe) || 20;
  const isPreset = AMOUNTS.some((a) => a.cents === preset * 100);
  const freq = FREQ.some(([v]) => v === query.frecuencia) ? query.frecuencia : 'puntual';
  const steps = me
    ? ['Elige cuánto dinero quieres dar.', 'Ya tenemos tus datos: no tienes que escribirlos.', 'Pulsa el botón Donar.']
    : ['Elige cuánto dinero quieres dar.', 'Escribe tu nombre, tu DNI y tu dirección. Hacienda los pide.', 'Marca la casilla para aceptar cómo cuidamos tus datos.', 'Pulsa el botón Donar.'];
  return {
    title: 'Haz una donación',
    html: html`<div class="container page-head">
      <h1>Haz una donación</h1>
      <p class="lead">${me ? `Hola, ${me.type === 'J' ? donorDisplayName(me) : me.firstName}: elige tu donación y listo, ya tenemos tus datos.` : 'Tres pasos y tendrás tu certificado para la declaración de la renta.'}</p>
      ${easyRead(steps)}
      ${e.law49 ? '' : html`<p class="alert alert-warn">Esta entidad no está acogida a la Ley 49/2002: las donaciones no darán derecho a deducción.</p>`}
      ${me ? '' : html`<p class="alert alert-info">¿Ya has donado antes? <a href="#/mi-area">Entra en Mi área</a> con tu NIF y tu código y no tendrás que volver a escribir tus datos.</p>`}
      <form id="donate-form" novalidate>
        ${requiredNote()}
        <fieldset><legend>1. Tu donación</legend>
          <fieldset class="radio-group" data-field="frequency"><legend class="h4">¿Con qué frecuencia?</legend><div class="radio-row">
            ${FREQ.map(([v, t]) => html`<label class="radio-card"><input type="radio" name="frequency" value="${v}" ${v === freq ? html`checked` : ''}> ${t}</label>`)}
          </div></fieldset>
          <fieldset class="radio-group" data-field="amount"><legend class="h4">¿Cuánto?</legend><div class="radio-row">
            ${AMOUNTS.map((a) => html`<label class="radio-card"><input type="radio" name="amountPreset" value="${a.cents / 100}" ${isPreset && a.cents === preset * 100 ? html`checked` : ''}> ${formatCents(a.cents)}</label>`)}
            <label class="radio-card"><input type="radio" name="amountPreset" value="otro" ${isPreset ? '' : html`checked`}> Otra cantidad</label>
          </div>
          <p class="amount-impact" id="impact" aria-live="polite"></p></fieldset>
          <div id="other-amount" ${isPreset ? html`hidden` : ''}>${field({ name: 'amountOther', label: 'Importe en euros', value: isPreset ? '' : String(preset), inputmode: 'decimal', hint: 'Mínimo 1 €. Ejemplo: 35 o 35,50', id: 'f-amountOther' })}</div>
          ${field({ name: 'method', label: 'Forma de pago', options: METHODS.filter((m) => m !== 'Efectivo'), value: 'Tarjeta', required: true })}
          <div class="tax-summary" id="tax" aria-live="polite"></div>
        </fieldset>
        ${me ? savedDataBlock(me) : html`<fieldset><legend>2. Tus datos fiscales</legend>
          <p class="hint">Solo pedimos lo que exige la Ley 49/2002 para emitir tu certificado y comunicarlo a Hacienda.</p>
          ${donorFields({})}
        </fieldset>`}
        <fieldset><legend>3. Confirmación</legend>
          ${needsPrivacy ? privacyNotice(e) : html`<p class="hint">Trataremos tus datos según la <a href="#/legal/privacidad">política de privacidad</a> (versión ${PRIVACY_VERSION}) que ya aceptaste.</p>`}
          <button class="btn btn-accent" type="submit" id="donate-submit">Donar</button>
        </fieldset>
      </form>
    </div>`,
    mount(root) {
      const form = $('#donate-form', root);
      if (!me) bindDonorType(form);
      $('#not-me', root)?.addEventListener('click', () => { logoutDonor(); notice('Has cerrado la sesión de Mi área.'); render(); });
      const amountCents = () => {
        const p = form.querySelector('input[name="amountPreset"]:checked')?.value;
        return p === 'otro' ? parseAmountToCents(form.amountOther.value) : Math.round(Number(p) * 100);
      };
      const update = () => {
        const other = form.querySelector('input[name="amountPreset"]:checked')?.value === 'otro';
        $('#other-amount', root).hidden = !other;
        const c = amountCents();
        const f = form.querySelector('input[name="frequency"]:checked').value;
        $('#impact', root).textContent = AMOUNTS.find((a) => a.cents === c)?.impact || '';
        $('#tax', root).innerHTML = String(taxSummary(Number.isNaN(c) ? 0 : c, f));
        $('#donate-submit', root).textContent = Number.isNaN(c) || c <= 0 ? 'Donar' : `Donar ${formatCents(c)}${f === 'puntual' ? '' : ' ' + FREQ.find(([v]) => v === f)[1].toLowerCase()}`;
      };
      $$('input[name="amountPreset"], input[name="frequency"]', form).forEach((i) => i.addEventListener('change', update));
      form.amountOther.addEventListener('input', update);
      update();

      /** Registra la donación (y el plan periódico si procede) para una persona donante existente. */
      const registerDonation = (donorId, cents, v) => {
        const date = today();
        const plan = v.frequency !== 'puntual' ? createPlan({ donorId, amountCents: cents, frequency: v.frequency, method: v.method, startDate: date }) : null;
        const donation = createDonation({ donorId, date, amountCents: cents, method: v.method, planId: plan?.id });
        return { donation, plan };
      };

      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const v = formData(form);
        const cents = amountCents();
        const errors = {};
        if (Number.isNaN(cents) || cents < 100) errors[form.querySelector('input[name="amountPreset"]:checked')?.value === 'otro' ? 'amountOther' : 'amount'] = 'Indica un importe de al menos 1 € con un máximo de 2 decimales.';

        // Persona con sesión iniciada: no se vuelven a pedir los datos (Req 2.6, 2.7)
        if (me) {
          if (needsPrivacy && !v.consent) errors.consent = 'Debes aceptar la política de privacidad vigente para continuar.';
          if (Object.keys(errors).length) { showErrors(form, errors); return; }
          try {
            if (needsPrivacy) acceptPrivacy(me.id);
            const { donation, plan } = registerDonation(me.id, cents, v);
            lastResult = { donorId: me.id, donationId: donation.id, code: null, plan: !!plan };
            location.hash = '#/gracias';
          } catch (err) { if (err instanceof ValidationError) showErrors(form, err.errors); else throw err; }
          return;
        }

        // Persona nueva: alta + donación
        const data = donorFromForm(v);
        if (findDonorByNif(data.nif)) { // Req 2.8: no se revelan los datos guardados
          showErrors(form, { ...errors, nif: 'Este NIF ya está registrado. Entra en «Mi área» con tu NIF y tu código de acceso y pulsa «Dona ahora»: no tendrás que volver a escribir tus datos.' });
          return;
        }
        const all = { ...errors, ...validateDonor({ ...data, requireConsent: true }).errors };
        if (Object.keys(all).length) { showErrors(form, all); return; }
        try {
          const donor = createDonor({ ...data, requireConsent: true }, { channel: 'web' });
          const code = generateAccessCode();
          await setDonorAccess(donor.id, await hashSecret(code));
          const { donation, plan } = registerDonation(donor.id, cents, v);
          loginDonor(donor.id);
          lastResult = { donorId: donor.id, donationId: donation.id, code, plan: !!plan };
          location.hash = '#/gracias';
        } catch (err) { if (err instanceof ValidationError) showErrors(form, err.errors); else throw err; }
      });
    },
  };
}

/** Paso 3: confirmación con certificado y, solo en el alta, el código de acceso (mostrado una vez). */
export function thanksView() {
  if (!lastResult) return { title: 'Gracias', html: html`<div class="container page-head"><h1>Gracias</h1><p>No hay ninguna donación reciente en esta sesión. <a href="#/mi-area">Accede a Mi área</a> para ver tus certificados.</p></div>` };
  const donor = getDonor(lastResult.donorId);
  const r = lastResult;
  return {
    title: 'Gracias por tu donación',
    html: html`<div class="container page-head">
      <h1>¡Gracias, ${donor.type === 'J' ? donorDisplayName(donor) : donor.firstName}!</h1>
      <p class="lead">Tu donación se ha registrado${r.plan ? ' y hemos activado tu donación periódica' : ''}. Ya puedes descargar tu certificado${r.code ? '' : ', y la tienes también en tu historial de Mi área'}.</p>
      ${r.code ? html`<div class="alert alert-success" role="status">
        <h2 class="h4">Tu código de acceso a «Mi área»</h2>
        <p>Guárdalo: lo necesitarás junto a tu NIF para descargar certificados, ver tu historial, gestionar tus datos y volver a donar sin escribirlos. <strong>No lo volveremos a mostrar</strong> (lo guardamos cifrado).</p>
        <p class="code-box" aria-label="Código: ${r.code.split('').join(' ')}">${r.code}</p>
        <div class="btn-row"><button type="button" class="btn btn-small btn-ghost" id="copy-code">Copiar código</button></div>
      </div>` : ''}
      <div class="btn-row">
        <a class="btn btn-accent" href="#/certificado/individual/${r.donationId}">Ver mi certificado</a>
        <a class="btn btn-ghost" href="#/mi-area">Ir a Mi área</a>
      </div>
    </div>`,
    mount(root) {
      $('#copy-code', root)?.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(r.code); $('#copy-code', root).textContent = 'Código copiado'; } catch { $('#copy-code', root).textContent = 'No se pudo copiar: anótalo'; }
      });
    },
  };
}
