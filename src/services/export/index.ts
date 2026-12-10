import type { SessionRecord } from '@/types';
import { saveBlob, slugify } from '@/lib/utils';
import { sessionToTcx } from './tcx';
import { sessionToFit } from './fit';

export type ExportFormat = 'tcx' | 'fit';

export function exportSessionBlob(session: SessionRecord, format: ExportFormat): Blob {
  if (format === 'tcx') {
    return new Blob([sessionToTcx(session)], { type: 'application/vnd.garmin.tcx+xml' });
  }
  const bytes = sessionToFit(session);
  return new Blob([bytes as unknown as BlobPart], { type: 'application/vnd.garmin.fit' });
}

export async function downloadSession(session: SessionRecord, format: ExportFormat): Promise<'picker' | 'download' | 'cancelled'> {
  const label = session.routeName ?? session.workoutName ?? session.mode;
  const base = slugify(`kmsencasa-${label}-${new Date(session.date).toISOString().slice(0, 10)}`);
  return saveBlob(exportSessionBlob(session, format), `${base}.${format}`, `Sesión ${format.toUpperCase()} de KmsEnCasa`);
}

export { sessionToTcx, sessionToFit };
