// Mi área de donante: histórico, certificados y derechos RGPD (consultar, exportar, suprimir). Req 7.3, 12.4
import { html, $, formData } from '../ui/dom.js';
import { getDonor, getDonationsByDonor, findDonorByNif, exportDonorData, requestErasure, getPlans, togglePlan } from '../store/repository.js';
import { verifySecret } from '../store/crypto.js';
import { donorSession, loginDonor, logoutDonor } from '../store/session.js';
import { field, showErrors, notice, easyRead, badge } from '../ui/components.js';
import { table } from '../ui/table.js';
import { formatCents } from '../domain/money.js';
import { donorDisplayName, formatAddress } from '../domain/certificate.js';
import { totalsByYear, isRecurrent } from '../domain/deduction.js';
import { downloadText } from '../ui/download.js';
import { paymentLabel } from '../domain/payments.js';
import { render } from '../ui/router.js';

let attempts = 0;

export function donorAreaView() {
  const id = donorSession();
  const donor = id && getDonor(id);
  if (!donor) return loginView();
  const donations = getDonationsByDonor(donor.id);
  const byYear = totalsByYear(donations);
  const years = Object.keys(byYear).map(Number).sort((a, b) => b - a);
  const plans = getPlans().filter((p) => p.donorId === donor.id);
  const cy = new Date().getFullYear();
  return {
    title: 'Mi área de donante',
    html: html`<div class="container page-head">
      <h1>Hola, ${donor.type === 'J' ? donorDisplayName(donor) : donor.firstName}</h1>
      ${easyRead(['Aquí ves el dinero que has donado.', 'Puedes descargar tus certificados para la renta.', 'Puedes descargar o borrar tus datos.'])}
      ${isRecurrent(byYear, cy) ? html`<p class="alert alert-success">${badge('Donante recurrente', 'success')} Este año te aplica el porcentaje incrementado de deducción. ¡Gracias por tu constancia!</p>` : ''}
      <div class="btn-row"><a class="btn btn-accent" href="#/dona">Hacer una nueva donación</a><button type="button" class="btn btn-ghost btn-small" id="logout">Cerrar sesión</button></div>
      <p class="hint">Al donar con la sesión iniciada usaremos tus datos guardados: solo tendrás que elegir el importe.</p>
      <section class="section" aria-labelledby="h-cert">
        <h2 id="h-cert">Mis certificados anuales</h2>
        ${table({ caption: 'Total donado por ejercicio', columns: [
          { key: 'y', label: 'Ejercicio' }, { key: 't', label: 'Total', align: 'right' }, { key: 'c', label: 'Certificado', render: (r) => html`<a href="#/certificado/anual/${donor.id}/${r.y}">Certificado ${r.y}</a>` }],
          rows: years.map((y) => ({ y, t: formatCents(byYear[y]) })), empty: 'Todavía no tienes donaciones.' })}
      </section>
      <section aria-labelledby="h-hist">
        <h2 id="h-hist">Historial de donaciones</h2>
        ${table({ caption: 'Mis donaciones', captionHidden: true, columns: [
          { key: 'date', label: 'Fecha' }, { key: 'amount', label: 'Importe', align: 'right', render: (d) => formatCents(d.amountCents) }, { key: 'method', label: 'Forma de pago', render: (d) => paymentLabel(d) },
          { key: 'cert', label: 'Certificado', render: (d) => html`<a href="#/certificado/individual/${d.id}">Ver<span class="visually-hidden"> certificado de ${d.date}</span></a>` }],
          rows: donations })}
      </section>
      ${plans.length ? html`<section class="section" aria-labelledby="h-plans"><h2 id="h-plans">Mis donaciones periódicas</h2>
        ${table({ caption: 'Planes periódicos', captionHidden: true, columns: [
          { key: 'f', label: 'Frecuencia', render: (p) => p.frequency }, { key: 'a', label: 'Importe', align: 'right', render: (p) => formatCents(p.amountCents) },
          { key: 's', label: 'Estado', render: (p) => (p.active ? badge('Activa', 'success') : badge('En pausa', 'warn')) },
          { key: 'x', label: 'Acción', render: (p) => html`<button type="button" class="btn btn-small btn-ghost" data-toggle-plan="${p.id}">${p.active ? 'Pausar' : 'Reanudar'}</button>` }], rows: plans })}</section>` : ''}
      <section class="section" aria-labelledby="h-data">
        <h2 id="h-data">Mis datos y mis derechos</h2>
        <dl class="kv card">
          <dt>Nombre</dt><dd>${donorDisplayName(donor)}</dd><dt>NIF</dt><dd>${donor.nif}</dd><dt>Domicilio fiscal</dt><dd>${formatAddress(donor.address)}</dd>
          <dt>Correo</dt><dd>${donor.email || 'No facilitado'}</dd>
          <dt>Consentimiento</dt><dd>Política de privacidad v${donor.consent?.version} aceptada el ${new Date(donor.consent?.acceptedAt).toLocaleString('es-ES')}</dd>
        </dl>
        <div class="btn-row">
          <button type="button" class="btn" id="export">Descargar mis datos (JSON)</button>
          <button type="button" class="btn btn-danger" id="erase" aria-describedby="erase-help">Solicitar la supresión de mis datos</button>
        </div>
        <p class="hint" id="erase-help">Si tienes donaciones de los últimos 4 años, la ley nos obliga a conservarlas para Hacienda: las bloquearemos y solo se usarán para cumplir esa obligación (art. 32 LOPDGDD). Para rectificar datos, escribe a la entidad.</p>
        <div id="erase-confirm" hidden class="alert alert-warn" role="alertdialog" aria-labelledby="erase-q">
          <p id="erase-q"><strong>¿Seguro que quieres suprimir tus datos?</strong> No podrás volver a entrar en Mi área.</p>
          <div class="btn-row"><button type="button" class="btn btn-danger" id="erase-yes">Sí, suprimir</button><button type="button" class="btn btn-ghost" id="erase-no">Cancelar</button></div>
        </div>
      </section>
    </div>`,
    mount(root) {
      $('#logout', root).addEventListener('click', () => { logoutDonor(); notice('Has cerrado la sesión.'); render(); });
      root.querySelectorAll('[data-toggle-plan]').forEach((b) => b.addEventListener('click', () => { const p = togglePlan(b.dataset.togglePlan); notice(p.active ? 'Donación periódica reanudada.' : 'Donación periódica en pausa.'); render(); }));
      $('#export', root).addEventListener('click', () => downloadText(JSON.stringify(exportDonorData(donor.id), null, 2), `mis-datos-${donor.nif}.json`, 'application/json'));
      $('#erase', root).addEventListener('click', () => { $('#erase-confirm', root).hidden = false; $('#erase-yes', root).focus(); });
      $('#erase-no', root).addEventListener('click', () => { $('#erase-confirm', root).hidden = true; $('#erase', root).focus(); });
      $('#erase-yes', root).addEventListener('click', () => {
        const r = requestErasure(donor.id);
        logoutDonor();
        notice(r === 'bloqueado' ? 'Tus datos han quedado bloqueados y se conservarán solo por obligación legal.' : 'Tus datos se han suprimido.');
        location.hash = '#/';
      });
    },
  };
}

function loginView() {
  return {
    title: 'Mi área de donante',
    html: html`<div class="container page-head">
      <h1>Mi área de donante</h1>
      <p class="lead">Descarga tus certificados, consulta tu historial y gestiona tus datos.</p>
      ${easyRead(['Escribe tu DNI.', 'Escribe el código que te dimos al donar.', 'Pulsa Entrar.'])}
      <form id="donor-login" class="card narrow" novalidate>
        ${field({ name: 'nif', label: 'NIF', required: true, autocomplete: 'off' })}
        ${field({ name: 'code', label: 'Código de acceso', required: true, autocomplete: 'one-time-code', hint: 'Lo recibiste al hacer tu primera donación (8 caracteres).', attrs: 'maxlength="8" spellcheck="false"' })}
        <button class="btn" type="submit">Entrar</button>
      </form>
      <p class="hint">¿Has perdido el código? La entidad puede generarte uno nuevo desde su panel tras comprobar tu identidad.</p>
    </div>`,
    mount(root) {
      const form = $('#donor-login', root);
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (attempts >= 5) { showErrors(form, { code: 'Demasiados intentos. Recarga la página e inténtalo más tarde.' }); return; }
        const v = formData(form);
        const donor = findDonorByNif(v.nif);
        const ok = donor && donor.status !== 'bloqueado' && (await verifySecret(v.code.toUpperCase(), donor.access));
        if (!ok) { attempts++; showErrors(form, { code: 'El NIF o el código no son correctos.' }); return; }
        attempts = 0; loginDonor(donor.id); notice('Has entrado en tu área.'); render();
      });
    },
  };
}
