// Modelo de certificado de donativos (art. 24 Ley 49/2002). Req 4, 5.
// Se renderiza igual a HTML (imprimible) y a PDF.
import { formatCents } from './money.js';

export const LEGAL = Object.freeze({
  beneficiary: 'La entidad donataria se encuentra incluida entre las entidades beneficiarias del mecenazgo reguladas en el artículo 16 de la Ley 49/2002, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo, y está acogida al régimen fiscal especial del Título II de dicha Ley.',
  irrevocable: 'La donación tiene carácter irrevocable, sin perjuicio de lo establecido en las normas imperativas civiles que regulan la revocación de donaciones (artículo 24.1.e de la Ley 49/2002).',
  purpose: 'La cantidad donada se destinará a la realización de los fines propios de la entidad.',
  fiscal: 'Este certificado se expide a los efectos de la deducción prevista en los artículos 19 y 20 de la Ley 49/2002. La entidad informará de esta donación a la Agencia Tributaria en la declaración informativa de donativos (modelo 182).',
});

const fmtDate = (iso) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));

export function donorDisplayName(donor) {
  if (!donor) return '';
  if (donor.type === 'J') return donor.businessName;
  return [donor.firstName, donor.lastName1, donor.lastName2].filter(Boolean).join(' ');
}

export function formatAddress(a) {
  if (!a) return '';
  return [a.street, [a.postalCode, a.city].filter(Boolean).join(' '), a.province].filter(Boolean).join(', ');
}

/**
 * Construye el certificado. kind: 'individual' (una donación) | 'anual' (todas las del ejercicio).
 * Lanza Error si faltan requisitos legales (Req 1.3, 5.2).
 */
export function buildCertificate({ entity, donor, donations, kind = 'individual', year, number, issuedAt }) {
  if (!entity?.law49) throw new Error('La entidad no está acogida al régimen fiscal de la Ley 49/2002: no puede emitir certificados con derecho a deducción.');
  if (!donor) throw new Error('Falta la persona donante.');
  if (!donations?.length) throw new Error(kind === 'anual' ? `No hay donaciones en el ejercicio ${year}.` : 'Falta la donación.');
  const sorted = [...donations].sort((a, b) => a.date.localeCompare(b.date));
  const total = sorted.reduce((s, d) => s + d.amountCents, 0);
  const ejercicio = year ?? Number(sorted[0].date.slice(0, 4));
  const issued = issuedAt ?? new Date().toISOString().slice(0, 10);

  const title = kind === 'anual'
    ? `Certificado anual de donativos · Ejercicio ${ejercicio}`
    : 'Certificado de donación';

  return {
    kind, number, title, year: ejercicio, total, issuedAt: issued,
    entity: [
      ['Denominación', entity.name],
      ['NIF', entity.nif],
      ['Domicilio fiscal', formatAddress(entity.address)],
    ],
    donor: [
      [donor.type === 'J' ? 'Razón social' : 'Nombre y apellidos', donorDisplayName(donor)],
      ['NIF', donor.nif],
      ['Domicilio fiscal', formatAddress(donor.address)],
    ],
    intro: `${entity.signer?.name || 'La persona responsable'}, en calidad de ${entity.signer?.role || 'representante legal'} de ${entity.name}, CERTIFICA que la persona donante identificada ha realizado ${sorted.length > 1 ? 'las siguientes donaciones dinerarias' : 'la siguiente donación dineraria'} a favor de la entidad:`,
    rows: sorted.map((d) => ({ ref: d.ref, date: d.date, dateText: fmtDate(d.date), amountText: formatCents(d.amountCents), method: d.method })),
    totalText: formatCents(total),
    legal: [LEGAL.beneficiary, LEGAL.irrevocable, LEGAL.purpose, LEGAL.fiscal],
    place: entity.address?.city || '',
    issuedText: `En ${entity.address?.city || ''}, a ${fmtDate(issued)}.`,
    signer: entity.signer || { name: '', role: '' },
  };
}

/** Texto plano del certificado (para lectura en voz alta y tests). */
export function certificateToText(c) {
  const lines = [c.title, `Nº ${c.number}`, 'ENTIDAD DONATARIA', ...c.entity.map(([k, v]) => `${k}: ${v}`), 'PERSONA DONANTE', ...c.donor.map(([k, v]) => `${k}: ${v}`), c.intro];
  c.rows.forEach((r) => lines.push(`${r.dateText} — ${r.amountText} (ref. ${r.ref})`));
  lines.push(`Total: ${c.totalText}`, ...c.legal, c.issuedText, `${c.signer.name} — ${c.signer.role}`);
  return lines.join('\n');
}
