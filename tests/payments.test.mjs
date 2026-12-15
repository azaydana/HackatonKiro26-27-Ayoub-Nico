import test from 'node:test';
import assert from 'node:assert/strict';
import { luhnValid, detectBrand, formatCardNumber, parseExpiry, validateCard, validateIban, maskIban, sepaCreditorId, validateMobile, authorize, TEST_IBAN } from '../src/js/domain/payments.js';

test('Luhn y marca', () => {
  assert.equal(luhnValid('4242 4242 4242 4242'), true);
  assert.equal(luhnValid('4242 4242 4242 4241'), false);
  assert.equal(detectBrand('4242'), 'Visa');
  assert.equal(detectBrand('5555555555554444'), 'Mastercard');
  assert.equal(detectBrand('2221000000000009'), 'Mastercard');
  assert.equal(detectBrand('378282246310005'), 'American Express');
  assert.equal(formatCardNumber('4242424242424242'), '4242 4242 4242 4242');
  assert.equal(formatCardNumber('378282246310005'), '3782 822463 10005');
});

test('caducidad y validación de tarjeta', () => {
  assert.deepEqual(parseExpiry('07/29'), { month: 7, year: 2029 });
  assert.equal(parseExpiry('13/29'), null);
  const today = new Date('2026-12-15');
  assert.deepEqual(validateCard({ name: 'Ana', number: '4242424242424242', expiry: '12/26', cvc: '123' }, today), {});
  const e = validateCard({ name: '', number: '1234', expiry: '11/26', cvc: '12' }, today);
  assert.deepEqual(Object.keys(e).sort(), ['cardCvc', 'cardExpiry', 'cardName', 'cardNumber']);
  assert.match(e.cardExpiry, /caducada/);
  assert.ok(validateCard({ name: 'A', number: '378282246310005', expiry: '01/30', cvc: '123' }, today).cardCvc, 'Amex exige 4 dígitos');
});

test('IBAN y acreedor SEPA', () => {
  assert.equal(validateIban(TEST_IBAN).valid, true);
  assert.equal(validateIban('ES28 0000 0000 0012 3456 7890').valid, true);
  assert.equal(validateIban('ES29 0000 0000 0012 3456 7890').valid, false);
  assert.equal(validateIban('ES28 0000').valid, false);
  assert.equal(maskIban(TEST_IBAN), 'ES28 **** **** **** 7890');
  assert.equal(sepaCreditorId('G9567206I'), 'ES24ZZZG9567206I');
  assert.equal(validateMobile('+34 600 000 000'), true);
  assert.equal(validateMobile('900000000'), false);
});

test('autorización en modo pruebas: nunca guarda el número completo ni el CVC', () => {
  const ok = authorize({ method: 'Tarjeta', card: { number: '4242 4242 4242 4242', cvc: '123' } });
  assert.equal(ok.ok, true);
  assert.equal(ok.summary.label, 'Visa •••• 4242');
  assert.ok(!JSON.stringify(ok.summary).includes('4242424242424242'));
  assert.ok(!JSON.stringify(ok.summary).includes('123'));
  assert.match(ok.reference, /^PAY-[A-Z0-9]{10}$/);
  assert.equal(authorize({ method: 'Tarjeta', card: { number: '4000000000000002' } }).ok, false);
  assert.equal(authorize({ method: 'Tarjeta', card: { number: '4111111111111111' } }).ok, false, 'tarjeta no de pruebas');
  const sepa = authorize({ method: 'Domiciliación', iban: TEST_IBAN, holder: 'Ana' });
  assert.equal(sepa.summary.ibanMasked, 'ES28 **** **** **** 7890');
  assert.match(sepa.summary.mandateRef, /^MND-/);
  assert.equal(authorize({ method: 'Bizum' }).summary.label, 'Bizum');
});
