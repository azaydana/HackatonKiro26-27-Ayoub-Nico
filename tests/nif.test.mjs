import test from 'node:test';
import assert from 'node:assert/strict';
import { validateNif, entityControlDigit, dniLetter } from '../src/js/domain/nif.js';

test('DNI válido e inválido', () => {
  assert.equal(dniLetter('12345678'), 'Z');
  assert.deepEqual(validateNif('12345678z').valid, true);
  assert.equal(validateNif('12345678-Z').nature, 'F');
  assert.equal(validateNif('12345678A').valid, false);
});
test('NIE', () => {
  assert.equal(validateNif('X1234567L').valid, true);
  assert.equal(validateNif('X1234567A').valid, false);
});
test('NIF de entidad (fundación G, sociedad B, comunidad E)', () => {
  const d = entityControlDigit('1234567');
  assert.equal(validateNif('G1234567' + 'JABCDEFGHI'[d]).valid, true);
  assert.equal(validateNif('G1234567' + d).valid, true);
  assert.equal(validateNif('B1234567' + d).type, 'ENTIDAD');
  assert.equal(validateNif('B1234567' + 'JABCDEFGHI'[d]).valid, false, 'B exige dígito');
  assert.equal(validateNif('E1234567' + d).nature, 'E');
  assert.equal(validateNif('Q1234567' + 'JABCDEFGHI'[d]).valid, true, 'Q exige letra');
});
test('formatos erróneos', () => {
  assert.equal(validateNif('').valid, false);
  assert.equal(validateNif('123').valid, false);
  assert.equal(validateNif('I1234567A').valid, false);
});
