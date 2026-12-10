/**
 * Screen Wake Lock API con tipado propio (aún no está en lib.dom de TS).
 * Mantiene la pantalla encendida durante una sesión activa.
 */

interface WakeLockSentinelLike extends EventTarget {
  released: boolean;
  type: 'screen';
  release(): Promise<void>;
}

interface WakeLockLike {
  request(type: 'screen'): Promise<WakeLockSentinelLike>;
}

function getWakeLock(): WakeLockLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & { wakeLock?: WakeLockLike };
  return nav.wakeLock ?? null;
}

let sentinel: WakeLockSentinelLike | null = null;

export async function requestWakeLock(): Promise<boolean> {
  const wakeLock = getWakeLock();
  if (!wakeLock) return false;
  try {
    if (sentinel && !sentinel.released) return true;
    sentinel = await wakeLock.request('screen');
    sentinel.addEventListener('release', () => {
      sentinel = null;
    });
    return true;
  } catch {
    return false;
  }
}

export async function releaseWakeLock(): Promise<void> {
  try {
    if (sentinel && !sentinel.released) await sentinel.release();
  } catch {
    /* ignorado */
  } finally {
    sentinel = null;
  }
}

/** Vuelve a pedirlo al recuperar visibilidad (el navegador lo libera al ocultar). */
export function installWakeLockReacquire(): () => void {
  const handler = () => {
    if (document.visibilityState === 'visible') void requestWakeLock();
  };
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}
