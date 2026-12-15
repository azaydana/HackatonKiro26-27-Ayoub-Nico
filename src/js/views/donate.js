// Paso 2 del recorrido: la persona se registra y dona. Req 2, 3, 7.1, 8.5, 12.2, 14
// Si la persona ya ha entrado en «Mi área», se usan sus datos guardados (Req 2.6–2.8).
import { html, $, $$, formData, announce } from '../ui/dom.js';
import { getEntity, createDonor, createDonation, createPlan, findDonorByNif, setDonorAccess, acceptPrivacy, validateDonor, ValidationError, PRIVACY_VERSION, today, getDonor } from '../store/repository.js';
import { field, privacyNotice, showErrors, clearErrors, donorFields, bindDonorType, donorFromForm, requiredNote, easyRead, notice } from '../ui/components.js';
import { parseAmountToCents, formatCents } from '../domain/money.js';
import { maskNif } from '../domain/mask.js';
import { authorize, validateCard, validateIban, validateMobile, detectBrand, formatCardNumber, formatIban, sepaCreditorId, TEST_MODE } from '../domain/payments.js';
import { AMOUNTS, taxSummary } from './public.js';
import { generateAccessCode, hashSecret } from '../store/crypto.js';
import { loginDonor, logoutDonor, donorSession } from '../store/session.js';
import { donorDisplayName, formatAddress } from '../domain/certificate.js';
import { render } from '../ui/router.js';

const FREQ = [['puntual', 'Una vez'], ['mensual', 'Cada mes'], ['trimestral', 'Cada trimestre'], ['anual', 'Cada año']];
let lastResult = null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Persona donante con la sesión de «Mi área» iniciada (y no bloqueada). */
function sessionDonor() {
  const id = donorSession();
  const d = id && getDonor(id);
  return d && d.status !== 'bloqueado' ? d : null;
}

const ICONS = {
  Tarjeta: 'M3 6h18v12H3zM3 10h18M7 15h4',
  Bizum: 'M8 3h8v18H8zM11 18h2',
  Domiciliación: 'M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18',
};
const icon = (m) => html`<svg class="pay-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${ICONS[m]}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
const lock = html`<svg class="pay-icon-sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;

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

/** Paso 3: pasarela de pago (Req 14). */
const paymentBlock = (e, needsPrivacy) => html`
  <fieldset class="payment"><legend>3. Pago seguro</legend>
    <p class="secure-line" id="pay-secure">${lock} <span>Conexión cifrada. <strong>No guardamos los datos de tu tarjeta</strong>: solo los 4 últimos dígitos y la referencia del pago.</span>
      ${TEST_MODE ? html`<span class="badge badge-warn test-badge">Modo pruebas</span>` : ''}</p>
    <fieldset class="radio-group" data-field="method"><legend class="h4">Elige cómo pagar</legend>
      <div class="pay-methods">
        <label class="pay-method"><input type="radio" name="method" value="Tarjeta" checked> ${icon('Tarjeta')}<span><strong>Tarjeta</strong><span class="pay-sub">Visa · Mastercard</span></span></label>
        <label class="pay-method" id="pm-bizum"><input type="radio" name="method" value="Bizum"> ${icon('Bizum')}<span><strong>Bizum</strong><span class="pay-sub" id="bizum-note">Con tu móvil</span></span></label>
        <label class="pay-method"><input type="radio" name="method" value="Domiciliación"> ${icon('Domiciliación')}<span><strong>Domiciliación</strong><span class="pay-sub">Recibo SEPA en tu cuenta</span></span></label>
      </div>
    </fieldset>

    <div class="pay-panel" data-pay="Tarjeta">
      ${field({ name: 'cardName', label: 'Titular de la tarjeta', required: true, autocomplete: 'cc-name' })}
      <div class="field" data-field="cardNumber">
        <label for="f-cardNumber">Número de tarjeta <span class="req" aria-hidden="true">*</span> <span class="card-brand" id="card-brand" aria-live="polite"></span></label>
        <input id="f-cardNumber" name="cardNumber" type="text" inputmode="numeric" autocomplete="cc-number" maxlength="23" required aria-required="true" aria-describedby="f-cardNumber-error" spellcheck="false">
        <p class="error" id="f-cardNumber-error" hidden></p>
      </div>
      <div class="grid-2">
        ${field({ name: 'cardExpiry', label: 'Caducidad', required: true, autocomplete: 'cc-exp', inputmode: 'numeric', hint: 'Mes y año: MM/AA', attrs: 'maxlength="7"' })}
        ${field({ name: 'cardCvc', label: 'CVC', required: true, autocomplete: 'cc-csc', inputmode: 'numeric', hint: '3 dígitos del reverso', attrs: 'maxlength="4"' })}
      </div>
      ${TEST_MODE ? html`<p class="hint test-cards"><strong>Tarjetas de prueba:</strong> 4242 4242 4242 4242 (aprobada) · 4000 0000 0000 0002 (rechazada). Cualquier fecha futura y CVC de 3 cifras.</p>` : ''}
    </div>

    <div class="pay-panel" data-pay="Bizum" hidden>
      ${field({ name: 'bizumPhone', label: 'Móvil asociado a Bizum', type: 'tel', required: true, autocomplete: 'tel-national', inputmode: 'tel', hint: 'Recibirás la solicitud de pago en la app de tu banco. No guardamos tu número.' })}
    </div>

    <div class="pay-panel" data-pay="Domiciliación" hidden>
      ${field({ name: 'ibanHolder', label: 'Titular de la cuenta', required: true, autocomplete: 'name' })}
      ${field({ name: 'iban', label: 'IBAN', required: true, autocomplete: 'off', hint: TEST_MODE ? 'Ejemplo de pruebas: ES28 0000 0000 0012 3456 7890' : 'Empieza por ES y tiene 24 caracteres.', attrs: 'maxlength="34" spellcheck="false"' })}
      <div class="field check mandate" data-field="mandate">
        <input type="checkbox" id="mandate" name="mandate" aria-describedby="mandate-error" required aria-required="true">
        <label for="mandate"><strong>Orden de domiciliación SEPA.</strong> Autorizo a ${e.name} (identificador de acreedor ${sepaCreditorId(e.nif)}) a enviar órdenes a mi entidad financiera para adeudar mi cuenta, y a mi entidad a efectuar los adeudos conforme a esas órdenes. Tengo derecho a que mi entidad me reembolse en las 8 semanas siguientes a la fecha del adeudo. <span class="req" aria-hidden="true">*</span></label>
        <p class="error" id="mandate-error" hidden></p>
      </div>
    </div>

    ${needsPrivacy ? privacyNotice(e) : html`<p class="hint">Trataremos tus datos según la <a href="#/legal/privacidad">política de privacidad</a> (versión ${PRIVACY_VERSION}) que ya aceptaste.</p>`}
    <button class="btn btn-accent pay-button" type="submit" id="donate-submit">Pagar</button>
    <p class="pay-status" id="pay-status" role="status" aria-live="polite"></p>
  </fieldset>`;

export function donateView({ query }) {
  const e = getEntity();
  const me = sessionDonor();
  const needsPrivacy = !me || me.consent?.version !== PRIVACY_VERSION; // Req 2.7
  const preset = Number(query.importe) || 20;
  const isPreset = AMOUNTS.some((a) => a.cents === preset * 100);
  const freq = FREQ.some(([v]) => v === query.frecuencia) ? query.frecuencia : 'puntual';
  const steps = me
    ? ['Elige cuánto dinero quieres dar.', 'Ya tenemos tus datos: no tienes que escribirlos.', 'Elige cómo pagar y pulsa Pagar.']
    : ['Elige cuánto dinero quieres dar.', 'Escribe tu nombre, tu DNI y tu dirección. Hacienda los pide.', 'Elige cómo pagar: tarjeta, Bizum o recibo en tu banco.', 'Marca la casilla para aceptar cómo cuidamos tus datos y pulsa Pagar.'];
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
          <div class="tax-summary" id="tax" aria-live="polite"></div>
        </fieldset>
        ${me ? savedDataBlock(me) : html`<fieldset><legend>2. Tus datos fiscales</legend>
          <p class="hint">Solo pedimos lo que exige la Ley 49/2002 para emitir tu certificado y comunicarlo a Hacienda.</p>
          ${donorFields({})}
        </fieldset>`}
        ${paymentBlock(e, needsPrivacy)}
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
      const frequency = () => form.querySelector('input[name="frequency"]:checked').value;
      const method = () => form.querySelector('input[name="method"]:checked').value;

      // Muestra el panel del método elegido y desactiva los demás (sus campos no se envían)
      const showPanel = () => {
        const m = method();
        $$('.pay-panel', form).forEach((p) => {
          const on = p.dataset.pay === m;
          p.hidden = !on;
          $$('input,select', p).forEach((i) => { i.disabled = !on; });
        });
      };
      // Bizum solo para donaciones puntuales (Req 14.6)
      const syncBizum = () => {
        const periodic = frequency() !== 'puntual';
        const radio = form.querySelector('input[name="method"][value="Bizum"]');
        radio.disabled = periodic;
        $('#pm-bizum', root).classList.toggle('is-disabled', periodic);
        $('#bizum-note', root).textContent = periodic ? 'Solo para donaciones puntuales' : 'Con tu móvil';
        if (periodic && radio.checked) { form.querySelector('input[name="method"][value="Tarjeta"]').checked = true; announce('Bizum no admite cuotas periódicas: hemos seleccionado tarjeta.'); }
        showPanel();
      };
      const update = () => {
        $('#other-amount', root).hidden = form.querySelector('input[name="amountPreset"]:checked')?.value !== 'otro';
        const c = amountCents();
        const f = frequency();
        $('#impact', root).textContent = AMOUNTS.find((a) => a.cents === c)?.impact || '';
        $('#tax', root).innerHTML = String(taxSummary(Number.isNaN(c) ? 0 : c, f));
        $('#donate-submit', root).textContent = Number.isNaN(c) || c <= 0 ? 'Pagar' : `Pagar ${formatCents(c)}${f === 'puntual' ? '' : ' ' + FREQ.find(([v]) => v === f)[1].toLowerCase()}`;
      };
      $$('input[name="amountPreset"]', form).forEach((i) => i.addEventListener('change', update));
      $$('input[name="frequency"]', form).forEach((i) => i.addEventListener('change', () => { update(); syncBizum(); }));
      $$('input[name="method"]', form).forEach((i) => i.addEventListener('change', showPanel));
      form.amountOther.addEventListener('input', update);
      // Formato al escribir: número de tarjeta en bloques, caducidad MM/AA, IBAN en grupos de 4
      const num = form.cardNumber;
      num.addEventListener('input', () => { num.value = formatCardNumber(num.value); $('#card-brand', root).textContent = detectBrand(num.value); });
      form.cardExpiry.addEventListener('input', (ev) => {
        if (ev.inputType?.startsWith('delete')) return;
        const d = form.cardExpiry.value.replace(/\D/g, '').slice(0, 4);
        form.cardExpiry.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
      });
      form.iban.addEventListener('blur', () => { if (form.iban.value) form.iban.value = formatIban(form.iban.value); });
      update(); syncBizum();

      /** Valida los datos del método de pago elegido (Req 14.2, 14.5). */
      const paymentErrors = (v) => {
        if (v.method === 'Tarjeta') return validateCard({ name: v.cardName, number: v.cardNumber, expiry: v.cardExpiry, cvc: v.cardCvc });
        if (v.method === 'Bizum') return validateMobile(v.bizumPhone) ? {} : { bizumPhone: 'Indica un móvil español de 9 cifras (empieza por 6 o 7).' };
        const errs = {};
        if (!v.ibanHolder) errs.ibanHolder = 'Indica el titular de la cuenta.';
        const iv = validateIban(v.iban);
        if (!iv.valid) errs.iban = iv.reason;
        if (!v.mandate) errs.mandate = 'Debes aceptar la orden de domiciliación SEPA.';
        return errs;
      };

      /** Simula la comunicación con la pasarela con estados accesibles (Req 14.7). */
      const processPayment = async (v, cents) => {
        const btn = $('#donate-submit', root), status = $('#pay-status', root);
        btn.disabled = true; form.setAttribute('aria-busy', 'true'); btn.classList.add('is-loading');
        status.textContent = 'Conectando con la pasarela de pago segura…';
        await wait(700);
        status.textContent = v.method === 'Bizum' ? 'Confirmando el pago en la app de tu banco…' : v.method === 'Domiciliación' ? 'Registrando la orden de domiciliación…' : `Autorizando el pago de ${formatCents(cents)}…`;
        await wait(900);
        const result = authorize({ method: v.method, card: { number: v.cardNumber }, iban: v.iban, holder: v.ibanHolder });
        btn.disabled = false; form.removeAttribute('aria-busy'); btn.classList.remove('is-loading');
        status.textContent = result.ok ? 'Pago confirmado.' : 'El pago no se ha completado.';
        return result;
      };

      /** Registra la donación (y el plan periódico si procede) con el resumen del pago. */
      const registerDonation = (donorId, cents, v, payment) => {
        const date = today();
        const plan = v.frequency !== 'puntual' ? createPlan({ donorId, amountCents: cents, frequency: v.frequency, method: v.method, startDate: date, payment }) : null;
        const donation = createDonation({ donorId, date, amountCents: cents, method: v.method, planId: plan?.id, payment });
        return { donation, plan };
      };

      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (form.getAttribute('aria-busy') === 'true') return;
        clearErrors(form);
        $('#pay-status', root).textContent = '';
        const v = formData(form);
        const cents = amountCents();
        const errors = {};
        if (Number.isNaN(cents) || cents < 100) errors[form.querySelector('input[name="amountPreset"]:checked')?.value === 'otro' ? 'amountOther' : 'amount'] = 'Indica un importe de al menos 1 € con un máximo de 2 decimales.';
        Object.assign(errors, paymentErrors(v));

        let data = null;
        if (me) {
          if (needsPrivacy && !v.consent) errors.consent = 'Debes aceptar la política de privacidad vigente para continuar.';
        } else {
          data = donorFromForm(v);
          if (findDonorByNif(data.nif)) errors.nif = 'Este NIF ya está registrado. Entra en «Mi área» con tu NIF y tu código de acceso y pulsa «Dona ahora»: no tendrás que volver a escribir tus datos.'; // Req 2.8
          else Object.assign(errors, validateDonor({ ...data, requireConsent: true }).errors);
        }
        if (Object.keys(errors).length) { showErrors(form, errors); return; }

        const result = await processPayment(v, cents);
        if (!result.ok) { // no se registra nada si el pago falla
          const fieldName = v.method === 'Tarjeta' ? 'cardNumber' : v.method === 'Domiciliación' ? 'iban' : 'bizumPhone';
          showErrors(form, { [fieldName]: result.reason });
          return;
        }
        try {
          let donorId, code = null;
          if (me) {
            if (needsPrivacy) acceptPrivacy(me.id);
            donorId = me.id;
          } else {
            const donor = createDonor({ ...data, requireConsent: true }, { channel: 'web' });
            code = generateAccessCode();
            await setDonorAccess(donor.id, await hashSecret(code));
            loginDonor(donor.id);
            donorId = donor.id;
          }
          const { donation, plan } = registerDonation(donorId, cents, v, result.summary);
          lastResult = { donorId, donationId: donation.id, code, plan: !!plan, payment: result.summary, amountCents: cents, frequency: v.frequency };
          location.hash = '#/gracias';
        } catch (err) { if (err instanceof ValidationError) showErrors(form, err.errors); else throw err; }
      });
    },
  };
}

/** Paso 3: confirmación con certificado, justificante de pago y, solo en el alta, el código de acceso. */
export function thanksView() {
  if (!lastResult) return { title: 'Gracias', html: html`<div class="container page-head"><h1>Gracias</h1><p>No hay ninguna donación reciente en esta sesión. <a href="#/mi-area">Accede a Mi área</a> para ver tus certificados.</p></div>` };
  const donor = getDonor(lastResult.donorId);
  const r = lastResult;
  const p = r.payment || {};
  return {
    title: 'Gracias por tu donación',
    html: html`<div class="container page-head">
      <h1>¡Gracias, ${donor.type === 'J' ? donorDisplayName(donor) : donor.firstName}!</h1>
      <p class="lead">Tu donación se ha registrado${r.plan ? ' y hemos activado tu donación periódica' : ''}. Ya puedes descargar tu certificado${r.code ? '' : ', y la tienes también en tu historial de Mi área'}.</p>
      <section class="receipt" aria-labelledby="receipt-t">
        <h2 id="receipt-t" class="h4">Justificante de pago</h2>
        <dl class="kv">
          <dt>Importe</dt><dd>${formatCents(r.amountCents)}${r.frequency && r.frequency !== 'puntual' ? ` (${r.frequency})` : ''}</dd>
          <dt>Medio de pago</dt><dd>${p.label || ''}</dd>
          <dt>Referencia</dt><dd>${p.reference || ''}</dd>
          ${p.mandateRef ? html`<dt>Mandato SEPA</dt><dd>${p.mandateRef}</dd>` : ''}
          <dt>Estado</dt><dd><span class="badge badge-success">Pago confirmado</span></dd>
        </dl>
      </section>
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
