/**
 * Variables de entorno de Vite (.env, ignorado por git).
 *
 * Ojo: cualquier variable VITE_* se incrusta en el bundle del navegador. Son
 * claves públicas (Client ID, AdSense, tile key restringida por dominio), no
 * secretos de servidor. Nunca pongas aquí un client secret.
 *
 * Se accede de forma estática (import.meta.env.VITE_XXX) para que Vite pueda
 * sustituirlas también en la build de producción.
 */
function clean(candidate: string | undefined): string {
  return typeof candidate === 'string' ? candidate.trim() : '';
}

export const ENV = {
  googleClientId: clean(import.meta.env.VITE_GOOGLE_CLIENT_ID),
  adsenseClientId: clean(import.meta.env.VITE_ADSENSE_CLIENT_ID),
  adsenseSlotId: clean(import.meta.env.VITE_ADSENSE_SLOT_ID),
  mapTileUrl: clean(import.meta.env.VITE_MAP_TILE_URL),
  mapTileAttribution: clean(import.meta.env.VITE_MAP_TILE_ATTRIBUTION),
  mapApiKey: clean(import.meta.env.VITE_MAP_API_KEY),
};

export interface MapTileConfig {
  url: string;
  attribution: string;
  subdomains: string;
  className?: string;
}

/**
 * Configuración de teselas del mapa. Por defecto OpenStreetMap estándar con un
 * filtro CSS oscuro (no requiere API key). Si defines VITE_MAP_TILE_URL se usa
 * esa plantilla y se sustituye {apiKey} por VITE_MAP_API_KEY.
 */
export function mapTileConfig(): MapTileConfig {
  const custom = ENV.mapTileUrl;
  const url = custom || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const attribution = ENV.mapTileAttribution || '&copy; OpenStreetMap contributors';
  const resolved = url.replace(/\{apiKey\}|\{key\}/g, encodeURIComponent(ENV.mapApiKey));
  return {
    url: resolved,
    attribution,
    subdomains: 'abcd',
    // Sólo oscurecemos las teselas claras de OSM por defecto.
    className: custom ? undefined : 'map-tiles-dark',
  };
}
