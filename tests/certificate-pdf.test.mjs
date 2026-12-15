import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCertificate, certificateToText, LEGAL } from '../src/js/domain/certificate.js';
import { certificateToPdf, encodeWinAnsi, wrapText } from '../src/js/domain/pdf.js';

const entity = { name: 'Fundación Nube Común', nif: 'G00000000', law49: true, address: { street: 'Calle Ficticia 1', postalCode: '50001', city: 'Zaragoza', province: 'Zaragoza' }, signer: { name: 'Lucía Ejemplo', role: 'Presidenta' } };
const donor = { type: 'F', firstName: 'Ana', lastName1: 'Prueba', lastName2: 'Demo', nif: '12345678Z', address: { street: 'C/ Inventada 2', postalCode: '28001', city: 'Madrid', province: 'Madrid' } };
const donations = [{ ref: '2025-000001', date: '2025-03-01', amountCents: 5000, method: 'Tarjeta' }, { ref: '2025-000002', date: '2025-01-10', amountCents: 2550, method: 'Bizum' }];

test('certificado individual con todo el contenido del art. 24', () => {
  const c = buildCertificate({ entity, donor, donations: [donations[0]], number: 'C-2025-0001', issuedAt: '2025-04-01' });
  const t = certificateToText(c);
  for (const s of ['12345678Z', 'G00000000', 'Ana Prueba Demo', 'Fundación Nube Común', '1 de marzo de 2025', '50,00', 'irrevocable', 'artículo 16 de la Ley 49/2002']) assert.ok(t.includes(s), `falta: ${s}`);
  assert.ok(c.legal.includes(LEGAL.irrevocable));
});
test('certificado anual agrupa y ordena', () => {
  const c = buildCertificate({ entity, donor, donations, kind: 'anual', year: 2025, number: 'A-2025-0001' });
  assert.equal(c.rows[0].ref, '2025-000002');
  assert.equal(c.total, 7550);
  assert.match(c.title, /Ejercicio 2025/);
});
test('sin Ley 49/2002 no se certifica', () => {
  assert.throws(() => buildCertificate({ entity: { ...entity, law49: false }, donor, donations }));
});
test('PDF válido', () => {
  const c = buildCertificate({ entity, donor, donations, kind: 'anual', year: 2025, number: 'A-1' });
  const bytes = certificateToPdf(c, { entityName: entity.name });
  const s = Buffer.from(bytes).toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4'));
  assert.ok(s.trimEnd().endsWith('%%EOF'));
  const xref = Number(s.match(/startxref\n(\d+)/)[1]);
  assert.equal(s.slice(xref, xref + 4), 'xref');
  assert.ok(s.includes('/Lang (es-ES)'));
  // Comprueba que cada offset de la tabla xref apunta a "N 0 obj"
  const entries = s.slice(xref).split('\n').slice(3).filter((l) => / 00000 n $/.test(l));
  entries.forEach((l, i) => assert.equal(s.slice(Number(l.slice(0, 10))).split('\n')[0], `${i + 1} 0 obj`));
});
test('codificación WinAnsi y ajuste de línea', () => {
  assert.equal(encodeWinAnsi('€'), '\x80');
  assert.equal(encodeWinAnsi('(a)'), '\\(a\\)');
  assert.equal(encodeWinAnsi('ñ'), '\xf1');
  assert.ok(wrapText('palabra '.repeat(40), 200, 10).length > 3);
});
