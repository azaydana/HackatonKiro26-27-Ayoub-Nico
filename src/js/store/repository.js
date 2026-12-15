// Repositorio sobre localStorage con validación. Req 1, 2, 3, 7, 12, 13.
import { validateNif } from '../domain/nif.js';
import { pendingInstallments, FREQUENCIES } from '../domain/periodic.js';

const KEY = 'nubecomun.db.v1';
export const PRIVACY_VERSION = '1.0';
export const METHODS = ['Transferencia', 'Domiciliación', 'Tarjeta', 'Bizum', 'Efectivo'];

let db = null;
const listeners = new Set();

export class ValidationError extends Error {
  constructor(errors) { super('Hay errores en el formulario.'); this.errors = errors; }
}

export async function initStore() {
  const saved = localStorage.getItem(KEY);
  if (saved) { db = JSON.parse(saved); return db; }
  await resetToSeed();
  return db;
}

export async function resetToSeed() {
  const res = await fetch(new URL('../../../data/seed.json', import.meta.url));
  if (!res.ok) throw new Error('No se pudo cargar data/seed.json');
  const seed = await res.json();
  const admin = db?.admin; // conserva la contraseña del panel si existía
  db = { entity: seed.entity, donors: seed.donors, donations: seed.donations, plans: seed.plans, certificates: [], admin: admin || null, audit: [] };
  save('Datos iniciales cargados');
}

function save(action) {
  if (action) db.audit.push({ at: new Date().toISOString(), action });
  if (db.audit.length > 200) db.audit = db.audit.slice(-200);
  localStorage.setItem(KEY, JSON.stringify(db));
  listeners.forEach((fn) => fn());
}
export const onChange = (fn) => listeners.add(fn);
export const today = () => new Date().toISOString().slice(0, 10);
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- Entidad (Req 1)
export const getEntity = () => db.entity;
export function updateEntity(data) {
  const errors = {};
  if (!data.name?.trim()) errors.name = 'Indica la denominación de la entidad.';
  const v = validateNif(data.nif);
  if (!v.valid) errors.nif = v.reason;
  else if (v.type !== 'ENTIDAD') errors.nif = 'Debe ser el NIF de una entidad (empieza por letra, p. ej. G para fundaciones).';
  if (!/^\d{5}$/.test(data.address?.postalCode || '')) errors.postalCode = 'El código postal debe tener 5 cifras.';
  if (!data.signer?.name?.trim()) errors.signerName = 'Indica quién firma los certificados.';
  if (Object.keys(errors).length) throw new ValidationError(errors);
  db.entity = { ...db.entity, ...data, nif: v.normalized };
  save('Ficha de la entidad actualizada');
  return db.entity;
}

// ---------- Donantes (Req 2)
export const getDonors = () => db.donors;
export const getDonor = (id) => db.donors.find((d) => d.id === id);
export const findDonorByNif = (nif) => { const n = validateNif(nif).normalized; return db.donors.find((d) => d.nif === n); };

export function validateDonor(data, { ignoreId } = {}) {
  const errors = {};
  if (data.type === 'J') { if (!data.businessName?.trim()) errors.businessName = 'Indica la razón social.'; }
  else {
    if (!data.firstName?.trim()) errors.firstName = 'Indica el nombre.';
    if (!data.lastName1?.trim()) errors.lastName1 = 'Indica el primer apellido.';
  }
  const v = validateNif(data.nif);
  if (!v.valid) errors.nif = v.reason;
  else if (data.type === 'J' && v.type !== 'ENTIDAD') errors.nif = 'Para una empresa o entidad, indica su NIF (empieza por letra).';
  else if (data.type !== 'J' && v.type === 'ENTIDAD') errors.nif = 'Para una persona física, indica su DNI o NIE.';
  else { const dup = findDonorByNif(v.normalized); if (dup && dup.id !== ignoreId) errors.nif = 'Ya existe una persona donante con este NIF.'; }
  if (!data.address?.street?.trim()) errors.street = 'Indica la dirección del domicilio fiscal.';
  if (!/^\d{5}$/.test(data.address?.postalCode || '')) errors.postalCode = 'El código postal debe tener 5 cifras.';
  if (!data.address?.city?.trim()) errors.city = 'Indica el municipio.';
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'El correo electrónico no es válido.';
  if (data.requireConsent && !data.consent) errors.consent = 'Debes aceptar la política de privacidad para continuar.';
  return { errors, nif: v.normalized };
}

export function createDonor(data, { channel = 'panel' } = {}) {
  const { errors, nif } = validateDonor(data);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const donor = {
    id: uid('d'), type: data.type === 'J' ? 'J' : 'F',
    firstName: data.firstName?.trim() || '', lastName1: data.lastName1?.trim() || '', lastName2: data.lastName2?.trim() || '',
    businessName: data.businessName?.trim() || '', nif,
    address: { street: data.address.street.trim(), postalCode: data.address.postalCode, city: data.address.city.trim(), province: data.address.province?.trim() || '' },
    email: data.email?.trim() || '', createdAt: new Date().toISOString(),
    consent: { version: PRIVACY_VERSION, acceptedAt: new Date().toISOString(), channel }, // Req 2.5, 12 (registro de versión aceptada)
    status: 'activo',
  };
  db.donors.push(donor);
  save('Alta de donante');
  return donor;
}

export function updateDonor(id, data) {
  const { errors, nif } = validateDonor(data, { ignoreId: id });
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const d = getDonor(id);
  Object.assign(d, { ...data, nif, requireConsent: undefined, consent: d.consent });
  save('Donante actualizado');
  return d;
}

export async function setDonorAccess(id, record) { getDonor(id).access = record; save('Código de acceso generado'); }

/** Req 2.7 — registra la aceptación de la versión vigente de la política de privacidad. */
export function acceptPrivacy(id, channel = 'web') {
  getDonor(id).consent = { version: PRIVACY_VERSION, acceptedAt: new Date().toISOString(), channel };
  save('Política de privacidad aceptada (nueva versión)');
}

/** Supresión (Req 12.4): si hay donaciones en los últimos 4 ejercicios → bloqueo (art. 32 LOPDGDD). */
export function requestErasure(id) {
  const d = getDonor(id);
  const limitYear = new Date().getFullYear() - 4;
  const keep = db.donations.some((x) => x.donorId === id && Number(x.date.slice(0, 4)) >= limitYear);
  if (keep) {
    d.status = 'bloqueado'; d.email = ''; delete d.access;
    db.plans.filter((p) => p.donorId === id).forEach((p) => { p.active = false; });
    save('Datos de donante bloqueados por solicitud de supresión');
    return 'bloqueado';
  }
  db.donors = db.donors.filter((x) => x.id !== id);
  db.donations = db.donations.filter((x) => x.donorId !== id);
  db.plans = db.plans.filter((x) => x.donorId !== id);
  save('Donante suprimido');
  return 'suprimido';
}

export function exportDonorData(id) {
  const d = getDonor(id);
  const { access, ...donor } = d;
  return { exportedAt: new Date().toISOString(), donor, donations: getDonationsByDonor(id), plans: db.plans.filter((p) => p.donorId === id) };
}

// ---------- Donaciones (Req 3)
export const getDonations = () => db.donations;
export const getDonation = (id) => db.donations.find((d) => d.id === id);
export const getDonationsByDonor = (donorId) => db.donations.filter((d) => d.donorId === donorId).sort((a, b) => b.date.localeCompare(a.date));

export function validateDonation({ donorId, date, amountCents, method }) {
  const errors = {};
  if (!getDonor(donorId)) errors.donorId = 'Selecciona una persona donante.';
  else if (getDonor(donorId).status === 'bloqueado') errors.donorId = 'Esta persona donante tiene sus datos bloqueados.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) errors.date = 'Indica la fecha de la donación.';
  else if (date > today()) errors.date = 'La fecha no puede ser posterior a hoy.';
  if (!Number.isInteger(amountCents) || amountCents <= 0) errors.amount = 'El importe debe ser mayor que 0 € y tener como máximo 2 decimales.';
  else if (amountCents > 100_000_000) errors.amount = 'El importe supera el máximo permitido (1.000.000 €).';
  if (!METHODS.includes(method)) errors.method = 'Selecciona la forma de pago.';
  return errors;
}

function nextRef(year) {
  const n = db.donations.filter((d) => d.ref?.startsWith(year + '-')).map((d) => Number(d.ref.slice(5))).reduce((a, b) => Math.max(a, b), 0);
  return `${year}-${String(n + 1).padStart(6, '0')}`;
}

export function createDonation({ donorId, date, amountCents, method, planId, payment }, { silent = false } = {}) {
  const errors = validateDonation({ donorId, date, amountCents, method });
  if (Object.keys(errors).length) throw new ValidationError(errors);
  // Req 14.4: `payment` solo contiene marca, últimos 4 dígitos / IBAN enmascarado y referencia
  const d = { id: uid('n'), ref: nextRef(date.slice(0, 4)), donorId, date, amountCents, method, ...(planId ? { planId } : {}), ...(payment ? { payment } : {}), createdAt: new Date().toISOString() };
  db.donations.push(d);
  if (!silent) save('Donación registrada');
  return d;
}

// ---------- Periódicas (Req 7)
export const getPlans = () => db.plans;
export function createPlan({ donorId, amountCents, frequency, method, startDate, payment }) {
  const errors = validateDonation({ donorId, date: startDate, amountCents, method });
  if (!FREQUENCIES[frequency]) errors.frequency = 'Selecciona la periodicidad.';
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const p = { id: uid('p'), donorId, amountCents, frequency, method, startDate, active: true, ...(payment ? { payment: { ...payment, reference: undefined } } : {}) };
  db.plans.push(p);
  save('Donación periódica creada');
  return p;
}
export function togglePlan(id) { const p = db.plans.find((x) => x.id === id); p.active = !p.active; save(p.active ? 'Plan reanudado' : 'Plan pausado'); return p; }
export function pendingAll() {
  return db.plans.flatMap((p) => pendingInstallments(p, db.donations, today()).map((date) => ({ plan: p, date })));
}
export function registerPending() {
  const list = pendingAll();
  list.forEach(({ plan, date }) => createDonation({ donorId: plan.donorId, date, amountCents: plan.amountCents, method: plan.method, planId: plan.id, ...(plan.payment ? { payment: { ...plan.payment, reference: `CUOTA-${date}` } } : {}) }, { silent: true }));
  save(`Registradas ${list.length} cuotas periódicas`);
  return list.length;
}

// ---------- Certificados (número estable por donación o donante+año)
export function certificateNumber(kind, key, year) {
  let c = db.certificates.find((x) => x.kind === kind && x.key === key);
  if (!c) {
    const prefix = kind === 'anual' ? 'A' : 'I';
    const n = db.certificates.filter((x) => x.kind === kind && x.year === year).length + 1;
    c = { kind, key, year, number: `${prefix}-${year}-${String(n).padStart(4, '0')}`, issuedAt: today() };
    db.certificates.push(c);
    save('Certificado emitido');
  }
  return c;
}
export const getCertificates = () => db.certificates;

// ---------- Panel (Req 12.5)
export const getAdmin = () => db.admin;
export function setAdmin(record) { db.admin = record; save('Contraseña del panel configurada'); }
export const getAudit = () => db.audit;
