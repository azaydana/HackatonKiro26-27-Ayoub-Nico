// Req 12.5 — Contraseñas y códigos de acceso cifrados con PBKDF2-SHA-256 + sal aleatoria (WebCrypto).
const ITERATIONS = 100_000;
const enc = new TextEncoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));

export async function hashSecret(secret, saltHex) {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, 256);
  return { salt: toHex(salt), hash: toHex(bits), iterations: ITERATIONS };
}

export async function verifySecret(secret, record) {
  if (!record?.salt || !record?.hash) return false;
  const { hash } = await hashSecret(secret, record.salt);
  // comparación en tiempo constante
  let diff = hash.length ^ record.hash.length;
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ record.hash.charCodeAt(i);
  return diff === 0;
}

/** Código de acceso legible de 8 caracteres (sin 0/O/1/I para evitar confusiones). */
export function generateAccessCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
}
