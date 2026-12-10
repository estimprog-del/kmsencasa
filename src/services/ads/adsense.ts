/**
 * Carga perezosa de Google AdSense.
 * REGLA: nunca se carga ni se muestra dentro de una sesión activa ni en los
 * modales de conexión de sensores. Requiere consentimiento publicitario.
 */

interface AdsByGoogleWindow extends Window {
  adsbygoogle?: unknown[];
}

let loadedClient: string | null = null;

export function loadAdsense(clientId: string): boolean {
  if (typeof window === 'undefined' || !clientId) return false;
  if (loadedClient === clientId) return true;
  const existing = document.querySelector<HTMLScriptElement>('script[data-adsbygoogle]');
  if (existing) {
    existing.dataset.adClient = clientId;
    loadedClient = clientId;
    return true;
  }
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
  script.crossOrigin = 'anonymous';
  script.dataset.adsbygoogle = 'true';
  script.dataset.adClient = clientId;
  script.onerror = () => {
    loadedClient = null;
  };
  document.head.appendChild(script);
  loadedClient = clientId;
  return true;
}

export function pushAd(): void {
  if (typeof window === 'undefined') return;
  const w = window as AdsByGoogleWindow;
  w.adsbygoogle = w.adsbygoogle || [];
  try {
    w.adsbygoogle.push({});
  } catch {
    /* AdSense puede rechazar el push si el bloque aún no está listo */
  }
}
