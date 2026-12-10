/**
 * Configuración de publicidad (Google AdSense).
 *
 * Los IDs se pueden sobrescribir desde Ajustes (se guardan en el navegador).
 * Mientras no haya un client/slot válidos, <AdBanner /> muestra un contenedor
 * discreto de "espacio reservado" sin cargar ningún script externo.
 */
export const AD_CONFIG = {
  enabled: true,
  adClient: '',
  adSlot: '',
  format: 'auto',
  responsive: true,
} as const;

/** Rutas donde está permitido mostrar anuncios (nunca dentro de una sesión). */
export const AD_ALLOWED_VIEWS = ['dashboard', 'summary'] as const;
