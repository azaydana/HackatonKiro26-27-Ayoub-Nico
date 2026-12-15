// Aviso de bienvenida: cookies/almacenamiento + accesibilidad. Req 12.6–12.10
// Usa <dialog> nativo con showModal(): atrapa el foco, Esc cierra y el fondo queda inerte.
import { $, announce } from './dom.js';
import { bindControls, setPersistence, speak, stopSpeaking } from '../a11y/preferences.js';

const KEY = 'nubecomun.consent';
export const CONSENT_VERSION = '1.0';

export function getConsent() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    return c?.version === CONSENT_VERSION ? c : null;
  } catch { return null; }
}

function saveConsent(preferences) {
  const record = { version: CONSENT_VERSION, decidedAt: new Date().toISOString(), preferences: !!preferences };
  localStorage.setItem(KEY, JSON.stringify(record)); // almacenamiento técnico: guarda la propia elección
  setPersistence(record.preferences);
  return record;
}

const onLegalPage = () => location.hash.startsWith('#/legal/');

export function initConsent() {
  const dlg = $('#welcome-dialog');
  const prefsBox = $('#consent-prefs');
  if (!dlg || typeof dlg.showModal !== 'function') return;

  bindControls({ contrast: $('#w-contrast'), motion: $('#w-motion'), easy: $('#w-easy'), scale: $('#w-scale') });

  const open = () => {
    if (dlg.open) return;
    prefsBox.checked = getConsent()?.preferences ?? false;
    dlg.showModal();
    $('#welcome-title').focus();
  };

  // Cerrar con un botón del formulario (method="dialog") o con Esc
  dlg.addEventListener('close', () => {
    stopSpeaking();
    const choice = dlg.returnValue;
    if (choice === 'legal') return; // ha ido a leer un texto legal: se vuelve a mostrar después
    const preferences = choice === 'all' ? true : choice === 'save' ? prefsBox.checked : false; // Esc o «Solo necesarias» → false (Req 12.8)
    saveConsent(preferences);
    announce(preferences ? 'Preferencias guardadas: recordaremos tus ajustes de accesibilidad.' : 'Solo usaremos el almacenamiento necesario.');
    dlg.returnValue = '';
  });
  dlg.addEventListener('cancel', () => { dlg.returnValue = 'necessary'; });

  // Los enlaces legales cierran el aviso temporalmente para poder leer la página (Req 12.10)
  dlg.querySelectorAll('a[href^="#/legal/"]').forEach((a) => a.addEventListener('click', () => dlg.close('legal')));

  $('#w-listen').addEventListener('click', () => speak($('#welcome-form').innerText));
  $('#open-consent').addEventListener('click', open);

  document.addEventListener('route:rendered', () => { if (!getConsent() && !onLegalPage()) open(); });
  if (!getConsent() && !onLegalPage()) open();
}
