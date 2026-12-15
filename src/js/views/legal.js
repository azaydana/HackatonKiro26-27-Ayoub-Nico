// Textos legales orientativos (RGPD, LOPDGDD, LSSI). Req 12.1
import { html } from '../ui/dom.js';
import { getEntity, PRIVACY_VERSION } from '../store/repository.js';
import { formatAddress } from '../domain/certificate.js';

const DISCLAIMER = html`<p class="alert alert-warn"><strong>Texto orientativo</strong>, pendiente de revisión jurídica.</p>`;

export function legalView({ params }) {
  const e = getEntity();
  const pages = {
    'aviso-legal': { title: 'Aviso legal', body: html`
      <h2>Titular del sitio web</h2>
      <p>En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI), se informa: titular <strong>${e.name}</strong>, NIF ${e.nif}, domicilio en ${formatAddress(e.address)}, correo ${e.email}, teléfono ${e.phone}. Inscrita en ${e.registry}.</p>
      <h2>Condiciones de uso</h2><p>El acceso a este sitio es gratuito. La persona usuaria se compromete a hacer un uso adecuado de los contenidos y a facilitar datos veraces.</p>
      <h2>Propiedad intelectual</h2><p>Los contenidos, el logotipo y el diseño son propiedad de la entidad o se usan con licencia. Las fotografías proceden de bancos de imágenes con licencia libre (Pexels y Unsplash); los créditos figuran en el pie de página.</p>
      <h2>Responsabilidad</h2><p>La información fiscal y los simuladores son orientativos y no sustituyen el asesoramiento profesional ni la información oficial de la Agencia Tributaria.</p>
      <h2>Legislación aplicable</h2><p>Legislación española.</p>` },
    privacidad: { title: 'Política de privacidad', body: html`
      <p>Versión ${PRIVACY_VERSION}. Guardamos qué versión aceptas y cuándo.</p>
      <h2>¿Quién es el responsable?</h2><p>${e.name}, NIF ${e.nif}, ${formatAddress(e.address)}. Contacto: ${e.email}.</p>
      <h2>¿Qué datos tratamos?</h2><p>Solo los necesarios: nombre y apellidos o razón social, NIF, domicilio fiscal, donaciones (fecha, importe y forma de pago) y, si nos lo das, tu correo electrónico.</p><p><strong>Datos de pago:</strong> nunca guardamos el número completo ni el código de seguridad (CVC) de tu tarjeta; solo la marca, los 4 últimos dígitos y la referencia del pago. En la domiciliación guardamos el IBAN enmascarado y la referencia del mandato SEPA. Con Bizum no guardamos tu número de móvil.</p>
      <h2>¿Para qué?</h2><ul><li>Gestionar tus donaciones y donaciones periódicas.</li><li>Emitir tus certificados de donación (art. 24 Ley 49/2002).</li><li>Presentar la declaración informativa de donativos (modelo 182) ante la Agencia Tributaria.</li></ul>
      <h2>¿Con qué legitimación?</h2><p>Tu consentimiento (art. 6.1.a RGPD) y el cumplimiento de obligaciones legales tributarias (art. 6.1.c RGPD).</p>
      <h2>¿Cuánto tiempo los guardamos?</h2><p>Mientras mantengas la relación con la entidad y, después, bloqueados durante los plazos de prescripción tributaria (4 años) según el art. 32 de la LOPDGDD.</p>
      <h2>¿A quién se comunican?</h2><p>A la Agencia Tributaria por obligación legal. No hay transferencias internacionales.</p>
      <h2>¿Qué derechos tienes?</h2><p>Acceso, rectificación, supresión, oposición, limitación y portabilidad. Puedes consultar, exportar y solicitar la supresión de tus datos en <a href="#/mi-area">Mi área</a> o escribir a ${e.email}. Puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
      <h2>Seguridad</h2><p>Los datos se almacenan de forma local en tu dispositivo. Los códigos de acceso y contraseñas se guardan cifrados (PBKDF2-SHA-256 con sal) y el NIF se muestra parcialmente oculto en los listados.</p>` },
    cookies: { title: 'Política de cookies', body: html`
      <p>Este sitio <strong>no usa cookies</strong> propias ni de terceros, ni herramientas de analítica o publicidad.</p>
      <h2>Qué guardamos en tu navegador</h2>
      <ul>
        <li><strong>Necesario (siempre activo)</strong>: los datos de la aplicación (<code>localStorage</code>), la sesión abierta en Mi área o en el panel (<code>sessionStorage</code>) y tu elección sobre el aviso de bienvenida (versión y fecha). Son imprescindibles para el servicio que pides y están exentos de consentimiento (art. 22.2 LSSI).</li>
        <li><strong>Preferencias (opcional)</strong>: tus ajustes de accesibilidad (contraste, tamaño del texto, movimiento y lectura fácil). Solo se recuerdan entre visitas si lo aceptas; si no, se borran al cerrar el navegador.</li>
      </ul>
      <h2>Cómo cambiar tu elección</h2>
      <p>Pulsa «Cookies y preferencias» en el pie de cualquier página. También puedes borrar estos datos desde la configuración de tu navegador.</p>` },
    accesibilidad: { title: 'Declaración de accesibilidad', body: html`
      <p>${e.name} se compromete a que este sitio web cumpla el nivel <strong>AA de las WCAG 2.1</strong> (Real Decreto 1112/2018 y norma UNE-EN 301549).</p>
      <h2>Situación de cumplimiento</h2><p>Parcialmente conforme: sitio revisado con teclado, lector de pantalla, zoom al 200 % y anchos desde 320 px. Contraste mínimo de 4,5:1.</p>
      <h2>Ayudas disponibles</h2><ul><li>Panel «Accesibilidad»: alto contraste, tamaño del texto hasta 200 %, reducir movimiento, lectura fácil y lectura en voz alta.</li><li>Enlace para saltar al contenido, foco visible y navegación completa con teclado.</li><li>Tablas que se adaptan a pantallas pequeñas y gráficos con tabla de datos.</li></ul>
      <h2>Limitaciones conocidas</h2><p>El PDF generado no está etiquetado (PDF/UA); la versión en pantalla del certificado es plenamente accesible y se puede imprimir.</p>
      <h2>Contacto</h2><p>Si encuentras alguna barrera, escríbenos a ${e.email}.</p>` },
  };
  const p = pages[params.page];
  if (!p) return { title: 'Página no encontrada', html: html`<div class="container page-head"><h1>Página no encontrada</h1></div>` };
  return { title: p.title, html: html`<div class="container page-head legal-page"><h1>${p.title}</h1>${DISCLAIMER}${p.body}</div>` };
}
