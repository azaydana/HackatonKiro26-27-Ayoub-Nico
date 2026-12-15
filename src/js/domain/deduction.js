// Simulador de deducción por donativos (Ley 49/2002). Req 8.
// Fuentes: AEAT Manual IRPF ejercicio 2017 ap. 9.4 (escala 2016-2019); RDL 17/2020 (2020-2023);
// RDL 6/2023 (2024+); Diseño de registro modelo 182 ejercicio 2025 (definición de recurrencia).

/** Escalas IRPF (art. 19) e IS (art. 20) por rango de ejercicios. Porcentajes en puntos. */
export const SCALES = [
  { from: 2016, to: 2019, label: '2016–2019', source: 'Manual AEAT ejercicio 2017, apartado 9.4 (Ley 27/2014)',
    irpf: { threshold: 15000, low: 75, rest: 30, recurrent: 35, limitPct: 10 },
    is: { rate: 35, recurrent: 40, limitPct: 10 } },
  { from: 2020, to: 2023, label: '2020–2023', source: 'Real Decreto-ley 17/2020',
    irpf: { threshold: 15000, low: 80, rest: 35, recurrent: 40, limitPct: 10 },
    is: { rate: 35, recurrent: 40, limitPct: 10 } },
  { from: 2024, to: 9999, label: '2024 en adelante (vigente)', source: 'Real Decreto-ley 6/2023 (modifica la Ley 49/2002)',
    irpf: { threshold: 25000, low: 80, rest: 40, recurrent: 45, limitPct: 10 },
    is: { rate: 40, recurrent: 50, limitPct: 15 } },
];

export const PRIORITY_BONUS = 5; // actividades prioritarias de mecenazgo: +5 puntos (art. 22)

export function scaleForYear(year) {
  const y = Number(year);
  const s = SCALES.find((sc) => y >= sc.from && y <= sc.to);
  if (!s) throw new RangeError(`No hay escala para el ejercicio ${year} (desde 2016).`);
  return s;
}

/**
 * Recurrencia (Req 8.2). byYear: { [año]: céntimos donados a ESTA entidad }.
 * Hasta 2023: donativos en N-1 y N-2 con D(N-1) >= D(N-2).
 * Desde 2024: además D(N) >= D(N-1) (importe del ejercicio y del anterior iguales o superiores al inmediato anterior).
 */
export function isRecurrent(byYear, year) {
  const y = Number(year);
  const d = (k) => Number(byYear?.[k] || 0);
  const n = d(y), n1 = d(y - 1), n2 = d(y - 2);
  if (n1 <= 0 || n2 <= 0) return false;
  if (n1 < n2) return false;
  if (y >= 2024 && n < n1) return false;
  return true;
}

export function explainRecurrence(byYear, year) {
  const y = Number(year);
  const d = (k) => Number(byYear?.[k] || 0);
  const ok = isRecurrent(byYear, y);
  const parts = [`${y - 2}: ${(d(y - 2) / 100).toFixed(2)} €`, `${y - 1}: ${(d(y - 1) / 100).toFixed(2)} €`, `${y}: ${(d(y) / 100).toFixed(2)} €`];
  const rule = y >= 2024
    ? 'Has donado a esta entidad en los dos años anteriores y cada año igual o más que el año anterior (también este año).'
    : 'Has donado a esta entidad en los dos años anteriores y el último año igual o más que el anterior.';
  return { recurrent: ok, history: parts, rule };
}

/**
 * Calcula la deducción estatal (Req 8.1, 8.3, 8.4).
 * @param {object} p
 * @param {number} p.year ejercicio
 * @param {number} p.amountCents total donado a la entidad en el ejercicio
 * @param {'F'|'J'} [p.nature='F'] persona física (IRPF) o jurídica (IS)
 * @param {boolean} [p.recurrent=false]
 * @param {boolean} [p.priority=false] actividad prioritaria de mecenazgo
 * @param {number|null} [p.taxBaseCents] base liquidable (IRPF) o imponible (IS) para aplicar el límite
 */
export function computeDeduction({ year, amountCents, nature = 'F', recurrent = false, priority = false, taxBaseCents = null }) {
  const scale = scaleForYear(year);
  const bonus = priority ? PRIORITY_BONUS : 0;
  const amount = Math.max(0, Math.round(amountCents || 0));
  const tramos = [];
  let limitPct, base, deduction;

  if (nature === 'J') {
    limitPct = scale.is.limitPct + bonus;
    base = limitBase(amount, taxBaseCents, limitPct);
    const rate = (recurrent ? scale.is.recurrent : scale.is.rate) + bonus;
    deduction = Math.round(base * rate / 100);
    tramos.push({ label: recurrent ? 'Donación (recurrente)' : 'Donación', baseCents: base, rate, deductionCents: deduction });
  } else {
    const t = scale.irpf;
    limitPct = t.limitPct + bonus;
    base = limitBase(amount, taxBaseCents, limitPct);
    const lowBase = Math.min(base, t.threshold);
    const restBase = Math.max(0, base - t.threshold);
    const lowRate = t.low + bonus;
    const restRate = (recurrent ? t.recurrent : t.rest) + bonus;
    const lowDed = Math.round(lowBase * lowRate / 100);
    const restDed = Math.round(restBase * restRate / 100);
    tramos.push({ label: `Primeros ${t.threshold / 100} €`, baseCents: lowBase, rate: lowRate, deductionCents: lowDed });
    if (restBase > 0) tramos.push({ label: recurrent ? `Resto (donante recurrente)` : 'Resto', baseCents: restBase, rate: restRate, deductionCents: restDed });
    deduction = lowDed + restDed;
  }
  return {
    year: Number(year), scale, nature, recurrent, priority,
    amountCents: amount, baseCents: base, limited: base < amount, limitPct,
    deductionCents: deduction, netCostCents: amount - deduction,
    effectiveRate: amount ? deduction / amount : 0, tramos,
  };
}

function limitBase(amount, taxBaseCents, limitPct) {
  if (taxBaseCents == null || taxBaseCents === '' || Number.isNaN(Number(taxBaseCents))) return amount;
  return Math.min(amount, Math.floor(Number(taxBaseCents) * limitPct / 100));
}

/**
 * % de deducción que se declara en el modelo 182 (pos. 79-83). Req 9.2.
 * IRPF: el del tramo que excede del umbral; si la base no lo excede, el del tramo bajo. IS: el tipo del IS.
 */
export function modelo182Percentage({ year, amountCents, nature, recurrent, priority = false }) {
  const scale = scaleForYear(year);
  const bonus = priority ? PRIORITY_BONUS : 0;
  if (nature === 'J') return (recurrent ? scale.is.recurrent : scale.is.rate) + bonus;
  const t = scale.irpf;
  if (amountCents <= t.threshold) return t.low + bonus;
  return (recurrent ? t.recurrent : t.rest) + bonus;
}

/** Suma por año de las donaciones de un donante: { 2024: 12000, ... } */
export function totalsByYear(donations) {
  const out = {};
  for (const d of donations) {
    const y = Number(String(d.date).slice(0, 4));
    out[y] = (out[y] || 0) + d.amountCents;
  }
  return out;
}
