import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAmountToCents } from '../src/js/domain/money.js';
import { maskNif, maskEmail } from '../src/js/domain/mask.js';

test('parseo de importes', () => {
  assert.equal(parseAmountToCents('50'), 5000);
  assert.equal(parseAmountToCents('1.234,56'), 123456);
  assert.equal(parseAmountToCents('12,5'), 1250);
  assert.equal(parseAmountToCents('12.50'), 1250);
  assert.equal(parseAmountToCents(0.1 + 0.2), 30);
  assert.ok(Number.isNaN(parseAmountToCents(1.005)));
  assert.ok(Number.isNaN(parseAmountToCents('12,345')));
  assert.ok(Number.isNaN(parseAmountToCents('-5')));
  assert.ok(Number.isNaN(parseAmountToCents('abc')));
});
test('enmascarado', () => {
  assert.equal(maskNif('12345678Z'), '****5678Z');
  assert.equal(maskEmail('ana@example.org'), 'a***@example.org');
});
