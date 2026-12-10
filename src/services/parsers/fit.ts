import type { GeoPoint } from '@/types';

/** Parser TCX compartido (vive en gpx.ts junto al de GPX). */
export { parseTcx } from './gpx';

/** Convierte grados a semicírculos FIT (2^31 / 180). */
export function degreesToSemicircles(deg: number): number {
  return Math.round((deg * 2147483648) / 180);
}

export function semicirclesToDegrees(value: number): number {
  return (value * 180) / 2147483648;
}

/** Epoch FIT: 1989-12-31T00:00:00Z. */
export const FIT_EPOCH_MS = Date.UTC(1989, 11, 31, 0, 0, 0);

export function toFitDateTime(date: Date | number): number {
  const ms = typeof date === 'number' ? date : date.getTime();
  return Math.round((ms - FIT_EPOCH_MS) / 1000);
}

export function fromFitDateTime(value: number): Date {
  return new Date(FIT_EPOCH_MS + value * 1000);
}

/** Extrae un track (lat/lng/ele) de registros FIT ya interpretados. */
export function fitRecordsToPoints(records: Array<Record<string, unknown>>): GeoPoint[] {
  const points: GeoPoint[] = [];
  for (const rec of records) {
    const latRaw = rec.position_lat as number | undefined;
    const lngRaw = rec.position_long as number | undefined;
    if (typeof latRaw !== 'number' || typeof lngRaw !== 'number') continue;
    const ele = (rec.enhanced_altitude as number | undefined) ?? (rec.altitude as number | undefined) ?? 0;
    points.push({ lat: semicirclesToDegrees(latRaw), lng: semicirclesToDegrees(lngRaw), ele });
  }
  return points;
}
