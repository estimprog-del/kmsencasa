import type { RouteData } from '@/types';
import { buildRoute } from '@/lib/geo';
import { uuid, readFileAsArrayBuffer, readFileAsText } from '@/lib/utils';
import { parseGpx, parseTcx } from './gpx';
import { parseFitFile } from './fitFile';

export type ImportedFileKind = 'gpx' | 'tcx' | 'fit';

export function detectFileKind(file: File): ImportedFileKind | null {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext === 'gpx') return 'gpx';
  if (ext === 'tcx') return 'tcx';
  if (ext === 'fit') return 'fit';
  const type = file.type;
  if (type.includes('gpx')) return 'gpx';
  if (type.includes('tcx')) return 'tcx';
  if (type.includes('fit')) return 'fit';
  return null;
}

/** Punto de entrada único para importar rutas desde GPX, TCX o FIT. */
export async function importRouteFile(file: File): Promise<RouteData> {
  const kind = detectFileKind(file);
  const fallbackName = file.name.replace(/\.[^.]+$/, '');
  if (kind === 'gpx') {
    const parsed = parseGpx(await readFileAsText(file), fallbackName);
    return buildRoute({
      id: uuid(),
      name: parsed.name,
      description: parsed.description ?? 'Ruta importada desde GPX',
      source: 'gpx',
      points: parsed.points,
    });
  }
  if (kind === 'tcx') {
    const parsed = parseTcx(await readFileAsText(file), fallbackName);
    return buildRoute({
      id: uuid(),
      name: parsed.name,
      description: 'Ruta importada desde TCX',
      source: 'tcx',
      points: parsed.points,
    });
  }
  if (kind === 'fit') {
    return parseFitFile(await readFileAsArrayBuffer(file), fallbackName);
  }
  throw new Error('Formato no soportado. Usa .gpx, .tcx o .fit.');
}
