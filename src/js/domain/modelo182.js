// Exportación para el modelo 182 (declaración informativa de donativos). Req 9.
// Diseño de registro AEAT, ejercicio 2025 (Orden EHA/3021/2007 actualizada por Orden HAC/1430/2025).
import { isRecurrent, modelo182Percentage, totalsByYear } from './deduction.js';
import { validateNif } from './nif.js';
import { donorDisplayName } from './certificate.js';

export const RECORD_LENGTH = 250;

/** MAYÚSCULAS, sin vocales acentuadas ni caracteres especiales (se conservan Ñ y Ç). */
export function normalizeText(s) {
  return String(s ?? '')
    .toUpperCase()
    .replace(/Ñ/g, '\u0001').replace(/Ç/g, '\u0002')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0001/g, 'Ñ').replace(/\u0002/g, 'Ç')
    .replace(/[^A-Z0-9ÑÇ ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
export const alpha = (s, len) => normalizeText(s).slice(0, len).padEnd(len, ' ');
export const num = (v, len) => String(Math.max(0, Math.trunc(Number(v) || 0))).slice(-len).padStart(len, '0');
const nifField = (nif) => String(nif ?? '').toUpperCase().slice(0, 9).padStart(9, '0');
const blanks = (len) => ' '.repeat(len);

export function provinceCode(postalCode) {
  const p = Number(String(postalCode ?? '').slice(0, 2));
  return p >= 1 && p <= 52 ? String(p).padStart(2, '0') : '99';
}

export function declaredName(donor) {
  if (donor.type === 'J') return donor.businessName;
  return [donor.lastName1, donor.lastName2, donor.firstName].filter(Boolean).join(' ');
}

/** Registro tipo 1 — declarante. */
export function declarantRecord({ year, entity, contact, justificante, count, totalCents }) {
  const r = '1' + '182' + num(year, 4) + nifField(entity.nif) + alpha(entity.name, 40) + 'T'
    + num(String(contact?.phone ?? '').replace(/\D/g, ''), 9) + alpha(contact?.name, 40)
    + num(justificante, 13) + '  ' + num(0, 13) + num(count, 9)
    + num(Math.floor(totalCents / 100), 13) + num(totalCents % 100, 2)
    + '1' + blanks(77) + blanks(13);
  return assertLength(r);
}

/** Registro tipo 2 — declarado. */
export function declaredRecord({ year, entity, donor, amountCents, percentage, recurrent, priority = false }) {
  const nature = validateNif(donor.nif).nature || (donor.type === 'J' ? 'J' : 'F');
  const pct = Math.round(percentage * 100);
  const r = '2' + '182' + num(year, 4) + nifField(entity.nif) + nifField(donor.nif) + blanks(9)
    + alpha(declaredName(donor), 40) + provinceCode(donor.address?.postalCode)
    + (priority ? 'B' : 'A')
    + num(Math.floor(pct / 100), 3) + num(pct % 100, 2)
    + num(Math.floor(amountCents / 100), 11) + num(amountCents % 100, 2)
    + ' ' + '00' + num(0, 5) + nature + ' ' + num(0, 4) + ' ' + blanks(20)
    + (recurrent ? '1' : '2') + blanks(9) + blanks(40) + blanks(69);
  return assertLength(r);
}

function assertLength(r) {
  if (r.length !== RECORD_LENGTH) throw new Error(`Registro de longitud ${r.length} (esperado ${RECORD_LENGTH}).`);
  return r;
}

/**
 * Genera la declaración completa de un ejercicio.
 * @returns {{ text:string, records:Array, errors:Array, totalCents:number, count:number }}
 */
export function buildModelo182({ year, entity, donors, donations, contact, justificante = `182${year}000001`.slice(0, 13) }) {
  const y = Number(year);
  const priority = !!entity.priorityActivity;
  const records = [], errors = [];
  for (const donor of donors) {
    const own = donations.filter((d) => d.donorId === donor.id);
    const byYear = totalsByYear(own);
    const amount = byYear[y] || 0;
    if (!amount) continue;
    const v = validateNif(donor.nif);
    if (!v.valid) { errors.push({ donor: donorDisplayName(donor), reason: v.reason }); continue; }
    const recurrent = isRecurrent(byYear, y);
    const nature = v.nature;
    const percentage = modelo182Percentage({ year: y, amountCents: amount, nature, recurrent, priority });
    records.push({ donor, nif: v.normalized, name: declaredName(donor), province: provinceCode(donor.address?.postalCode), nature, amountCents: amount, percentage, recurrent,
      line: declaredRecord({ year: y, entity, donor, amountCents: amount, percentage, recurrent, priority }) });
  }
  records.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const totalCents = records.reduce((s, r) => s + r.amountCents, 0);
  const header = declarantRecord({ year: y, entity, contact, justificante, count: records.length, totalCents });
  const text = [header, ...records.map((r) => r.line)].join('\r\n') + '\r\n';
  return { text, header, records, errors, totalCents, count: records.length };
}

export function modelo182Csv(result) {
  const head = ['NIF declarado', 'Apellidos y nombre / Razón social', 'Provincia', 'Clave', 'Naturaleza', '% deducción', 'Importe (€)', 'Recurrencia'];
  const rows = result.records.map((r) => [r.nif, r.name, r.province, 'A', r.nature, r.percentage.toFixed(2).replace('.', ','), (r.amountCents / 100).toFixed(2).replace('.', ','), r.recurrent ? '1 (sí)' : '2 (no)']);
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
  return '\uFEFF' + [head, ...rows].map((row) => row.map(esc).join(';')).join('\r\n') + '\r\n';
}

/** ISO-8859-1 (Latin-1) para el fichero de la AEAT. */
export function toLatin1Bytes(text) {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    out[i] = c <= 0xff ? c : 0x3f;
  }
  return out;
}
