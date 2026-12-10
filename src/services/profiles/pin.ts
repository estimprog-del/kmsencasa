import { bytesToBase64 } from '@/lib/utils';

/**
 * PIN opcional de 4 dígitos: protección casual para compartir el dispositivo
 * en casa, NO cifra los datos ni sustituye al backup cifrado.
 */
export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export async function hashPin(profileId: string, pin: string): Promise<string> {
  if (!isValidPin(pin)) throw new Error('El PIN debe tener 4 dígitos.');
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto no está disponible: el PIN necesita HTTPS o localhost.');
  }
  const data = new TextEncoder().encode(`kmsencasa-pin:${profileId}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToBase64(new Uint8Array(digest));
}

export async function verifyPin(profileId: string, pin: string, hash: string): Promise<boolean> {
  try {
    return (await hashPin(profileId, pin)) === hash;
  } catch {
    return false;
  }
}
