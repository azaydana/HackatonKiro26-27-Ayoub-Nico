import test from 'node:test';
import assert from 'node:assert/strict';
import { buildModelo182, normalizeText, provinceCode, modelo182Csv } from '../src/js/domain/modelo182.js';
import { pendingInstallments, dueDates } from '../src/js/domain/periodic.js';
import { entityControlDigit } from '../src/js/domain/nif.js';

const gnif = 'G1234567' + entityControlDigit('1234567');
const entity = { name: 'Fundación Nube Común', nif: gnif, law49: true };
const donors = [
  { id: 'd1', type: 'F', firstName: 'José', lastName1: 'Núñez', lastName2: 'Peña', nif: '12345678Z', address: { postalCode: '50001' } },
  { id: 'd2', type: 'J', businessName: 'Ejemplo Ficticio, S.L.', nif: 'B1234567' + entityControlDigit('1234567'), address: { postalCode: '28010' } },
  { id: 'd3', type: 'F', firstName: 'Sin', lastName1: 'Donaciones', nif: 'X1234567L', address: { postalCode: '08001' } },
];
const donations = [
  { donorId: 'd1', date: '2023-05-01', amountCents: 10000 },
  { donorId: 'd1', date: '2024-05-01', amountCents: 10000 },
  { donorId: 'd1', date: '2025-05-01', amountCents: 30000 },
  { donorId: 'd2', date: '2025-02-01', amountCents: 123456 },
];

test('normalización de texto AEAT', () => {
  assert.equal(normalizeText('José Núñez-Peña, S.L.'), 'JOSE NUÑEZ PEÑA S L');
  assert.equal(provinceCode('50001'), '50');
  assert.equal(provinceCode(''), '99');
});
test('modelo 182: longitudes, posiciones y totales', () => {
  const r = buildModelo182({ year: 2025, entity, donors, donations, contact: { phone: '976000000', name: 'Ejemplo Ejemplo Lucia' } });
  const lines = r.text.split('\r\n').filter(Boolean);
  assert.equal(lines.length, 3);
  lines.forEach((l) => assert.equal(l.length, 250));
  const [h, ...rest] = lines;
  assert.equal(h.slice(0, 4), '1182');
  assert.equal(h.slice(4, 8), '2025');
  assert.equal(h.slice(57, 58), 'T');
  assert.equal(Number(h.slice(135, 144)), 2);
  assert.equal(h.slice(144, 159), '000000000153456');
  assert.equal(h[159], '1');
  const jose = rest.find((l) => l.includes('NUÑEZ'));
  assert.equal(jose.slice(17, 26), '12345678Z');
  assert.equal(jose.slice(35, 75).trim(), 'NUÑEZ PEÑA JOSE');
  assert.equal(jose.slice(75, 77), '50');
  assert.equal(jose[77], 'A');
  assert.equal(jose.slice(78, 83), '04500', 'recurrente y > 250 € → 45 %');
  assert.equal(jose.slice(83, 96), '0000000030000');
  assert.equal(jose[104], 'F');
  assert.equal(jose[131], '1');
  const sl = rest.find((l) => l.includes('EJEMPLO FICTICIO'));
  assert.equal(sl[104], 'J');
  assert.equal(sl.slice(78, 83), '04000');
  assert.equal(sl[131], '2');
  assert.match(modelo182Csv(r), /NIF declarado/);
});
test('cuotas periódicas sin duplicados', () => {
  const plan = { id: 'p1', frequency: 'mensual', startDate: '2025-01-31', active: true };
  assert.deepEqual(dueDates(plan, '2025-04-15'), ['2025-01-31', '2025-02-28', '2025-03-31']);
  const pending = pendingInstallments(plan, [{ planId: 'p1', date: '2025-01-31' }], '2025-04-15');
  assert.deepEqual(pending, ['2025-02-28', '2025-03-31']);
  assert.deepEqual(pendingInstallments({ ...plan, active: false }, [], '2025-04-15'), []);
  assert.equal(dueDates({ ...plan, frequency: 'trimestral', startDate: '2025-01-15' }, '2025-12-31').length, 4);
});
