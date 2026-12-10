/**
 * Contador anónimo de visitas con Abacus (https://abacus.jasoncameron.dev).
 * - La primera visita de la sesión hace un "hit" (incrementa).
 * - Las recargas hacen un "get" (sólo leen) para no inflar el contador.
 * Si la API falla o tarda, el footer simplemente no muestra el contador.
 */

const ABACUS_BASE = 'https://abacus.jasoncameron.dev';
const NAMESPACE = 'kmsencasa-estimprog';
const KEY = 'visits';
const SESSION_FLAG = 'kmsencasa_counted';
const CACHE_KEY = 'kmsencasa_visit_count';

function safeSession(action: 'get' | 'set'): string | null {
  try {
    if (action === 'get') return sessionStorage.getItem(SESSION_FLAG);
    sessionStorage.setItem(SESSION_FLAG, '1');
    return '1';
  } catch {
    return null;
  }
}

function safeCache(action: 'get' | 'set', value?: number): number | null {
  try {
    if (action === 'get') {
      const cached = localStorage.getItem(CACHE_KEY);
      const n = cached ? Number(cached) : NaN;
      return Number.isFinite(n) ? n : null;
    }
    if (value !== undefined) localStorage.setItem(CACHE_KEY, String(value));
  } catch {
    /* almacenamiento no disponible */
  }
  return null;
}

function parseCount(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    const json = JSON.parse(trimmed) as { value?: number | string; count?: number | string };
    const value = json.value ?? json.count;
    if (value !== undefined && Number.isFinite(Number(value))) return Number(value);
  } catch {
    const n = Number(trimmed);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

export async function fetchVisitCount(signal?: AbortSignal): Promise<number | null> {
  if (typeof window === 'undefined') return null;
  const counted = safeSession('get');
  const endpoint = counted ? `${ABACUS_BASE}/get/${NAMESPACE}/${KEY}` : `${ABACUS_BASE}/hit/${NAMESPACE}/${KEY}`;
  try {
    const res = await fetch(endpoint, { method: 'GET', signal, headers: { Accept: 'application/json, text/plain' } });
    if (!res.ok) throw new Error(`Abacus ${res.status}`);
    const count = parseCount(await res.text());
    if (!counted) safeSession('set');
    if (count !== null) safeCache('set', count);
    return count;
  } catch {
    return safeCache('get');
  }
}

export function cachedVisitCount(): number | null {
  if (typeof window === 'undefined') return null;
  return safeCache('get');
}
