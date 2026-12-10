import type { GeoPoint } from '@/types';

export interface ParsedTrack {
  name: string;
  description?: string;
  points: GeoPoint[];
}

function parseNumber(value: string | null | undefined): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

/**
 * xmlns-agnostic: los archivos GPX/TCX suelen declarar un namespace por defecto
 * y `querySelector('trkpt')` no es fiable en XML. Buscamos por nombre local.
 */
function byLocalName(root: Document | Element, name: string): Element[] {
  const namespaced = Array.from(root.getElementsByTagNameNS('*', name));
  if (namespaced.length) return namespaced;
  return Array.from(root.getElementsByTagName(name));
}

function firstByLocalName(root: Document | Element, name: string): Element | null {
  return byLocalName(root, name)[0] ?? null;
}

/** Parser GPX (1.0 y 1.1): acepta <trkpt>, <rtept> con <ele>. */
export function parseGpx(xmlText: string, fallbackName: string): ParsedTrack {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (firstByLocalName(doc, 'parsererror')) throw new Error('El archivo GPX no es válido.');
  const trackpoints = byLocalName(doc, 'trkpt');
  const routepoints = byLocalName(doc, 'rtept');
  // Si hay track, ignoramos los waypoints de ruta para no duplicar puntos.
  const nodes = trackpoints.length ? trackpoints : routepoints;
  const points: GeoPoint[] = [];
  for (const node of nodes) {
    const lat = parseNumber(node.getAttribute('lat'));
    const lng = parseNumber(node.getAttribute('lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const ele = parseNumber(firstByLocalName(node, 'ele')?.textContent);
    points.push({ lat, lng, ele: Number.isFinite(ele) ? ele : 0 });
  }
  if (points.length < 2) throw new Error('El GPX no contiene suficientes puntos de ruta.');

  let name = '';
  const track = firstByLocalName(doc, 'trk');
  if (track) name = firstByLocalName(track, 'name')?.textContent?.trim() ?? '';
  if (!name) {
    const metadata = firstByLocalName(doc, 'metadata');
    name = (metadata ? firstByLocalName(metadata, 'name')?.textContent?.trim() : '') || fallbackName;
  }
  const metadata = firstByLocalName(doc, 'metadata');
  const description = metadata ? firstByLocalName(metadata, 'desc')?.textContent?.trim() : undefined;
  return { name, description, points };
}

/** Parser TCX (Training Center XML de Garmin). */
export function parseTcx(xmlText: string, fallbackName: string): ParsedTrack {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (firstByLocalName(doc, 'parsererror')) throw new Error('El archivo TCX no es válido.');
  const trackpoints = byLocalName(doc, 'Trackpoint');
  const points: GeoPoint[] = [];
  for (const tp of trackpoints) {
    const lat = parseNumber(firstByLocalName(tp, 'LatitudeDegrees')?.textContent);
    const lng = parseNumber(firstByLocalName(tp, 'LongitudeDegrees')?.textContent);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const ele = parseNumber(firstByLocalName(tp, 'AltitudeMeters')?.textContent);
    points.push({ lat, lng, ele: Number.isFinite(ele) ? ele : 0 });
  }
  if (points.length < 2) throw new Error('El TCX no contiene puntos GPS suficientes.');
  const notes = firstByLocalName(doc, 'Notes')?.textContent?.trim();
  return { name: notes || fallbackName, points };
}
