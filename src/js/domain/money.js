// Importes en céntimos (enteros). Req 3.2
const fmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

/** Convierte "1.234,56", "1234.56" o 12.5 a céntimos. Devuelve NaN si no es válido o tiene más de 2 decimales. */
export function parseAmountToCents(input) {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return NaN;
    const cents = Math.round(input * 100);
    return Math.abs(cents / 100 - input) < 1e-9 ? cents : NaN;
  }
  let s = String(input ?? '').trim().replace(/\s|€/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); // formato español
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  const [int, dec = ''] = s.split('.');
  return Number(int) * 100 + Number((dec + '00').slice(0, 2));
}

export const formatCents = (cents) => fmt.format((cents || 0) / 100);
export const centsToNumber = (cents) => Math.round(cents) / 100;
export const roundCents = (x) => Math.round(x);
