// Arranque de la aplicación y tabla de rutas.
import { initStore } from './store/repository.js';
import { route, startRouter } from './ui/router.js';
import { $ } from './ui/dom.js';
import { initA11yPanel, setPersistence } from './a11y/preferences.js';
import { initConsent, getConsent } from './ui/consent.js';
import { homeView, aboutView, taxesView } from './views/public.js';
import { donateView, thanksView } from './views/donate.js';
import { certificateView } from './views/certificate.js';
import { donorAreaView } from './views/donor-area.js';
import { legalView } from './views/legal.js';
import * as admin from './views/admin.js';
import { html } from './ui/dom.js';

const guarded = (view) => (ctx) => (admin.adminGuard() ? view(ctx) : admin.adminLogin());

async function main() {
  try { await initStore(); } catch (err) {
    $('#main').innerHTML = String(html`<div class="container page-head"><h1>No se pudieron cargar los datos</h1><p>Arranca la aplicación con <code>npm start</code> y abre <code>http://localhost:8080</code>. (${err.message})</p></div>`);
    return;
  }
  admin.syncBrand();
  setPersistence(getConsent()?.preferences); // dónde se guardan las preferencias (Req 12.7)
  initA11yPanel();

  // Enlace "saltar al contenido" sin alterar la ruta del hash (Req 10.1)
  $('#skip-link').addEventListener('click', (e) => { e.preventDefault(); $('#main').focus(); });
  // Menú plegable en móvil (Req 11.1)
  const toggle = $('#nav-toggle'), nav = $('#primary-nav');
  toggle.addEventListener('click', () => { const open = toggle.getAttribute('aria-expanded') !== 'true'; toggle.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); });
  document.addEventListener('route:rendered', () => { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); });

  route('/', homeView);
  route('/quienes-somos', aboutView);
  route('/dona', donateView);
  route('/gracias', thanksView);
  route('/desgrava', taxesView);
  route('/mi-area', donorAreaView);
  route('/certificado/:kind/:id', certificateView);
  route('/certificado/:kind/:id/:year', certificateView);
  route('/legal/:page', legalView);
  route('/panel', guarded(admin.dashboard));
  route('/panel/entidad', guarded(admin.entityView));
  route('/panel/donantes', guarded(admin.donorsView));
  route('/panel/donantes/nuevo', guarded(admin.donorFormView));
  route('/panel/donantes/:id', guarded(admin.donorDetailView));
  route('/panel/donantes/:id/editar', guarded(admin.donorFormView));
  route('/panel/donaciones', guarded(admin.donationsView));
  route('/panel/periodicas', guarded(admin.plansView));
  route('/panel/certificados', guarded(admin.certificatesView));
  route('/panel/simulador', guarded(admin.simulatorView));
  route('/panel/modelo-182', guarded(admin.modelo182View));

  startRouter({
    name: 'Fundación Nube Común',
    notFound: () => ({ title: 'Página no encontrada', html: html`<div class="container page-head"><h1>Página no encontrada</h1><p><a href="#/">Volver al inicio</a></p></div>` }),
  });
  initConsent(); // aviso de bienvenida: cookies y accesibilidad (Req 12.6)
}
main();
