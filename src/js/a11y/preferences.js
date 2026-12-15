// Panel de accesibilidad: alto contraste, tamaño de texto, reducir movimiento, lectura fácil y voz. Req 10.4
// Las preferencias se guardan en localStorage solo si la persona lo consiente (Req 12.7);
// si no, en sessionStorage y se borran al cerrar el navegador.
import { $, announce } from '../ui/dom.js';

const KEY = 'nubecomun.a11y';
const defaults = { contrast: false, scale: 100, motion: false, easy: false };
let persistent = false;
let prefs = { ...defaults, ...read() };

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
function store() {
  const value = JSON.stringify(prefs);
  if (persistent) { localStorage.setItem(KEY, value); sessionStorage.removeItem(KEY); }
  else { sessionStorage.setItem(KEY, value); localStorage.removeItem(KEY); }
}

function apply() {
  const root = document.documentElement;
  root.classList.toggle('a11y-contrast', prefs.contrast);
  root.classList.toggle('a11y-reduce-motion', prefs.motion);
  root.classList.toggle('a11y-easy', prefs.easy);
  root.classList.toggle('a11y-large', prefs.scale >= 150); // sin cabecera fija con texto grande (WCAG 1.4.10)
  root.style.setProperty('--font-scale', String(prefs.scale / 100));
  store();
  document.dispatchEvent(new CustomEvent('a11y:changed', { detail: { ...prefs } }));
}

/** Elige dónde se guardan las preferencias según el consentimiento (Req 12.7). */
export function setPersistence(allowed) { persistent = !!allowed; store(); }
export const getPrefs = () => ({ ...prefs });

const MESSAGES = {
  contrast: ['Alto contraste activado', 'Alto contraste desactivado'],
  motion: ['Movimiento reducido', 'Movimiento normal'],
  easy: ['Lectura fácil activada: verás resúmenes sencillos', 'Lectura fácil desactivada'],
};
export function setPref(key, value) {
  prefs[key] = key === 'scale' ? Number(value) : !!value;
  apply();
  announce(key === 'scale' ? `Tamaño de texto al ${prefs.scale} %` : MESSAGES[key][prefs[key] ? 0 : 1]);
}
export function resetPrefs() { prefs = { ...defaults }; apply(); announce('Preferencias restablecidas'); }

/** Conecta un grupo de controles (panel superior o aviso de bienvenida) con las preferencias. */
export function bindControls({ contrast, motion, easy, scale }) {
  const sync = () => {
    if (contrast) contrast.checked = prefs.contrast;
    if (motion) motion.checked = prefs.motion;
    if (easy) easy.checked = prefs.easy;
    if (scale) scale.value = String(prefs.scale);
  };
  [['contrast', contrast], ['motion', motion], ['easy', easy]].forEach(([k, el]) => el?.addEventListener('change', () => setPref(k, el.checked)));
  scale?.addEventListener('change', () => setPref('scale', scale.value));
  document.addEventListener('a11y:changed', sync);
  sync();
}

export function initA11yPanel() {
  apply();
  const toggle = $('#a11y-toggle'), panel = $('#a11y-panel');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    if (open) panel.querySelector('input,select,button')?.focus();
  });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { panel.hidden = true; toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); } });
  bindControls({ contrast: $('#pref-contrast'), motion: $('#pref-motion'), easy: $('#pref-easy'), scale: $('#pref-scale') });
  $('#pref-reset').addEventListener('click', resetPrefs);

  // Lectura en voz alta con la voz del navegador (es-ES)
  const read = $('#pref-read'), stop = $('#pref-stop');
  if (!('speechSynthesis' in window)) { read.disabled = true; read.textContent = 'Lectura en voz alta no disponible'; return; }
  read.addEventListener('click', () => speak($('#main').innerText));
  stop.addEventListener('click', stopSpeaking);
  document.addEventListener('route:rendered', () => speechSynthesis.cancel());
}

export function stopSpeaking() { if ('speechSynthesis' in window) { speechSynthesis.cancel(); announce('Lectura detenida'); } }

export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const voice = speechSynthesis.getVoices().find((v) => v.lang?.startsWith('es-ES')) || speechSynthesis.getVoices().find((v) => v.lang?.startsWith('es'));
  // Se trocea por frases para evitar el corte de Chrome en textos largos
  const chunks = String(text).replace(/\s+/g, ' ').match(/[^.!?:]+[.!?:]?/g) || [];
  chunks.forEach((c) => { const u = new SpeechSynthesisUtterance(c.trim()); u.lang = 'es-ES'; if (voice) u.voice = voice; u.rate = 1; speechSynthesis.speak(u); });
}
