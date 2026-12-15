// Panel de la entidad (paso 4: la ONG ve su impacto). Req 1, 2, 3, 5, 7, 8, 9, 12.5
import { html, $, $$, formData } from '../ui/dom.js';
import * as repo from '../store/repository.js';
import { hashSecret, verifySecret, generateAccessCode } from '../store/crypto.js';
import { isAdmin, loginAdmin, logoutAdmin } from '../store/session.js';
import { field, showErrors, notice, badge, donorFields, bindDonorType, donorFromForm, requiredNote, easyRead } from '../ui/components.js';
import { table } from '../ui/table.js';
import { barChart } from '../ui/chart.js';
import { formatCents, parseAmountToCents } from '../domain/money.js';
import { maskNif } from '../domain/mask.js';
import { donorDisplayName, formatAddress } from '../domain/certificate.js';
import { dashboardStats, yearsWithDonations } from '../domain/stats.js';
import { totalsByYear, isRecurrent } from '../domain/deduction.js';
import { buildModelo182, modelo182Csv, toLatin1Bytes } from '../domain/modelo182.js';
import { downloadBytes, downloadText } from '../ui/download.js';
import { render } from '../ui/router.js';
import { renderSimulation } from './public.js';
import { paymentLabel } from '../domain/payments.js';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const NAV = [['/panel', 'Cuadro de mando'], ['/panel/entidad', 'Ficha de la entidad'], ['/panel/donantes', 'Donantes'], ['/panel/donaciones', 'Donaciones'], ['/panel/periodicas', 'Periódicas'], ['/panel/certificados', 'Certificados'], ['/panel/simulador', 'Simulador IRPF'], ['/panel/modelo-182', 'Modelo 182']];
const cy = () => new Date().getFullYear();
const yearOptions = () => { const ys = new Set([cy(), ...yearsWithDonations(repo.getDonations())]); return [...ys].sort((a, b) => b - a).map((y) => [y, String(y)]); };
const recurrentNow = (donorId, y = cy()) => isRecurrent(totalsByYear(repo.getDonations().filter((d) => d.donorId === donorId)), y);
const donorName = (id) => { const d = repo.getDonor(id); return d ? donorDisplayName(d) : '—'; };

/** Envía un formulario y muestra errores de validación accesibles. */
const handle = (form, fn) => form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  try { await fn(formData(form)); } catch (err) {
    if (err instanceof repo.ValidationError) showErrors(form, err.errors);
    else { notice(err.message, 'error'); console.error(err); }
  }
});

function layout(path, title, body, mountFn) {
  return {
    title: `${title} · Panel`,
    html: html`<div class="container panel-layout">
      <nav class="panel-nav" aria-label="Panel de la entidad"><ul>
        ${NAV.map(([href, label]) => html`<li><a href="#${href}">${label}</a></li>`)}
        <li><button type="button" class="btn btn-ghost btn-small" id="admin-logout">Cerrar sesión</button></li>
      </ul></nav>
      <div class="panel-main"><h1>${title}</h1>${body}</div>
    </div>`,
    mount(root, ctx) {
      $('#admin-logout', root).addEventListener('click', () => { logoutAdmin(); location.hash = '#/'; notice('Sesión del panel cerrada.'); });
      $$('.panel-nav a', root).forEach((a) => { if (a.getAttribute('href') === `#${path}`) a.setAttribute('aria-current', 'page'); });
      mountFn?.(root, ctx);
    },
  };
}

// ---------- Acceso (Req 12.5)
export function adminLogin() {
  const setup = !repo.getAdmin();
  return {
    title: setup ? 'Configurar el panel' : 'Acceso al panel',
    html: html`<div class="container page-head">
      <h1>${setup ? 'Configura la contraseña del panel' : 'Acceso al panel de la entidad'}</h1>
      <p class="lead">${setup ? 'Es la primera vez que entras. Crea una contraseña: se guardará cifrada (PBKDF2) y nunca en el código.' : 'Área reservada al personal de la entidad.'}</p>
      <form id="admin-form" class="card narrow" novalidate>
        ${field({ name: 'password', label: 'Contraseña', type: 'password', required: true, autocomplete: setup ? 'new-password' : 'current-password', hint: setup ? 'Mínimo 10 caracteres.' : '' })}
        ${setup ? field({ name: 'confirm', label: 'Repite la contraseña', type: 'password', required: true, autocomplete: 'new-password' }) : ''}
        <button class="btn" type="submit">${setup ? 'Guardar y entrar' : 'Entrar'}</button>
      </form>
    </div>`,
    mount(root) {
      handle($('#admin-form', root), async (v) => {
        if (setup) {
          const errors = {};
          if ((v.password || '').length < 10) errors.password = 'La contraseña debe tener al menos 10 caracteres.';
          else if (v.password !== v.confirm) errors.confirm = 'Las contraseñas no coinciden.';
          if (Object.keys(errors).length) throw new repo.ValidationError(errors);
          repo.setAdmin(await hashSecret(v.password));
        } else if (!(await verifySecret(v.password, repo.getAdmin()))) {
          throw new repo.ValidationError({ password: 'La contraseña no es correcta.' });
        }
        loginAdmin(); notice('Has entrado en el panel.'); render();
      });
    },
  };
}

// ---------- Cuadro de mando
export function dashboard({ query }) {
  const y = Number(query.anio) || cy();
  const s = dashboardStats({ donors: repo.getDonors(), donations: repo.getDonations(), plans: repo.getPlans(), year: y });
  const pending = repo.pendingAll().length;
  const recent = [...repo.getDonations()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const growth = s.growth == null ? '—' : `${s.growth >= 0 ? '+' : ''}${(s.growth * 100).toFixed(1).replace('.', ',')} %`;
  return layout('/panel', 'Cuadro de mando', html`
    ${easyRead(['Aquí ves cuánto dinero ha llegado este año.', 'Puedes ver quién dona y cuánto.', 'Desde el menú haces certificados y el modelo 182.'])}
    <form class="toolbar" id="year-form">${field({ name: 'anio', label: 'Ejercicio', options: yearOptions(), value: y })}</form>
    ${pending ? html`<p class="alert alert-warn">Hay <strong>${pending}</strong> cuotas periódicas pendientes de registrar. <a href="#/panel/periodicas">Revisar y registrar</a></p>` : ''}
    <div class="stats">
      <p class="stat"><span class="stat-value">${formatCents(s.totalCents)}</span><span class="stat-label">recaudado en ${y} (${growth} frente a ${y - 1})</span></p>
      <p class="stat"><span class="stat-value">${s.donations}</span><span class="stat-label">donaciones</span></p>
      <p class="stat"><span class="stat-value">${s.activeDonors}</span><span class="stat-label">donantes activos</span></p>
      <p class="stat"><span class="stat-value">${formatCents(s.averageCents)}</span><span class="stat-label">donación media</span></p>
      <p class="stat"><span class="stat-value">${s.recurrentDonors}</span><span class="stat-label">donantes recurrentes (deducción incrementada)</span></p>
      <p class="stat"><span class="stat-value">${s.activePlans}</span><span class="stat-label">donaciones periódicas activas</span></p>
    </div>
    <div class="split section">
      ${barChart({ title: `Recaudación mensual ${y}`, labels: MONTHS, values: s.monthly, id: 'monthly' })}
      ${table({ caption: 'Por forma de pago', columns: [{ key: 'm', label: 'Forma de pago' }, { key: 'v', label: 'Importe', align: 'right' }],
        rows: Object.entries(s.byMethod).sort((a, b) => b[1] - a[1]).map(([m, v]) => ({ m, v: formatCents(v) })), empty: 'Sin donaciones en el ejercicio.' })}
    </div>
    ${table({ caption: 'Últimas donaciones', columns: [{ key: 'date', label: 'Fecha' }, { key: 'donor', label: 'Donante', render: (d) => donorName(d.donorId) }, { key: 'amount', label: 'Importe', align: 'right', render: (d) => formatCents(d.amountCents) }, { key: 'method', label: 'Forma de pago' }], rows: recent })}
    <div class="btn-row"><a class="btn" href="#/panel/donaciones">Registrar donación</a><a class="btn btn-ghost" href="#/panel/donantes/nuevo">Alta de donante</a></div>
  `, (root) => { $('#year-form select', root).addEventListener('change', (e) => { location.hash = `#/panel?anio=${e.target.value}`; }); });
}

// ---------- Ficha de la entidad (Req 1)
export function entityView() {
  const e = repo.getEntity();
  return layout('/panel/entidad', 'Ficha de la entidad', html`
    <form id="entity-form" novalidate>
      ${requiredNote()}
      <fieldset><legend>Identificación</legend>
        ${field({ name: 'name', label: 'Denominación', value: e.name, required: true })}
        ${field({ name: 'nif', label: 'NIF', value: e.nif, required: true })}
        <div class="field check"><input type="checkbox" id="law49" name="law49" ${e.law49 ? html`checked` : ''}><label for="law49">Acogida al régimen fiscal especial de la Ley 49/2002 (necesario para emitir certificados con deducción)</label></div>
        <div class="field check"><input type="checkbox" id="priority" name="priorityActivity" ${e.priorityActivity ? html`checked` : ''}><label for="priority">Las donaciones financian una actividad prioritaria de mecenazgo (+5 puntos, clave B del modelo 182)</label></div>
        ${field({ name: 'registry', label: 'Registro de inscripción', value: e.registry })}
      </fieldset>
      <fieldset><legend>Domicilio fiscal y contacto</legend>
        ${field({ name: 'street', label: 'Dirección', value: e.address.street, required: true })}
        <div class="grid-3">${field({ name: 'postalCode', label: 'Código postal', value: e.address.postalCode, required: true, inputmode: 'numeric' })}${field({ name: 'city', label: 'Municipio', value: e.address.city, required: true })}${field({ name: 'province', label: 'Provincia', value: e.address.province })}</div>
        <div class="grid-2">${field({ name: 'phone', label: 'Teléfono', value: e.phone, type: 'tel' })}${field({ name: 'email', label: 'Correo', value: e.email, type: 'email' })}</div>
      </fieldset>
      <fieldset><legend>Página pública y certificados</legend>
        ${field({ name: 'mission', label: 'Misión', type: 'textarea', value: e.mission })}
        <div class="grid-2">${field({ name: 'signerName', label: 'Firma de los certificados: nombre', value: e.signer.name, required: true })}${field({ name: 'signerRole', label: 'Cargo', value: e.signer.role })}</div>
        ${field({ name: 'contactPerson', label: 'Persona de contacto para el modelo 182 (apellidos y nombre)', value: e.contactPerson })}
      </fieldset>
      <button class="btn" type="submit">Guardar ficha</button>
    </form>
    <section class="section" aria-labelledby="demo-h"><h2 id="demo-h" class="h4">Datos iniciales</h2>
      <p>Restablece los datos sintéticos de <code>data/seed.json</code> (se conserva la contraseña del panel).</p>
      <button type="button" class="btn btn-ghost" id="reset">Restablecer datos iniciales</button></section>
  `, (root) => {
    handle($('#entity-form', root), (v) => {
      repo.updateEntity({
        name: v.name, nif: v.nif, law49: v.law49, priorityActivity: v.priorityActivity, registry: v.registry, phone: v.phone, email: v.email, mission: v.mission, contactPerson: v.contactPerson,
        address: { street: v.street, postalCode: v.postalCode, city: v.city, province: v.province }, signer: { name: v.signerName, role: v.signerRole },
      });
      notice('Ficha guardada. La página pública y los certificados ya usan los nuevos datos.');
      syncBrand();
    });
    $('#reset', root).addEventListener('click', async () => { await repo.resetToSeed(); notice('Datos iniciales restablecidos.'); syncBrand(); render(); });
  });
}

/** Req 1.4 — la cabecera y el pie se generan con los datos de la ficha. */
export function syncBrand() {
  const e = repo.getEntity();
  $('#brand-name').textContent = e.name;
  $('#footer-entity').textContent = `${e.name} · NIF ${e.nif} · ${formatAddress(e.address)} · ${e.phone} · ${e.email}`;
  const phone = $('#top-phone');
  phone.textContent = e.phone; phone.href = `tel:${e.phone.replace(/\s/g, '')}`;
}

// ---------- Donantes (Req 2, 7.3, 8.6)
export function donorsView({ query }) {
  const q = (query.q || '').toLowerCase();
  const all = repo.getDonors().filter((d) => !q || donorDisplayName(d).toLowerCase().includes(q) || d.nif.toLowerCase().includes(q));
  const donations = repo.getDonations();
  return layout('/panel/donantes', 'Donantes', html`
    <form class="toolbar" id="search" role="search">
      ${field({ name: 'q', label: 'Buscar por nombre o NIF', value: query.q || '', type: 'search' })}
      <button class="btn" type="submit">Buscar</button>
      <a class="btn btn-accent" href="#/panel/donantes/nuevo">Alta de donante</a>
    </form>
    ${table({ caption: `${all.length} donantes (NIF parcialmente oculto)`, columns: [
      { key: 'n', label: 'Nombre o razón social', render: (d) => html`<a href="#/panel/donantes/${d.id}">${donorDisplayName(d)}</a>` },
      { key: 'nif', label: 'NIF', render: (d) => maskNif(d.nif) },
      { key: 't', label: 'Tipo', render: (d) => (d.type === 'J' ? 'Jurídica' : 'Física') },
      { key: 'tot', label: `Donado ${cy()}`, align: 'right', render: (d) => formatCents(donations.filter((x) => x.donorId === d.id && x.date.startsWith(String(cy()))).reduce((s, x) => s + x.amountCents, 0)) },
      { key: 's', label: 'Estado', render: (d) => html`${d.status === 'bloqueado' ? badge('Bloqueado', 'warn') : ''} ${recurrentNow(d.id) ? badge('Recurrente', 'success') : ''}` }],
    rows: all.sort((a, b) => donorDisplayName(a).localeCompare(donorDisplayName(b), 'es')), empty: 'No hay donantes que coincidan con la búsqueda.' })}
  `, (root) => { $('#search', root).addEventListener('submit', (e) => { e.preventDefault(); location.hash = `#/panel/donantes?q=${encodeURIComponent(e.target.q.value)}`; }); });
}

export function donorFormView({ params }) {
  const editing = params.id && repo.getDonor(params.id);
  return layout('/panel/donantes', editing ? 'Editar donante' : 'Alta de donante', html`
    <form id="donor-form" novalidate>${requiredNote()}<fieldset><legend>Datos fiscales</legend>${donorFields(editing || {})}</fieldset>
      ${editing ? '' : html`<div class="privacy-box"><p>Antes de registrar a una persona donante desde el panel, infórmale de la política de privacidad (<a href="#/legal/privacidad">versión ${repo.PRIVACY_VERSION}</a>).</p>
      <div class="field check" data-field="consent"><input type="checkbox" id="consent" name="consent" aria-describedby="consent-error"><label for="consent">La persona donante ha sido informada y consiente el tratamiento de sus datos. <span class="req" aria-hidden="true">*</span></label><p class="error" id="consent-error" hidden></p></div></div>`}
      <button class="btn" type="submit">${editing ? 'Guardar cambios' : 'Dar de alta'}</button></form>
  `, (root) => {
    const form = $('#donor-form', root); bindDonorType(form);
    handle(form, (v) => {
      const data = donorFromForm(v);
      const d = editing ? repo.updateDonor(editing.id, data) : repo.createDonor({ ...data, requireConsent: true });
      notice(editing ? 'Donante actualizado.' : 'Donante dado de alta.');
      location.hash = `#/panel/donantes/${d.id}`;
    });
  });
}

export function donorDetailView({ params }) {
  const d = repo.getDonor(params.id);
  if (!d) return layout('/panel/donantes', 'Donante no encontrado', html`<p><a href="#/panel/donantes">Volver al listado</a></p>`);
  const ds = repo.getDonationsByDonor(d.id);
  const byYear = totalsByYear(ds);
  const years = Object.keys(byYear).map(Number).sort((a, b) => a - b);
  const plans = repo.getPlans().filter((p) => p.donorId === d.id);
  return layout('/panel/donantes', donorDisplayName(d), html`
    <p>${d.status === 'bloqueado' ? badge('Datos bloqueados (solo obligaciones legales)', 'warn') : ''} ${recurrentNow(d.id) ? badge(`Donante recurrente en ${cy()}`, 'success') : badge(`No recurrente en ${cy()}`, 'info')}</p>
    <dl class="kv card"><dt>NIF</dt><dd>${d.nif}</dd><dt>Tipo</dt><dd>${d.type === 'J' ? 'Persona jurídica' : 'Persona física'}</dd><dt>Domicilio fiscal</dt><dd>${formatAddress(d.address)}</dd><dt>Correo</dt><dd>${d.email || '—'}</dd>
      <dt>Consentimiento</dt><dd>v${d.consent?.version} · ${new Date(d.consent?.acceptedAt).toLocaleDateString('es-ES')} · canal ${d.consent?.channel}</dd></dl>
    <div class="btn-row"><a class="btn btn-ghost" href="#/panel/donantes/${d.id}/editar">Editar datos</a><a class="btn btn-ghost" href="#/panel/donaciones?donante=${d.id}">Registrar donación</a><a class="btn btn-ghost" href="#/panel/simulador?donante=${d.id}">Simular deducción</a><button type="button" class="btn btn-ghost" id="new-code">Generar código de acceso</button></div>
    <div id="code-out" aria-live="polite"></div>
    <section class="section split" aria-labelledby="hist-h">
      <div><h2 id="hist-h">Histórico por ejercicio</h2>
      ${table({ caption: 'Total por ejercicio y certificado anual', captionHidden: true, columns: [{ key: 'y', label: 'Ejercicio' }, { key: 't', label: 'Total', align: 'right' }, { key: 'r', label: 'Recurrente' }, { key: 'c', label: 'Certificado', render: (r) => html`<a href="#/certificado/anual/${d.id}/${r.y}">Anual ${r.y}</a>` }],
        rows: [...years].reverse().map((y) => ({ y, t: formatCents(byYear[y]), r: isRecurrent(byYear, y) ? 'Sí' : 'No' })), empty: 'Sin donaciones.' })}</div>
      ${years.length ? barChart({ title: 'Donado por ejercicio', labels: years.map(String), values: years.map((y) => byYear[y]), id: 'donor-years' }) : ''}
    </section>
    <h2>Donaciones</h2>
    ${table({ caption: 'Donaciones de la persona donante', captionHidden: true, columns: [{ key: 'date', label: 'Fecha' }, { key: 'ref', label: 'Referencia' }, { key: 'a', label: 'Importe', align: 'right', render: (x) => formatCents(x.amountCents) }, { key: 'method', label: 'Forma de pago', render: (x) => paymentLabel(x) }, { key: 'p', label: 'Origen', render: (x) => (x.planId ? 'Periódica' : 'Puntual') }, { key: 'c', label: 'Certificado', render: (x) => html`<a href="#/certificado/individual/${x.id}">Individual<span class="visually-hidden"> ${x.ref}</span></a>` }], rows: ds })}
    ${plans.length ? html`<h2>Donaciones periódicas</h2>${plansTable(plans)}` : ''}
  `, (root) => {
    $('#new-code', root).addEventListener('click', async () => {
      const code = generateAccessCode();
      await repo.setDonorAccess(d.id, await hashSecret(code));
      $('#code-out', root).innerHTML = String(html`<p class="alert alert-success">Nuevo código de acceso (se muestra una sola vez; entrégalo tras verificar la identidad): <span class="code-box">${code}</span></p>`);
    });
    bindPlanToggles(root);
  });
}

// ---------- Donaciones (Req 3)
export function donationsView({ query }) {
  const y = Number(query.anio) || cy();
  const list = repo.getDonations().filter((d) => d.date.startsWith(String(y))).sort((a, b) => b.date.localeCompare(a.date));
  const donorOpts = [['', 'Selecciona…'], ...repo.getDonors().filter((d) => d.status !== 'bloqueado').sort((a, b) => donorDisplayName(a).localeCompare(donorDisplayName(b), 'es')).map((d) => [d.id, `${donorDisplayName(d)} (${maskNif(d.nif)})`])];
  return layout('/panel/donaciones', 'Donaciones', html`
    <form id="donation-form" class="card" novalidate aria-labelledby="new-d">
      <h2 id="new-d" class="h4">Registrar donación en dinero</h2>${requiredNote()}
      <div class="grid-2">
        ${field({ name: 'donorId', label: 'Donante', options: donorOpts, value: query.donante || '', required: true })}
        ${field({ name: 'date', label: 'Fecha', type: 'date', value: repo.today(), required: true, attrs: `max="${repo.today()}"` })}
        ${field({ name: 'amount', label: 'Importe (€)', inputmode: 'decimal', required: true, hint: 'Ejemplo: 50 o 50,25' })}
        ${field({ name: 'method', label: 'Forma de pago', options: [['', 'Selecciona…'], ...repo.METHODS.map((m) => [m, m])], required: true })}
      </div>
      <div class="btn-row"><button class="btn" type="submit">Registrar</button><a href="#/panel/donantes/nuevo">¿No existe? Alta de donante</a></div>
    </form>
    <form class="toolbar section" id="year-form">${field({ name: 'anio', label: 'Ver ejercicio', options: yearOptions(), value: y })}</form>
    ${table({ caption: `${list.length} donaciones en ${y} · total ${formatCents(list.reduce((s, d) => s + d.amountCents, 0))}`, columns: [
      { key: 'date', label: 'Fecha' }, { key: 'ref', label: 'Referencia' }, { key: 'donor', label: 'Donante', render: (d) => html`<a href="#/panel/donantes/${d.donorId}">${donorName(d.donorId)}</a>` },
      { key: 'a', label: 'Importe', align: 'right', render: (d) => formatCents(d.amountCents) }, { key: 'method', label: 'Forma de pago', render: (d) => paymentLabel(d) },
      { key: 'c', label: 'Certificado', render: (d) => html`<a href="#/certificado/individual/${d.id}">Ver<span class="visually-hidden"> certificado ${d.ref}</span></a>` }], rows: list })}
  `, (root) => {
    handle($('#donation-form', root), (v) => {
      const d = repo.createDonation({ donorId: v.donorId, date: v.date, amountCents: parseAmountToCents(v.amount), method: v.method });
      notice(`Donación ${d.ref} de ${formatCents(d.amountCents)} registrada.`); render();
    });
    $('#year-form select', root).addEventListener('change', (e) => { location.hash = `#/panel/donaciones?anio=${e.target.value}`; });
  });
}

// ---------- Periódicas (Req 7)
function plansTable(plans) {
  return table({ caption: 'Donaciones periódicas', captionHidden: true, columns: [
    { key: 'd', label: 'Donante', render: (p) => html`<a href="#/panel/donantes/${p.donorId}">${donorName(p.donorId)}</a>` }, { key: 'f', label: 'Frecuencia', render: (p) => p.frequency },
    { key: 'a', label: 'Importe', align: 'right', render: (p) => formatCents(p.amountCents) }, { key: 's', label: 'Desde', render: (p) => p.startDate },
    { key: 'e', label: 'Estado', render: (p) => (p.active ? badge('Activa', 'success') : badge('En pausa', 'warn')) },
    { key: 'x', label: 'Acción', render: (p) => html`<button type="button" class="btn btn-small btn-ghost" data-toggle-plan="${p.id}">${p.active ? 'Pausar' : 'Reanudar'}<span class="visually-hidden"> plan de ${donorName(p.donorId)}</span></button>` }], rows: plans });
}
function bindPlanToggles(root) {
  $$('[data-toggle-plan]', root).forEach((b) => b.addEventListener('click', () => { const p = repo.togglePlan(b.dataset.togglePlan); notice(p.active ? 'Plan reanudado.' : 'Plan en pausa.'); render(); }));
}

export function plansView() {
  const pending = repo.pendingAll();
  const donorOpts = [['', 'Selecciona…'], ...repo.getDonors().filter((d) => d.status !== 'bloqueado').map((d) => [d.id, donorDisplayName(d)])];
  return layout('/panel/periodicas', 'Donaciones periódicas', html`
    <div class="alert ${pending.length ? 'alert-warn' : 'alert-success'}"><p>${pending.length ? `Hay ${pending.length} cuotas vencidas sin registrar (${formatCents(pending.reduce((s, x) => s + x.plan.amountCents, 0))}).` : 'Todas las cuotas vencidas están registradas.'}</p>
      ${pending.length ? html`<button type="button" class="btn" id="register">Registrar cuotas pendientes</button>` : ''}</div>
    ${plansTable(repo.getPlans())}
    <form id="plan-form" class="card section" novalidate aria-labelledby="np"><h2 id="np" class="h4">Nueva donación periódica</h2>
      <div class="grid-2">
        ${field({ name: 'donorId', label: 'Donante', options: donorOpts, required: true })}
        ${field({ name: 'frequency', label: 'Periodicidad', options: [['mensual', 'Mensual'], ['trimestral', 'Trimestral'], ['anual', 'Anual']], required: true })}
        ${field({ name: 'amount', label: 'Importe por cuota (€)', inputmode: 'decimal', required: true })}
        ${field({ name: 'method', label: 'Forma de pago', options: repo.METHODS, value: 'Domiciliación', required: true })}
        ${field({ name: 'startDate', label: 'Fecha de inicio', type: 'date', value: repo.today(), required: true })}
      </div><button class="btn" type="submit">Crear</button></form>
  `, (root) => {
    $('#register', root)?.addEventListener('click', () => { const n = repo.registerPending(); notice(`${n} cuotas registradas.`); render(); });
    bindPlanToggles(root);
    handle($('#plan-form', root), (v) => { repo.createPlan({ donorId: v.donorId, frequency: v.frequency, amountCents: parseAmountToCents(v.amount), method: v.method, startDate: v.startDate }); notice('Donación periódica creada.'); render(); });
  });
}

// ---------- Certificados (Req 4, 5, 6)
export function certificatesView() {
  const donorOpts = repo.getDonors().sort((a, b) => donorDisplayName(a).localeCompare(donorDisplayName(b), 'es')).map((d) => [d.id, `${donorDisplayName(d)} (${maskNif(d.nif)})`]);
  const issued = [...repo.getCertificates()].reverse().slice(0, 20);
  const certHref = (c) => (c.kind === 'anual' ? `#/certificado/anual/${c.key.replace(':', '/')}` : `#/certificado/individual/${c.key}`);
  return layout('/panel/certificados', 'Certificados', html`
    ${repo.getEntity().law49 ? '' : html`<p class="alert alert-warn">La entidad no está acogida a la Ley 49/2002: no se pueden emitir certificados. Revísalo en la <a href="#/panel/entidad">ficha</a>.</p>`}
    <form id="annual" class="card" novalidate aria-labelledby="ca"><h2 id="ca" class="h4">Certificado anual</h2>
      <div class="grid-2">${field({ name: 'donor', label: 'Donante', options: donorOpts, required: true })}${field({ name: 'year', label: 'Ejercicio', options: yearOptions(), value: cy() - 1 })}</div>
      <button class="btn" type="submit">Generar certificado anual</button></form>
    <p class="section">Los certificados <strong>individuales</strong> se generan desde el listado de <a href="#/panel/donaciones">donaciones</a> o la ficha de cada donante.</p>
    ${table({ caption: 'Últimos certificados emitidos', columns: [{ key: 'number', label: 'Número' }, { key: 'kind', label: 'Tipo' }, { key: 'year', label: 'Ejercicio' }, { key: 'issuedAt', label: 'Emitido' },
      { key: 'v', label: 'Ver', render: (c) => html`<a href="${certHref(c)}">Abrir<span class="visually-hidden"> ${c.number}</span></a>` }], rows: issued, empty: 'Aún no se ha emitido ningún certificado.' })}
  `, (root) => { $('#annual', root).addEventListener('submit', (e) => { e.preventDefault(); location.hash = `#/certificado/anual/${e.target.donor.value}/${e.target.year.value}`; }); });
}

// ---------- Simulador con detección de recurrencia (Req 8.2)
export function simulatorView({ query }) {
  const donorOpts = [['', '— Sin donante (manual) —'], ...repo.getDonors().map((d) => [d.id, donorDisplayName(d)])];
  const y = cy();
  return layout('/panel/simulador', 'Simulador de deducción', html`
    <p>Elige una persona donante: el simulador lee su histórico y <strong>detecta automáticamente si es recurrente</strong>.</p>
    <div class="split">
      <form id="sim" class="card" novalidate>
        ${field({ name: 'donor', label: 'Donante', options: donorOpts, value: query.donante || '' })}
        ${field({ name: 'year', label: 'Ejercicio', options: Array.from({ length: y - 2016 + 1 }, (_, i) => [y - i, String(y - i)]), value: y })}
        ${field({ name: 'amount', label: 'Importe del ejercicio (€)', inputmode: 'decimal', value: '150' })}
        <fieldset class="radio-group"><legend>Impuesto</legend><div class="radio-row"><label class="radio-card"><input type="radio" name="nature" value="F" checked> IRPF</label><label class="radio-card"><input type="radio" name="nature" value="J"> Sociedades</label></div></fieldset>
        <div class="grid-2">${field({ name: 'prev2', label: 'Hace dos años (€)', value: '0', inputmode: 'decimal' })}${field({ name: 'prev1', label: 'Año anterior (€)', value: '0', inputmode: 'decimal' })}</div>
        ${field({ name: 'base', label: 'Base liquidable (€, opcional)', inputmode: 'decimal' })}
        <button class="btn" type="submit">Calcular</button>
      </form>
      <div id="sim-result" aria-live="polite"></div>
    </div>
  `, (root) => {
    const form = $('#sim', root);
    const fill = () => {
      const d = repo.getDonor(form.donor.value);
      if (!d) return;
      const by = totalsByYear(repo.getDonations().filter((x) => x.donorId === d.id));
      const yy = Number(form.year.value);
      const fmt = (c) => ((c || 0) / 100).toFixed(2).replace('.', ',');
      form.amount.value = fmt(by[yy]); form.prev1.value = fmt(by[yy - 1]); form.prev2.value = fmt(by[yy - 2]);
      form.querySelector(`input[name="nature"][value="${d.type === 'J' ? 'J' : 'F'}"]`).checked = true;
    };
    const run = (ev) => { ev?.preventDefault(); $('#sim-result', root).innerHTML = String(renderSimulation(form)); };
    form.donor.addEventListener('change', () => { fill(); run(); });
    form.year.addEventListener('change', () => { fill(); run(); });
    form.addEventListener('submit', run);
    form.addEventListener('input', (e) => { if (e.target.name !== 'donor') run(); });
    fill(); run();
  });
}

// ---------- Modelo 182 (Req 9)
export function modelo182View({ query }) {
  const y = Number(query.anio) || cy() - 1;
  const e = repo.getEntity();
  const result = buildModelo182({ year: y, entity: e, donors: repo.getDonors(), donations: repo.getDonations(), contact: { phone: e.phone, name: e.contactPerson || e.signer.name } });
  return layout('/panel/modelo-182', 'Exportación modelo 182', html`
    <p>Genera el fichero de la <strong>declaración informativa de donativos</strong> con el diseño de registro de la AEAT (registros de 250 posiciones, ISO-8859-1). Plazo habitual: enero del año siguiente.</p>
    <form class="toolbar" id="year-form">${field({ name: 'anio', label: 'Ejercicio', options: yearOptions(), value: y })}</form>
    <div class="stats"><p class="stat"><span class="stat-value">${result.count}</span><span class="stat-label">registros de declarados</span></p>
      <p class="stat"><span class="stat-value">${formatCents(result.totalCents)}</span><span class="stat-label">importe total</span></p>
      <p class="stat"><span class="stat-value">${result.records.filter((r) => r.recurrent).length}</span><span class="stat-label">con recurrencia (clave 1)</span></p></div>
    ${result.errors.length ? html`<div class="alert alert-warn"><p>Hay ${result.errors.length} donantes con NIF no válido que no se incluyen:</p><ul>${result.errors.map((x) => html`<li>${x.donor}: ${x.reason}</li>`)}</ul></div>` : ''}
    <div class="btn-row"><button type="button" class="btn btn-accent" id="dl-txt" ${result.count ? '' : html`disabled`}>Descargar fichero AEAT (.txt)</button><button type="button" class="btn" id="dl-csv" ${result.count ? '' : html`disabled`}>Descargar CSV para revisar</button></div>
    ${table({ caption: `Vista previa · ejercicio ${y}`, columns: [{ key: 'nif', label: 'NIF', render: (r) => maskNif(r.nif) }, { key: 'name', label: 'Declarado' }, { key: 'province', label: 'Provincia' }, { key: 'nature', label: 'Naturaleza' },
      { key: 'p', label: '% deducción', align: 'right', render: (r) => `${r.percentage} %` }, { key: 'a', label: 'Importe', align: 'right', render: (r) => formatCents(r.amountCents) }, { key: 'r', label: 'Recurrencia', render: (r) => (r.recurrent ? '1 · Sí' : '2 · No') }], rows: result.records, empty: 'No hay donaciones en este ejercicio.' })}
    ${result.count ? html`<details class="section"><summary>Ver el registro de tipo 1 (declarante)</summary><pre class="record" tabindex="0" aria-label="Registro de tipo 1">${result.header}</pre></details>` : ''}
    <p class="hint">Antes de presentarlo, valida el fichero con el programa de ayuda de la AEAT y sustituye el número de justificante por el que te asigne la Agencia Tributaria.</p>
  `, (root) => {
    $('#year-form select', root).addEventListener('change', (ev) => { location.hash = `#/panel/modelo-182?anio=${ev.target.value}`; });
    $('#dl-txt', root)?.addEventListener('click', () => downloadBytes(toLatin1Bytes(result.text), `modelo182_${y}_${e.nif}.txt`, 'text/plain;charset=iso-8859-1'));
    $('#dl-csv', root)?.addEventListener('click', () => downloadText(modelo182Csv(result), `modelo182_${y}_revision.csv`, 'text/csv;charset=utf-8'));
  });
}

export const adminGuard = () => isAdmin();
