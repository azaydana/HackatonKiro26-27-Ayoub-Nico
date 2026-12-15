// Validación de NIF español: DNI, NIE y NIF de personas jurídicas/entidades.
// Req 1.2, 2.2 — Algoritmos públicos del Ministerio del Interior y Orden EHA/451/2008.

const DNI_LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';
const ENTITY_CONTROL_LETTERS = 'JABCDEFGHI';
const ENTITY_FIRST = 'ABCDEFGHJNPQRSUVW';
const ENTITY_LETTER_CONTROL = 'NPQRSW'; // control obligatoriamente letra
const ENTITY_DIGIT_CONTROL = 'ABEH'; // control obligatoriamente dígito

/** Normaliza: mayúsculas, sin espacios ni guiones. */
export function normalizeNif(value) {
  return String(value ?? '').toUpperCase().replace(/[\s.\-]/g, '');
}

export function dniLetter(number) {
  return DNI_LETTERS[Number(number) % 23];
}

/** Calcula el dígito de control (0-9) de los 7 dígitos centrales de un NIF de entidad. */
export function entityControlDigit(sevenDigits) {
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    let n = Number(sevenDigits[i]);
    if (i % 2 === 0) { // posiciones impares (1ª, 3ª...) se multiplican por 2
      n *= 2;
      n = Math.floor(n / 10) + (n % 10);
    }
    sum += n;
  }
  return (10 - (sum % 10)) % 10;
}

/**
 * Valida un NIF y devuelve { valid, type, nature, normalized, reason }.
 * type: 'DNI' | 'NIE' | 'ENTIDAD'. nature (modelo 182): 'F' física, 'J' jurídica, 'E' atribución de rentas.
 */
export function validateNif(value) {
  const nif = normalizeNif(value);
  const fail = (reason) => ({ valid: false, normalized: nif, reason });
  if (!nif) return fail('El NIF es obligatorio.');
  if (nif.length !== 9) return fail('El NIF debe tener 9 caracteres.');

  if (/^\d{8}[A-Z]$/.test(nif)) {
    const ok = dniLetter(nif.slice(0, 8)) === nif[8];
    return ok ? { valid: true, type: 'DNI', nature: 'F', normalized: nif } : fail('La letra del DNI no es correcta.');
  }
  if (/^[XYZ]\d{7}[A-Z]$/.test(nif)) {
    const num = 'XYZ'.indexOf(nif[0]) + nif.slice(1, 8);
    const ok = dniLetter(num) === nif[8];
    return ok ? { valid: true, type: 'NIE', nature: 'F', normalized: nif } : fail('La letra del NIE no es correcta.');
  }
  if (/^[A-Z]\d{7}[0-9A-J]$/.test(nif) && ENTITY_FIRST.includes(nif[0])) {
    const digit = entityControlDigit(nif.slice(1, 8));
    const letter = ENTITY_CONTROL_LETTERS[digit];
    const control = nif[8];
    let ok;
    if (ENTITY_LETTER_CONTROL.includes(nif[0])) ok = control === letter;
    else if (ENTITY_DIGIT_CONTROL.includes(nif[0])) ok = control === String(digit);
    else ok = control === letter || control === String(digit);
    const nature = 'EH'.includes(nif[0]) ? 'E' : 'J';
    return ok ? { valid: true, type: 'ENTIDAD', nature, normalized: nif } : fail('El carácter de control del NIF de la entidad no es correcto.');
  }
  return fail('El formato del NIF no es válido (DNI, NIE o NIF de entidad).');
}

export const isValidNif = (v) => validateNif(v).valid;
export const isEntityNif = (v) => validateNif(v).type === 'ENTIDAD';
