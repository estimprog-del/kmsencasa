import type { GeoPoint, RouteData } from '@/types';
import { buildRoute, haversine } from '@/lib/geo';

/**
 * Dos rutas de ejemplo precargadas, generadas de forma determinista a partir de
 * trazados y perfiles realistas (sin depender de la red):
 *
 * 1. "Alpe d'Huez · Subida mítica": 13,8 km y ~1.100 m de desnivel positivo,
 *    con curvas de herradura y tramos al 6-12%.
 * 2. "Anillo Verde · Ruta llana": 30 km de perfil suave para rodar.
 */

const ALPE_START = { lat: 45.0553, lng: 6.031 } as const;
const ALPE_SUMMIT = { lat: 45.0919, lng: 6.07 } as const;
const ALPE_BASE_ELE = 720;
const ALPE_SUMMIT_ELE = 1850;
const ALPE_TARGET_M = 13800;

function pathLength(points: Array<{ lat: number; lng: number }>): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += haversine(points[i - 1], points[i]);
  return total;
}

function alpeLatLng(lateralFactor: number, count: number): Array<{ lat: number; lng: number }> {
  const out: Array<{ lat: number; lng: number }> = [];
  const switchbacks = 23;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const lateral = Math.sin(t * Math.PI * switchbacks) * 0.0016 * lateralFactor;
    out.push({
      lat: ALPE_START.lat + (ALPE_SUMMIT.lat - ALPE_START.lat) * t + lateral * 0.45,
      lng: ALPE_START.lng + (ALPE_SUMMIT.lng - ALPE_START.lng) * t + lateral,
    });
  }
  return out;
}

function makeAlpePoints(): GeoPoint[] {
  const count = 760;
  // Ajuste iterativo del zigzag para que el trazado mida ~13,8 km.
  let factor = 1;
  for (let i = 0; i < 24; i++) {
    const length = pathLength(alpeLatLng(factor, count));
    factor *= ALPE_TARGET_M / Math.max(1, length);
    factor = Math.min(8, Math.max(0.2, factor));
  }
  const latlng = alpeLatLng(factor, count);
  const points: GeoPoint[] = [];
  let ele = ALPE_BASE_ELE;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    if (i > 0) {
      // El perfil se aplica sobre la distancia real entre puntos para que la
      // pendiente no se dispare en las curvas de herradura.
      const segment = haversine(latlng[i - 1], latlng[i]);
      const grade = 0.078 + 0.02 * Math.sin(t * Math.PI * 3.2) + 0.012 * Math.sin(t * Math.PI * 9);
      ele += Math.max(0.006, grade) * segment;
    }
    points.push({ lat: latlng[i].lat, lng: latlng[i].lng, ele });
  }
  // Normaliza para terminar exactamente en la cima.
  const last = points[points.length - 1];
  const scale = (ALPE_SUMMIT_ELE - ALPE_BASE_ELE) / Math.max(1, last.ele - ALPE_BASE_ELE);
  return points.map(p => ({ ...p, ele: ALPE_BASE_ELE + (p.ele - ALPE_BASE_ELE) * scale }));
}

const FLAT_CENTRE = { lat: 40.4168, lng: -3.7038 } as const; // Madrid
const FLAT_TARGET_M = 30000;

function flatLatLng(radiusFactor: number, count: number): Array<{ lat: number; lng: number }> {
  const out: Array<{ lat: number; lng: number }> = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const angle = t * Math.PI * 2;
    const wobble = 1 + 0.08 * Math.sin(angle * 3) + 0.04 * Math.cos(angle * 7);
    out.push({
      lat: FLAT_CENTRE.lat + Math.sin(angle) * 0.028 * radiusFactor * wobble,
      lng: FLAT_CENTRE.lng + Math.cos(angle) * 0.045 * radiusFactor * wobble,
    });
  }
  return out;
}

function makeFlatLoop(): GeoPoint[] {
  const count = 1200;
  let factor = 1;
  for (let i = 0; i < 24; i++) {
    const length = pathLength(flatLatLng(factor, count));
    factor *= FLAT_TARGET_M / Math.max(1, length);
    factor = Math.min(6, Math.max(0.2, factor));
  }
  const latlng = flatLatLng(factor, count);
  return latlng.map((p, i) => {
    const angle = (i / count) * Math.PI * 2;
    const ele = 655 + 14 * Math.sin(angle * 5) + 6 * Math.sin(angle * 11) + 3 * Math.cos(angle * 23);
    return { ...p, ele };
  });
}

export function createSampleRoutes(): RouteData[] {
  const alpe = buildRoute({
    id: 'sample-alpe',
    name: "Alpe d'Huez · Subida mítica",
    description:
      '13,8 km con curvas de herradura y más de 1.100 m de desnivel. Ideal para probar el modo ruta y el perfil de altitud.',
    source: 'sample',
    points: makeAlpePoints(),
    createdAt: 0,
  });
  const flat = buildRoute({
    id: 'sample-flat',
    name: 'Anillo Verde · Ruta llana',
    description: '30 km de perfil suave con pequeños repechos: perfecta para rodar y probar marchas virtuales.',
    source: 'sample',
    points: makeFlatLoop(),
    createdAt: 0,
  });
  return [alpe, flat];
}
