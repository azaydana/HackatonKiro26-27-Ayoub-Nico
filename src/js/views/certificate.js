// Certificado en pantalla, impresión y PDF. Req 4, 5, 6
import { html, $ } from '../ui/dom.js';
import { getEntity, getDonor, getDonation, getDonationsByDonor, certificateNumber } from '../store/repository.js';
import { buildCertificate, certificateToText } from '../domain/certificate.js';
import { certificateToPdf } from '../domain/pdf.js';
import { downloadBytes } from '../ui/download.js';
import { isAdmin, donorSession } from '../store/session.js';
import { speak } from '../a11y/preferences.js';

function canSee(donorId) { return isAdmin() || donorSession() === donorId; }
const denied = () => ({ title: 'Acceso restringido', html: html`<div class="container page-head"><h1>Acceso restringido</h1><p>Para ver este certificado entra en <a href="#/mi-area">Mi área</a> con tu NIF y tu código, o en el <a href="#/panel">panel de la entidad</a>.</p></div>` });

export function certificateView({ params }) {
  const entity = getEntity();
  let donor, donations, kind, year, key;
  if (params.kind === 'individual') {
    const d = getDonation(params.id);
    if (!d) return notFound();
    donor = getDonor(d.donorId); donations = [d]; kind = 'individual'; year = Number(d.date.slice(0, 4)); key = d.id;
  } else {
    donor = getDonor(params.id); year = Number(params.year); kind = 'anual'; key = `${params.id}:${year}`;
    donations = donor ? getDonationsByDonor(donor.id).filter((d) => d.date.startsWith(String(year))) : [];
  }
  if (!donor) return notFound();
  if (!canSee(donor.id)) return denied();
  let cert;
  try {
    const num = certificateNumber(kind, key, year);
    cert = buildCertificate({ entity, donor, donations, kind, year, number: num.number, issuedAt: num.issuedAt });
  } catch (err) {
    return { title: 'No se puede emitir el certificado', html: html`<div class="container page-head"><h1>No se puede emitir el certificado</h1><p class="alert alert-warn" role="alert">${err.message}</p><a class="btn" href="#/">Volver al inicio</a></div>` };
  }
  const back = isAdmin() ? `#/panel/donantes/${donor.id}` : '#/mi-area';
  return {
    title: cert.title,
    html: html`<div class="container page-head">
      <h1 class="visually-hidden">${cert.title}</h1>
      <div class="btn-row no-print">
        <button type="button" class="btn" id="print">Imprimir</button>
        <button type="button" class="btn btn-accent" id="pdf">Descargar PDF</button>
        <button type="button" class="btn btn-ghost" id="listen">Escuchar</button>
        <a class="btn btn-ghost" href="${back}">Volver</a>
      </div>
      <article class="certificate" aria-labelledby="cert-title">
        <p class="cert-meta"><strong>${entity.name}</strong></p>
        <h2 id="cert-title">${cert.title}</h2>
        <p class="cert-meta">Nº de certificado: <strong>${cert.number}</strong></p>
        <div class="grid-2">
          <section aria-labelledby="c-ent"><h3 id="c-ent" class="h4">Entidad donataria</h3><dl class="kv">${cert.entity.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl></section>
          <section aria-labelledby="c-don"><h3 id="c-don" class="h4">Persona donante</h3><dl class="kv">${cert.donor.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl></section>
        </div>
        <p>${cert.intro}</p>
        <table class="rtable"><caption class="visually-hidden">Donaciones certificadas</caption>
          <thead><tr><th scope="col">Fecha</th><th scope="col">Referencia</th><th scope="col">Forma de pago</th><th scope="col" class="num">Importe</th></tr></thead>
          <tbody>${cert.rows.map((r) => html`<tr><th scope="row" data-label="Fecha">${r.dateText}</th><td data-label="Referencia">${r.ref}</td><td data-label="Forma de pago">${r.method}</td><td data-label="Importe" class="num">${r.amountText}</td></tr>`)}</tbody>
          <tfoot><tr><th scope="row" colspan="3">Total donado</th><td class="num"><strong>${cert.totalText}</strong></td></tr></tfoot>
        </table>
        <div class="legal">${cert.legal.map((l) => html`<p>${l}</p>`)}</div>
        <p>${cert.issuedText}</p>
        <p class="signature"><strong>${cert.signer.name}</strong><br>${cert.signer.role}</p>
      </article>
    </div>`,
    mount(root) {
      $('#print', root).addEventListener('click', () => window.print());
      $('#pdf', root).addEventListener('click', () => downloadBytes(certificateToPdf(cert, { entityName: entity.name }), `certificado-${cert.number}.pdf`, 'application/pdf'));
      $('#listen', root).addEventListener('click', () => speak(certificateToText(cert)));
    },
  };
}
const notFound = () => ({ title: 'Certificado no encontrado', html: html`<div class="container page-head"><h1>Certificado no encontrado</h1><p><a href="#/">Volver al inicio</a></p></div>` });
