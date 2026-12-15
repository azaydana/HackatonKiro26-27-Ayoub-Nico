import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDeduction, isRecurrent, scaleForYear, modelo182Percentage } from '../src/js/domain/deduction.js';

test('escala vigente 2024+: 250 € al 80 %, resto 40 %', () => {
  const r = computeDeduction({ year: 2025, amountCents: 50000 });
  assert.equal(r.deductionCents, 20000 + 10000);
  assert.equal(r.netCostCents, 20000);
});
test('donación pequeña 2025: 150 € → 120 € de deducción', () => {
  assert.equal(computeDeduction({ year: 2025, amountCents: 15000 }).deductionCents, 12000);
});
test('recurrente 2025: resto al 45 %', () => {
  const r = computeDeduction({ year: 2025, amountCents: 50000, recurrent: true });
  assert.equal(r.deductionCents, 20000 + 11250);
});
test('escala de la página AEAT 2017: 150 € al 75 %, resto 30 % (35 % recurrente)', () => {
  assert.equal(computeDeduction({ year: 2017, amountCents: 30000 }).deductionCents, 11250 + 4500);
  assert.equal(computeDeduction({ year: 2017, amountCents: 30000, recurrent: true }).deductionCents, 11250 + 5250);
});
test('escala 2020-2023', () => {
  assert.equal(computeDeduction({ year: 2022, amountCents: 25000 }).deductionCents, 12000 + 3500);
});
test('límite del 10 % de la base liquidable', () => {
  const r = computeDeduction({ year: 2025, amountCents: 500000, taxBaseCents: 2000000 });
  assert.equal(r.baseCents, 200000);
  assert.ok(r.limited);
});
test('actividad prioritaria +5 puntos', () => {
  assert.equal(computeDeduction({ year: 2025, amountCents: 25000, priority: true }).deductionCents, 21250);
});
test('persona jurídica (IS) 2025: 40 %, recurrente 50 %', () => {
  assert.equal(computeDeduction({ year: 2025, amountCents: 100000, nature: 'J' }).deductionCents, 40000);
  assert.equal(computeDeduction({ year: 2025, amountCents: 100000, nature: 'J', recurrent: true }).deductionCents, 50000);
});
test('recurrencia', () => {
  assert.equal(isRecurrent({ 2023: 100, 2024: 100, 2025: 100 }, 2025), true);
  assert.equal(isRecurrent({ 2023: 100, 2024: 100, 2025: 50 }, 2025), false, 'desde 2024 el año actual debe ser >= anterior');
  assert.equal(isRecurrent({ 2023: 200, 2024: 100, 2025: 300 }, 2025), false);
  assert.equal(isRecurrent({ 2024: 100, 2025: 100 }, 2025), false);
  assert.equal(isRecurrent({ 2021: 100, 2022: 100, 2023: 10 }, 2023), true, 'antes de 2024 no se exige el año actual');
});
test('ejercicio sin escala', () => {
  assert.throws(() => scaleForYear(2010));
});
test('% para modelo 182', () => {
  assert.equal(modelo182Percentage({ year: 2025, amountCents: 20000, nature: 'F' }), 80);
  assert.equal(modelo182Percentage({ year: 2025, amountCents: 30000, nature: 'F' }), 40);
  assert.equal(modelo182Percentage({ year: 2025, amountCents: 30000, nature: 'F', recurrent: true }), 45);
  assert.equal(modelo182Percentage({ year: 2025, amountCents: 30000, nature: 'J' }), 40);
});
