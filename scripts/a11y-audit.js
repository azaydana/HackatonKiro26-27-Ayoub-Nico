// Auditoría rápida en el navegador (pegar en la consola de DevTools o ejecutar con Claude in Chrome).
// Comprueba: contraste de texto (WCAG 1.4.3), desbordamiento horizontal (1.4.10), objetivos táctiles < 44 px,
// imágenes sin alt, campos sin etiqueta, h1 único y lang.
(() => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); const c = parse(s.backgroundColor); if (s.backgroundImage !== 'none' && s.backgroundImage.includes('gradient')) { const m = s.backgroundImage.match(/rgb[a]?\([^)]+\)/); if (m) return parse(m[0]); } if (c && c.a > 0.5) return c; } return { r: 255, g: 255, b: 255 }; };
  const issues = { contrast: [], targets: [], alt: [], labels: [] };
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[hidden]') && !el.closest('.visually-hidden'); };
  document.querySelectorAll('body *').forEach((el) => {
    if (!vis(el)) return;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (own) {
      const s = getComputedStyle(el); const fg = parse(s.color); const bg = bgOf(el);
      const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && Number(s.fontWeight) >= 700);
      if (ratio < (large ? 3 : 4.5)) issues.contrast.push(`${ratio.toFixed(2)} · ${el.tagName.toLowerCase()}.${el.className} · "${el.textContent.trim().slice(0, 40)}"`);
    }
    if (el.matches('a,button,input,select,textarea,summary') && !el.closest('p,li,dd,td,th,label,.hint')) {
      const r = el.getBoundingClientRect();
      if ((r.height < 44 || r.width < 24) && !el.matches('input[type=checkbox],input[type=radio]')) issues.targets.push(`${Math.round(r.width)}x${Math.round(r.height)} · ${el.tagName.toLowerCase()} "${(el.textContent || el.name || '').trim().slice(0, 30)}"`);
    }
  });
  document.querySelectorAll('img:not([alt])').forEach((i) => issues.alt.push(i.src));
  document.querySelectorAll('input:not([type=hidden]),select,textarea').forEach((i) => { if (!i.labels?.length && !i.getAttribute('aria-label') && !i.getAttribute('aria-labelledby')) issues.labels.push(i.name || i.id); });
  return { width: innerWidth, overflowX: document.documentElement.scrollWidth > innerWidth, lang: document.documentElement.lang, h1: document.querySelectorAll('main h1').length, ...issues };
})();
