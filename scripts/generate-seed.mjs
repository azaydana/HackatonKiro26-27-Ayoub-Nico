#!/usr/bin/env node
// Genera data/seed.json con datos sintéticos realistas y deterministas (Req 13.1).
// Nombres y apellidos comunes combinados al azar; NIF aleatorios con letra de control válida; correos en el dominio reservado .example.
// Uso: npm run seed
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { dniLetter, entityControlDigit } from '../src/js/domain/nif.js';
import { dueDates } from '../src/js/domain/periodic.js';

const SEED_TODAY = '2026-11-30'; // las cuotas de diciembre quedan "pendientes" para la demo
let state = 20261215;
const rnd = () => ((state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

const FIRST = ['Lucía', 'Hugo', 'Martina', 'Mateo', 'Sofía', 'Leo', 'Julia', 'Daniel', 'Paula', 'Álvaro', 'Valeria', 'Pablo', 'Carmen', 'Manuel', 'Irene', 'Javier', 'Nerea', 'Adrián', 'Noa', 'Iker', 'Aitana', 'Marcos', 'Elena', 'Rubén'];
const LAST = ['García', 'Martínez', 'López', 'Sánchez', 'Pérez', 'Gómez', 'Martín', 'Jiménez', 'Ruiz', 'Hernández', 'Díaz', 'Moreno', 'Muñoz', 'Álvarez', 'Romero', 'Navarro', 'Gil', 'Serrano', 'Lahoz', 'Lasheras', 'Aznar', 'Blasco'];
const STREETS = ['Calle Mayor', 'Avenida de Madrid', 'Calle del Carmen', 'Paseo de la Constitución', 'Calle San Vicente', 'Avenida de América', 'Calle de la Paz', 'Plaza de España'];
const PLACES = [['50001', 'Zaragoza', 'Zaragoza'], ['50010', 'Zaragoza', 'Zaragoza'], ['22001', 'Huesca', 'Huesca'], ['44001', 'Teruel', 'Teruel'], ['28013', 'Madrid', 'Madrid'], ['08001', 'Barcelona', 'Barcelona'], ['46001', 'Valencia', 'Valencia'], ['50600', 'Ejea de los Caballeros', 'Zaragoza']];
const COMPANIES = ['Construcciones Valdeverde, S.L.', 'Asesoría Moncayo Consultores, S.L.', 'Librería El Faro Azul, S.L.', 'Distribuciones Cierzo Norte, S.A.', 'Cooperativa Agraria Vega Alta, S. Coop.'];
const METHODS = ['Transferencia', 'Domiciliación', 'Tarjeta', 'Bizum', 'Efectivo'];

const dni = () => { const n = String(int(10000000, 99999999)); return n + dniLetter(n); };
const entityNif = (letter, digits) => letter + digits + (letter === 'G' ? 'JABCDEFGHI'[entityControlDigit(digits)] : entityControlDigit(digits));
const address = () => { const [postalCode, city, province] = pick(PLACES); return { street: `${pick(STREETS)}, ${int(1, 120)}`, postalCode, city, province }; };
const date = (y, mFrom = 1, mTo = 12) => `${y}-${String(int(mFrom, mTo)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`;

const entity = {
  name: 'Fundación Nube Común',
  nif: entityNif('G', '9' + String(int(100000, 999999))),
  address: { street: 'Paseo de la Solidaridad, 7', postalCode: '50001', city: 'Zaragoza', province: 'Zaragoza' },
  phone: '976 000 000',
  email: 'hola@nubecomun.example',
  mission: 'Acompañamos a familias en situación de vulnerabilidad en Aragón con alimentación, refuerzo escolar y orientación laboral, para que nadie se quede atrás.',
  law49: true,
  priorityActivity: false,
  registry: 'Registro de Fundaciones de la Comunidad Autónoma de Aragón',
  founded: 2009,
  signer: { name: 'Marta Ibáñez Soler', role: 'Presidenta del Patronato' },
  contactPerson: 'Ibáñez Soler Marta',
  impact: { people: 1240, volunteers: 85, meals: 36500, projects: 6 },
};

const donors = [];
let id = 0;
for (let i = 0; i < 26; i++) {
  donors.push({ id: `d${++id}`, type: 'F', firstName: pick(FIRST), lastName1: pick(LAST), lastName2: pick(LAST), nif: dni(), address: address(), email: rnd() < 0.5 ? `donante${id}@correo.example` : '', createdAt: `${int(2022, 2025)}-01-15T10:00:00.000Z`, consent: { version: '1.0', acceptedAt: '2022-01-15T10:00:00.000Z', channel: 'panel' }, status: 'activo' });
}
COMPANIES.forEach((c, i) => donors.push({ id: `d${++id}`, type: 'J', businessName: c, nif: entityNif('B', String(2000000 + i * 137531)), address: address(), email: '', createdAt: '2023-02-01T10:00:00.000Z', consent: { version: '1.0', acceptedAt: '2023-02-01T10:00:00.000Z', channel: 'panel' }, status: 'activo' }));

const donations = [];
const add = (donorId, d, amountCents, method, planId) => donations.push({ donorId, date: d, amountCents, method, ...(planId ? { planId } : {}) });

// Donantes recurrentes: misma cantidad o más cada año (2022-2026)
donors.slice(0, 8).forEach((dn) => { let base = int(5, 30) * 1000; for (let y = 2022; y <= 2026; y++) { add(dn.id, date(y, 11, 12), base, pick(METHODS)); if (rnd() < 0.5) base += 2500; } });
// Donantes puntuales
donors.slice(8, 22).forEach((dn) => { const n = int(1, 3); for (let k = 0; k < n; k++) add(dn.id, date(int(2022, 2026), 1, 11), int(2, 40) * 500, pick(METHODS)); });
// Empresas
donors.filter((d) => d.type === 'J').forEach((dn) => { for (let y = 2023; y <= 2026; y++) if (rnd() < 0.8) add(dn.id, date(y), int(5, 30) * 10000, 'Transferencia'); });
// Donaciones periódicas
const plans = [];
donors.slice(20, 26).concat(donors.slice(0, 2)).forEach((dn, i) => {
  const p = { id: `p${i + 1}`, donorId: dn.id, amountCents: pick([1000, 1200, 1500, 2000, 3000]), frequency: i % 3 === 2 ? 'trimestral' : 'mensual', method: 'Domiciliación', startDate: `${int(2023, 2025)}-${String(int(1, 12)).padStart(2, '0')}-05`, active: i !== 4 };
  plans.push(p);
  dueDates(p, SEED_TODAY).forEach((d) => add(dn.id, d, p.amountCents, p.method, p.id));
});

donations.sort((a, b) => a.date.localeCompare(b.date));
const counters = {};
donations.forEach((d, i) => { const y = d.date.slice(0, 4); counters[y] = (counters[y] || 0) + 1; d.id = `n${i + 1}`; d.ref = `${y}-${String(counters[y]).padStart(6, '0')}`; d.createdAt = `${d.date}T09:00:00.000Z`; });

const seed = { generatedAt: SEED_TODAY, notice: 'DATOS FICTICIOS generados por scripts/generate-seed.mjs. No corresponden a personas ni entidades reales.', entity, donors, donations, plans };
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'seed.json');
writeFileSync(out, JSON.stringify(seed, null, 2) + '\n', 'utf8');
console.log(`seed.json: ${donors.length} donantes, ${donations.length} donaciones, ${plans.length} planes periódicos.`);
