// Pasarela de pago (modo pruebas). Req 14.
// Validaciones reales (Luhn, caducidad, CVC, IBAN módulo 97) y un adaptador `authorize()` que hoy
// simula a la pasarela; en producción se sustituiría por un proveedor real desde un backend.
// Nunca se guarda el número completo ni el CVC de la tarjeta (PCI DSS).

export const TEST_MODE = true;

/** Tarjetas de prueba publicadas por las pasarelas (no son tarjetas reales). */
export const TEST_CARDS = {
  '4242424242424242': { result: 'approved' },
  '5555555555554444': { result: 'approved' },
  '4000000000000002': { result: 'declined', reason: 'El banco emisor ha rechazado la tarjeta. Prueba con otra tarjeta o con otro método de pago.' },
  '4000000000009995': { result: 'declined', reason: 'Fondos insuficientes. Prueba con otra tarjeta o con otro método de pago.' },
};
export const TEST_IBAN = 'ES2800000000001234567890';

export const onlyDigits = (s) => String(s ?? '').replace(/\D/g, '');

export function luhnValid(value) {
  const digits = onlyDigits(value);
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

export function detectBrand(value) {
  const d = onlyDigits(value);
  if (/^4/.test(d)) return 'Visa';
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(d)) return 'Mastercard';
  if (/^3[47]/.test(d)) return 'American Express';
  return '';
}

/** Agrupa el número en bloques de 4 (Amex: 4-6-5). */
export function formatCardNumber(value) {
  const d = onlyDigits(value).slice(0, 19);
  if (detectBrand(d) === 'American Express') return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(' ');
  return d.replace(/(.{4})/g, '$1 ').trim();
}

/** "MM/AA" o "MM/AAAA" → { month, year } o null. */
export function parseExpiry(value) {
  const m = String(value ?? '').replace(/\s/g, '').match(/^(\d{1,2})\/?(\d{2}|\d{4})$/);
  if (!m) return null;
  const month = Number(m[1]);
  const year = m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2]);
  return month >= 1 && month <= 12 ? { month, year } : null;
}

export function validateCard({ name, number, expiry, cvc }, today = new Date()) {
  const errors = {};
  if (!String(name ?? '').trim()) errors.cardName = 'Indica el nombre del titular tal y como aparece en la tarjeta.';
  if (!luhnValid(number)) errors.cardNumber = 'El número de tarjeta no es válido.';
  const exp = parseExpiry(expiry);
  if (!exp) errors.cardExpiry = 'Indica la caducidad con el formato MM/AA.';
  else if (exp.year * 12 + exp.month < today.getFullYear() * 12 + today.getMonth() + 1) errors.cardExpiry = 'La tarjeta está caducada.';
  const cvcLen = detectBrand(number) === 'American Express' ? 4 : 3;
  if (!new RegExp(`^\\d{${cvcLen}}$`).test(String(cvc ?? '').trim())) errors.cardCvc = `El CVC son los ${cvcLen} dígitos del reverso de la tarjeta.`;
  return errors;
}

const IBAN_LENGTH = { ES: 24, PT: 25, FR: 27, IT: 27, DE: 22, AD: 24, BE: 16, NL: 18, IE: 22, GB: 22 };
const toDigits = (s) => s.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
function mod97(numeric) { let r = 0; for (const ch of numeric) r = (r * 10 + Number(ch)) % 97; return r; }

export const normalizeIban = (v) => String(v ?? '').toUpperCase().replace(/[\s-]/g, '');
export function validateIban(value) {
  const iban = normalizeIban(value);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return { valid: false, reason: 'El IBAN debe empezar por el código del país (ES) seguido de sus dígitos.' };
  const len = IBAN_LENGTH[iban.slice(0, 2)];
  if (len && iban.length !== len) return { valid: false, reason: `Un IBAN de ${iban.slice(0, 2)} tiene ${len} caracteres.` };
  if (mod97(toDigits(iban.slice(4) + iban.slice(0, 4))) !== 1) return { valid: false, reason: 'Los dígitos de control del IBAN no son correctos.' };
  return { valid: true, normalized: iban };
}
export const formatIban = (v) => normalizeIban(v).replace(/(.{4})/g, '$1 ').trim();
export const maskIban = (v) => { const i = normalizeIban(v); return `${i.slice(0, 4)} **** **** **** ${i.slice(-4)}`; };

/** Identificador de acreedor SEPA de una entidad española: ES + dígitos de control + ZZZ + NIF. */
export function sepaCreditorId(nif) {
  const n = String(nif ?? '').toUpperCase();
  const check = String(98 - mod97(toDigits(`${n}ES00`))).padStart(2, '0');
  return `ES${check}ZZZ${n}`;
}

export function validateMobile(value) {
  const d = String(value ?? '').replace(/[\s-]/g, '').replace(/^(\+34|0034)/, '');
  return /^[67]\d{8}$/.test(d);
}

function randomId(len = 10) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(len);
  (globalThis.crypto?.getRandomValues ? globalThis.crypto.getRandomValues(bytes) : bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256); }));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
}

/**
 * Autoriza el pago. Devuelve { ok, reference, summary, reason }.
 * summary es lo único que se guarda: nunca el número completo ni el CVC.
 */
export function authorize({ method, card = {}, iban = '', holder = '' }) {
  const reference = `PAY-${randomId(10)}`;
  if (method === 'Tarjeta') {
    const digits = onlyDigits(card.number);
    const test = TEST_CARDS[digits];
    if (TEST_MODE && !test) return { ok: false, reason: 'En modo pruebas solo se aceptan las tarjetas de prueba indicadas debajo del formulario.' };
    if (test?.result === 'declined') return { ok: false, reason: test.reason };
    const brand = detectBrand(digits) || 'Tarjeta';
    const last4 = digits.slice(-4);
    return { ok: true, reference, summary: { gateway: TEST_MODE ? 'pruebas' : 'tpv', reference, brand, last4, label: `${brand} •••• ${last4}` } };
  }
  if (method === 'Bizum') {
    return { ok: true, reference, summary: { gateway: TEST_MODE ? 'pruebas' : 'bizum', reference, label: 'Bizum' } }; // sin guardar el móvil
  }
  if (method === 'Domiciliación') {
    const v = validateIban(iban);
    if (!v.valid) return { ok: false, reason: v.reason };
    const ibanMasked = maskIban(v.normalized);
    const mandateRef = `MND-${randomId(12)}`;
    return { ok: true, reference, summary: { gateway: 'sepa', reference, ibanMasked, mandateRef, holder: String(holder).trim(), label: `Domiciliación ${ibanMasked}` } };
  }
  return { ok: false, reason: 'Método de pago no disponible.' };
}

/** Texto del medio de pago de una donación (con detalle si lo hay). */
export const paymentLabel = (d) => d?.payment?.label || d?.method || '';
