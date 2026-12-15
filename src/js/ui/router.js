// Router por hash accesible (Req 10.3): título, foco en h1 y anuncio en región viva.
import { $, $$, announce } from './dom.js';

const routes = [];
export function route(pattern, handler) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
  routes.push({ re, keys, handler });
}

export function parseHash() {
  const h = location.hash.slice(1) || '/';
  const [path, qs = ''] = h.split('?');
  return { path, query: Object.fromEntries(new URLSearchParams(qs)) };
}

export const navigate = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

let siteName = '';
export function startRouter({ name, mount = '#main', notFound, guard }) {
  siteName = name;
  render = renderImpl;
  window.addEventListener('hashchange', () => render());
  async function renderImpl({ initial = false } = {}) {
    const { path, query } = parseHash();
    if (!location.hash.startsWith('#/') && location.hash) return; // anclas internas
    let match = null;
    for (const r of routes) { const m = path.match(r.re); if (m) { match = { r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) }; break; } }
    const handler = match ? match.r.handler : notFound;
    const ctx = { params: match?.params || {}, query, path };
    const redirect = guard?.(ctx);
    if (redirect) { location.replace(redirect); return; }
    const root = $(mount);
    const view = await handler(ctx);
    root.innerHTML = String(view.html);
    document.title = `${view.title} · ${siteName}`;
    $$('.nav a[href^="#/"]').forEach((a) => {
      const href = a.getAttribute('href').slice(1);
      const active = href === '/' ? path === '/' : path === href || path.startsWith(href + '/');
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.body.dataset.section = path.startsWith('/panel') ? 'panel' : 'public';
    view.mount?.(root, ctx);
    if (!initial) {
      const h1 = root.querySelector('h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: false }); }
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
      announce(`Página cargada: ${view.title}`);
    }
    document.dispatchEvent(new CustomEvent('route:rendered'));
  }
  render({ initial: true });
}
export let render = () => {};
