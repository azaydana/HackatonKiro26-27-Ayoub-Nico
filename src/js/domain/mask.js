// Req 12.3 — Datos ocultos parcialmente en listados.
export function maskNif(nif) {
  const s = String(nif ?? '');
  if (s.length <= 5) return '*'.repeat(s.length);
  return '*'.repeat(s.length - 5) + s.slice(-5);
}
export function maskEmail(email) {
  const [user, domain] = String(email ?? '').split('@');
  if (!domain) return '';
  return (user.slice(0, 1) || '*') + '***@' + domain;
}
