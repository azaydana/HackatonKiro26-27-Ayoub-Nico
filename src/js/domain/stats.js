// Cifras del cuadro de mando (paso 4 del recorrido: la ONG ve su impacto).
import { isRecurrent, totalsByYear } from './deduction.js';

export function dashboardStats({ donors, donations, plans, year }) {
  const y = Number(year);
  const inYear = donations.filter((d) => d.date.startsWith(String(y)));
  const prevYear = donations.filter((d) => d.date.startsWith(String(y - 1)));
  const total = inYear.reduce((s, d) => s + d.amountCents, 0);
  const prevTotal = prevYear.reduce((s, d) => s + d.amountCents, 0);
  const donorIds = new Set(inYear.map((d) => d.donorId));
  const monthly = Array.from({ length: 12 }, (_, i) => {
    const mm = String(i + 1).padStart(2, '0');
    return inYear.filter((d) => d.date.slice(5, 7) === mm).reduce((s, d) => s + d.amountCents, 0);
  });
  const byMethod = {};
  for (const d of inYear) byMethod[d.method] = (byMethod[d.method] || 0) + d.amountCents;
  const recurrentDonors = donors.filter((dn) => isRecurrent(totalsByYear(donations.filter((d) => d.donorId === dn.id)), y));
  return {
    year: y, totalCents: total, prevTotalCents: prevTotal,
    growth: prevTotal ? (total - prevTotal) / prevTotal : null,
    donations: inYear.length, activeDonors: donorIds.size,
    averageCents: inYear.length ? Math.round(total / inYear.length) : 0,
    recurrentDonors: recurrentDonors.length,
    activePlans: plans.filter((p) => p.active).length,
    monthly, byMethod,
  };
}

export function yearsWithDonations(donations) {
  return [...new Set(donations.map((d) => Number(d.date.slice(0, 4))))].sort((a, b) => b - a);
}
