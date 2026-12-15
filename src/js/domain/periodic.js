// Donaciones periódicas: cálculo de cuotas vencidas. Req 7.1, 7.2.
export const FREQUENCIES = { mensual: 1, trimestral: 3, anual: 12 };

function addMonths(iso, months, day) {
  const [y, m] = iso.split('-').map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12), nm = total % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${ny}-${String(nm + 1).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`;
}

/** Fechas de cargo desde startDate hasta today (incluido). */
export function dueDates(plan, today) {
  const step = FREQUENCIES[plan.frequency];
  if (!step) throw new Error(`Frecuencia no válida: ${plan.frequency}`);
  const day = Number(plan.startDate.slice(8, 10));
  const out = [];
  for (let i = 0, d = plan.startDate; d <= today && i < 1200; i++, d = addMonths(plan.startDate, i * step, day)) out.push(d);
  return out;
}

/** Cuotas aún no registradas (no duplica: compara planId + fecha). */
export function pendingInstallments(plan, donations, today) {
  if (!plan.active) return [];
  const done = new Set(donations.filter((d) => d.planId === plan.id).map((d) => d.date));
  return dueDates(plan, today).filter((d) => !done.has(d));
}
