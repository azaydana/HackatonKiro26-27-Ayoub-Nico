// Vistas públicas: inicio (paso 1 "la ONG se da a conocer"), quiénes somos y simulador. Req 1.4, 8
import { html, raw, $, $$ } from '../ui/dom.js';
import { getEntity, getDonations, getDonors, getPlans } from '../store/repository.js';
import { formatCents, parseAmountToCents } from '../domain/money.js';
import { computeDeduction, SCALES, isRecurrent } from '../domain/deduction.js';
import { dashboardStats } from '../domain/stats.js';
import { formatAddress } from '../domain/certificate.js';
import { easyRead, field } from '../ui/components.js';
import { table } from '../ui/table.js';

export const AMOUNTS = [
  { cents: 1000, impact: 'Una semana de merienda saludable para un niño o una niña.' },
  { cents: 2000, impact: 'Material escolar completo para un curso.' },
  { cents: 5000, impact: 'Una cesta de alimentos frescos para una familia durante un mes.' },
  { cents: 10000, impact: 'Diez horas de orientación laboral para una persona en paro.' },
];
const year = () => new Date().getFullYear();

/** Resumen "Hacienda te devuelve" (Req 8.5). Para periódicas, se calcula sobre el total anual. */
export function taxSummary(amountCents, frequency = 'puntual', y = year()) {
  if (!amountCents || amountCents <= 0) return html`<p>Elige un importe para ver cuánto te devuelve Hacienda.</p>`;
  const times = { puntual: 1, mensual: 12, trimestral: 4, anual: 1 }[frequency] || 1;
  const yearly = amountCents * times;
  const r = computeDeduction({ year: y, amountCents: yearly });
  const per = frequency === 'puntual' ? 'tu donación' : `tus ${formatCents(yearly)} al año`;
  return html`<p>Con ${per}, Hacienda te devuelve <strong>${formatCents(r.deductionCents)}</strong> en la declaración de la renta.
    En realidad te cuesta <strong>${formatCents(r.netCostCents)}</strong>.</p>
    <p class="hint">Estimación con la escala estatal de ${r.scale.label} para personas físicas, sin donante recurrente ni deducciones autonómicas. <a href="#/desgrava">Calcula tu caso</a>.</p>`;
}

const img = (file, alt, w = 1600, h = 900, extra = '') => html`<img src="assets/img/${file}" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async" ${raw(extra)}>`;

export function homeView() {
  const e = getEntity();
  const s = dashboardStats({ donors: getDonors(), donations: getDonations(), plans: getPlans(), year: year() });
  return {
    title: 'Inicio',
    html: html`
    <section class="hero" aria-labelledby="hero-title">
      <img class="hero-img" src="assets/img/hero-familia.jpg" alt="Una madre abraza sonriendo a sus dos hijos" width="1600" height="2000" fetchpriority="high">
      <div class="container hero-inner">
        <div class="hero-copy">
          <h1 id="hero-title" class="headline"><span>Que ninguna familia</span><br><span class="red">se quede atrás</span></h1>
          <p class="hero-lead">${e.mission}</p>
          <div class="hero-actions">
            <a class="btn btn-accent" href="#/dona">Dona ahora</a>
            <a class="btn btn-light" href="#/quienes-somos">Conócenos</a>
          </div>
        </div>
        <form class="hero-widget" id="quick-donate" aria-labelledby="qd-title">
          <h2 id="qd-title">Hazte socio y cambia vidas <span class="red">donando cada mes</span></h2>
          <fieldset class="radio-group"><legend>¿Con qué frecuencia?</legend>
            <div class="radio-row">
              <label class="radio-card"><input type="radio" name="frecuencia" value="mensual" checked> Cada mes</label>
              <label class="radio-card"><input type="radio" name="frecuencia" value="puntual"> Una vez</label>
            </div>
          </fieldset>
          <fieldset class="radio-group"><legend>¿Cuánto quieres donar?</legend>
            <div class="radio-row">
              ${AMOUNTS.map((a, i) => html`<label class="radio-card"><input type="radio" name="importe" value="${a.cents / 100}" ${i === 1 ? html`checked` : ''}> ${formatCents(a.cents)}</label>`)}
            </div>
            <p class="amount-impact" id="qd-impact" aria-live="polite">${AMOUNTS[1].impact}</p>
          </fieldset>
          <div class="tax-summary" id="qd-tax" aria-live="polite">${taxSummary(2000, 'mensual')}</div>
          <button class="btn btn-accent" type="submit">Continuar con mi donación</button>
        </form>
      </div>
      <p class="photo-credit">Foto ilustrativa: Daniel Duarte · Pexels</p>
    </section>
    <div class="container">${easyRead([
      `${e.name} ayuda a familias que lo necesitan.`,
      'Puedes darnos dinero una vez o cada mes.',
      'Hacienda te devuelve una parte del dinero que das.',
      'Te damos un papel, el certificado, para la declaración de la renta.',
    ])}</div>
    <section class="section" aria-labelledby="what-title">
      <div class="container">
        <p class="eyebrow">Desde ${e.founded} en Aragón</p>
        <h2 id="what-title" class="section-title">Qué hacemos</h2>
        <div class="stories">
          <article class="story">${img('voluntariado-reparto.jpg', 'Tres personas voluntarias sonríen mientras reparten agua y cajas de ayuda', 1600, 1067)}
            <h3>Alimentación</h3><p>Cestas de producto fresco y comedor social para familias con menos recursos.</p><a class="link-more" href="#/dona">Colabora<span class="visually-hidden"> con el programa de alimentación</span></a></article>
          <article class="story">${img('refuerzo-escolar.jpg', 'Un adulto ayuda sonriente a un niño a hacer los deberes')}
            <h3>Refuerzo escolar</h3><p>Clases de apoyo, material y meriendas para que ningún niño ni niña abandone los estudios.</p><a class="link-more" href="#/dona">Colabora<span class="visually-hidden"> con el refuerzo escolar</span></a></article>
          <article class="story">${img('orientacion-laboral.jpg', 'Una orientadora laboral atiende a un hombre en una entrevista')}
            <h3>Empleo</h3><p>Orientación laboral, talleres y acompañamiento para encontrar trabajo.</p><a class="link-more" href="#/dona">Colabora<span class="visually-hidden"> con el programa de empleo</span></a></article>
        </div>
      </div>
    </section>
    <section class="section section-dark" aria-labelledby="impact-title">
      <div class="container split split-center">
        <div>
          <h2 id="impact-title" class="section-title">Nuestro impacto</h2>
          <div class="stats">
            <p class="stat"><span class="stat-value">${e.impact.people.toLocaleString('es-ES')}</span><span class="stat-label">personas acompañadas al año</span></p>
            <p class="stat"><span class="stat-value">${e.impact.meals.toLocaleString('es-ES')}</span><span class="stat-label">comidas servidas</span></p>
            <p class="stat"><span class="stat-value">${e.impact.volunteers}</span><span class="stat-label">personas voluntarias</span></p>
            <p class="stat"><span class="stat-value">${s.activeDonors}</span><span class="stat-label">donantes en ${s.year}</span></p>
          </div>
          <p class="quote">Cada euro cuenta: también acompañamos a personas mayores que viven solas.</p>
        </div>
        <figure class="figure-photo">${img('testimonio.jpg', 'Una mujer mayor sonríe a cámara', 1600, 1067)}<figcaption>Foto ilustrativa: Tima Miroshnichenko · Pexels</figcaption></figure>
      </div>
    </section>
    <section class="section" aria-labelledby="how-title">
      <div class="container">
        <h2 id="how-title" class="section-title">Cómo funciona tu donación</h2>
        <ol class="steps">
          <li><h3>Nos conoces</h3><p>Aquí tienes nuestra misión, cifras y contacto.</p></li>
          <li><h3>Donas</h3><p>Te registras con los datos que pide Hacienda y eliges cuánto y cada cuánto.</p></li>
          <li><h3>Descargas tu certificado</h3><p>En pantalla y en PDF, válido para la renta (art. 24 Ley 49/2002).</p></li>
          <li><h3>Ves tu impacto</h3><p>Rendimos cuentas con cifras claras de lo que logramos juntos.</p></li>
        </ol>
      </div>
    </section>
    <section class="band" aria-labelledby="band-title">
      ${img('grupo-voluntariado.jpg', 'Grupo de cinco personas voluntarias sonriendo al aire libre', 1600, 900, 'class="band-img"')}
      <div class="band-text">
        <h2 id="band-title">Juntos llegamos <span class="red">más lejos</span></h2>
        <p>${e.impact.volunteers} personas voluntarias y cientos de socios y socias hacen posible nuestro trabajo cada día.</p>
        <a class="btn btn-accent" href="#/dona?frecuencia=mensual">Hazte socio</a>
      </div>
    </section>
    <section class="section section-warm" aria-labelledby="tax-title">
      <div class="container split">
        <div>
          <h2 id="tax-title">Tu donación desgrava</h2>
          <p>Somos una entidad acogida a la <strong>Ley 49/2002</strong>. Desde 2024, en el IRPF recuperas el <strong>80 % de los primeros 250 €</strong> y el <strong>40 %</strong> del resto (<strong>45 %</strong> si nos donas al menos lo mismo tres años seguidos).</p>
          <a class="btn" href="#/desgrava">Calcula tu desgravación</a>
        </div>
        ${table({ caption: `Ejemplos con la escala vigente (${year()})`, columns: [
          { key: 'a', label: 'Donas al año' }, { key: 'd', label: 'Hacienda te devuelve', align: 'right' }, { key: 'c', label: 'Te cuesta', align: 'right' }],
          rows: [5000, 15000, 25000, 50000].map((c) => { const r = computeDeduction({ year: year(), amountCents: c }); return { a: formatCents(c), d: formatCents(r.deductionCents), c: formatCents(r.netCostCents) }; }) })}
      </div>
    </section>
    <section class="section" aria-labelledby="contact-title">
      <div class="container">
        <h2 id="contact-title">Contacto</h2>
        <dl class="kv">
          <dt>Dirección</dt><dd>${formatAddress(e.address)}</dd>
          <dt>Teléfono</dt><dd><a href="tel:${e.phone.replace(/\s/g, '')}">${e.phone}</a></dd>
          <dt>Correo</dt><dd><a href="mailto:${e.email}">${e.email}</a></dd>
          <dt>NIF</dt><dd>${e.nif}</dd>
        </dl>
      </div>
    </section>`,
    mount(root) {
      const form = $('#quick-donate', root);
      const update = () => {
        const freq = form.frecuencia.value, imp = Number(form.importe.value) * 100;
        $('#qd-impact', root).textContent = AMOUNTS.find((a) => a.cents === imp)?.impact || '';
        $('#qd-tax', root).innerHTML = String(taxSummary(imp, freq));
      };
      $$('input', form).forEach((i) => i.addEventListener('change', update));
      form.addEventListener('submit', (ev) => { ev.preventDefault(); location.hash = `#/dona?importe=${form.importe.value}&frecuencia=${form.frecuencia.value}`; });
    },
  };
}

export function aboutView() {
  const e = getEntity();
  return {
    title: 'Quiénes somos y transparencia',
    html: html`<div class="container page-head">
      <h1>Quiénes somos</h1>
      <p class="lead">${e.mission}</p>
      ${easyRead(['Somos una fundación sin ánimo de lucro.', 'Contamos en qué gastamos cada euro.', 'Hacienda nos reconoce para que tu donación desgrave.'])}
      <div class="cards">
        <section class="card" aria-labelledby="t-legal"><h2 id="t-legal" class="h4">Datos de la entidad</h2>
          <dl class="kv"><dt>Denominación</dt><dd>${e.name}</dd><dt>NIF</dt><dd>${e.nif}</dd><dt>Domicilio</dt><dd>${formatAddress(e.address)}</dd><dt>Registro</dt><dd>${e.registry}</dd>
          <dt>Régimen fiscal</dt><dd>${e.law49 ? 'Acogida al régimen fiscal especial de la Ley 49/2002' : 'No acogida a la Ley 49/2002'}</dd></dl></section>
        <section class="card" aria-labelledby="t-transp"><h2 id="t-transp" class="h4">Transparencia</h2>
          <p>Destinamos el <strong>85 %</strong> de los fondos a programas, el 10 % a gestión y el 5 % a captación.</p>
          <p>Presentamos cada año el <strong>modelo 182</strong> para que tus donaciones aparezcan ya en tu borrador de la renta.</p></section>
        <section class="card" aria-labelledby="t-team"><h2 id="t-team" class="h4">Equipo</h2>
          <p>${e.signer.name}, ${e.signer.role.toLowerCase()}, y un equipo de ${e.impact.volunteers} personas voluntarias.</p></section>
      </div>
    </div>`,
  };
}

/** Simulador público de desgravación (Req 8). */
export function taxesView() {
  const y = year();
  const years = Array.from({ length: y - 2016 + 1 }, (_, i) => y - i);
  return {
    title: 'Desgrava tu donación',
    html: html`<div class="container page-head">
      <h1>Desgrava tu donación</h1>
      <p class="lead">Calcula cuánto te devuelve Hacienda por donar a una entidad acogida a la Ley 49/2002.</p>
      ${easyRead(['Escribe cuánto dinero das en un año.', 'Te decimos cuánto te devuelve Hacienda.', 'Si das lo mismo o más 3 años seguidos, te devuelven más.'])}
      <div class="split">
        <form id="sim" class="card" novalidate aria-describedby="sim-note">
          <h2 class="h4">Tus datos</h2>
          ${field({ name: 'year', label: 'Ejercicio fiscal', options: years.map((v) => [v, String(v)]), value: y })}
          ${field({ name: 'amount', label: 'Importe donado a la entidad en el año (€)', value: '150', inputmode: 'decimal', required: true })}
          <fieldset class="radio-group"><legend>Declaras como</legend><div class="radio-row">
            <label class="radio-card"><input type="radio" name="nature" value="F" checked> Persona física (IRPF)</label>
            <label class="radio-card"><input type="radio" name="nature" value="J"> Empresa (Impuesto sobre Sociedades)</label></div></fieldset>
          <fieldset><legend>Donaciones a esta entidad en años anteriores</legend>
            <p class="hint">Sirve para saber si eres <strong>donante recurrente</strong>.</p>
            <div class="grid-2">
              ${field({ name: 'prev2', label: 'Hace dos años (€)', value: '0', inputmode: 'decimal' })}
              ${field({ name: 'prev1', label: 'El año pasado (€)', value: '0', inputmode: 'decimal' })}
            </div>
          </fieldset>
          ${field({ name: 'base', label: 'Base liquidable (€, opcional)', inputmode: 'decimal', hint: 'Si la indicas, aplicamos el límite del 10 % de la base.' })}
          <button class="btn" type="submit">Calcular</button>
        </form>
        <section aria-labelledby="sim-result-title">
          <h2 id="sim-result-title" class="h4">Resultado</h2>
          <div id="sim-result" aria-live="polite"></div>
        </section>
      </div>
      <section class="section" aria-labelledby="scales-title">
        <h2 id="scales-title">Escalas aplicadas por ejercicio</h2>
        ${table({ caption: 'Porcentajes de deducción estatal en el IRPF (Ley 49/2002, art. 19)', columns: [
          { key: 'label', label: 'Ejercicios' }, { key: 'tramo', label: 'Primer tramo' }, { key: 'rest', label: 'Resto' }, { key: 'rec', label: 'Resto si eres recurrente' }, { key: 'src', label: 'Fuente' }],
          rows: SCALES.map((s) => ({ label: s.label, tramo: `${s.irpf.low} % de los primeros ${s.irpf.threshold / 100} €`, rest: `${s.irpf.rest} %`, rec: `${s.irpf.recurrent} %`, src: s.source })) })}
        <p class="hint" id="sim-note">Cálculo orientativo de la deducción estatal. Límite: 10 % de la base liquidable. No incluye deducciones autonómicas. La escala 2016–2019 es la del <a href="https://sede.agenciatributaria.gob.es/Sede/Ayuda/17Presentacion/100/9_4.shtml" rel="noopener">manual de la AEAT del ejercicio 2017 (apartado 9.4)</a>.</p>
      </section>
    </div>`,
    mount(root) {
      const form = $('#sim', root);
      const run = (ev) => { ev?.preventDefault(); $('#sim-result', root).innerHTML = String(renderSimulation(form)); };
      form.addEventListener('submit', run);
      form.addEventListener('change', run);
      run();
    },
  };
}

export function renderSimulation(form, byYearOverride) {
  const v = Object.fromEntries(new FormData(form));
  const y = Number(v.year);
  const amount = parseAmountToCents(v.amount || '0');
  if (Number.isNaN(amount) || amount <= 0) return html`<p class="alert alert-warn" role="alert">Escribe un importe mayor que 0 € (por ejemplo, 150 o 150,50).</p>`;
  const byYear = byYearOverride || { [y]: amount, [y - 1]: parseAmountToCents(v.prev1 || '0') || 0, [y - 2]: parseAmountToCents(v.prev2 || '0') || 0 };
  byYear[y] = amount;
  const recurrent = isRecurrent(byYear, y);
  const base = v.base ? parseAmountToCents(v.base) : null;
  const r = computeDeduction({ year: y, amountCents: amount, nature: v.nature || 'F', recurrent, taxBaseCents: Number.isNaN(base) ? null : base });
  return html`<div class="card">
    <p class="stat-value">${formatCents(r.deductionCents)}</p>
    <p>te devuelve Hacienda. Tu donación de ${formatCents(r.amountCents)} te cuesta en realidad <strong>${formatCents(r.netCostCents)}</strong> (deducción efectiva del ${(r.effectiveRate * 100).toFixed(1).replace('.', ',')} %).</p>
    <p>${recurrent ? html`<span class="badge badge-success">Donante recurrente</span> Has donado a esta entidad los dos años anteriores con importes iguales o crecientes: se aplica el porcentaje incrementado.` : html`<span class="badge badge-info">No recurrente</span> Si donas al menos lo mismo tres años seguidos a esta entidad, el porcentaje sube.`}</p>
    ${r.limited ? html`<p class="alert alert-warn">Se ha aplicado el límite del ${r.limitPct} % de la base: solo ${formatCents(r.baseCents)} dan derecho a deducción.</p>` : ''}
    ${table({ caption: `Desglose (${r.nature === 'J' ? 'Impuesto sobre Sociedades' : 'IRPF'}, escala ${r.scale.label})`, columns: [
      { key: 'label', label: 'Tramo' }, { key: 'base', label: 'Base', align: 'right' }, { key: 'rate', label: '%', align: 'right' }, { key: 'ded', label: 'Deducción', align: 'right' }],
      rows: r.tramos.map((t) => ({ label: t.label, base: formatCents(t.baseCents), rate: `${t.rate} %`, ded: formatCents(t.deductionCents) })) })}
  </div>`;
}
