import type { SessionRecord } from '@/types';
import { APP } from '@/config/app';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function iso(ts: number): string {
  return new Date(ts).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Genera un TCX válido (Training Center Database v2) a partir de una sesión.
 * Compatible con Strava, Garmin Connect y TrainingPeaks. Las sesiones indoor
 * no llevan posición GPS, pero sí distancia, altitud, pulso, cadencia y potencia.
 */
export function sessionToTcx(session: SessionRecord): string {
  const start = session.date;
  const startIso = iso(start);
  const samples = session.samples.length ? session.samples : [];

  const trackpoints = samples
    .map(s => {
      const time = iso(start + s.t * 1000);
      const hr = s.hr > 0 ? `<HeartRateBpm><Value>${Math.round(s.hr)}</Value></HeartRateBpm>` : '';
      const cadence = s.cadence > 0 ? `<Cadence>${Math.round(s.cadence)}</Cadence>` : '';
      const speedMs = s.speed / 3.6;
      const watts = Math.round(s.power);
      return [
        '<Trackpoint>',
        `<Time>${time}</Time>`,
        `<AltitudeMeters>${s.elevation.toFixed(1)}</AltitudeMeters>`,
        `<DistanceMeters>${s.distance.toFixed(1)}</DistanceMeters>`,
        hr,
        cadence,
        '<Extensions>',
        '<TPX xmlns="http://www.garmin.com/xmlschemas/ActivityExtension/v2">',
        `<Speed>${speedMs.toFixed(3)}</Speed>`,
        `<Watts>${watts}</Watts>`,
        '</TPX>',
        '</Extensions>',
        '</Trackpoint>',
      ].join('');
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:ns3="http://www.garmin.com/xmlschemas/ActivityExtension/v2">
  <Activities>
    <Activity Sport="Biking">
      <Id>${startIso}</Id>
      <Lap StartTime="${startIso}">
        <TotalTimeSeconds>${session.duration.toFixed(1)}</TotalTimeSeconds>
        <DistanceMeters>${session.distance.toFixed(1)}</DistanceMeters>
        <MaximumSpeed>${(Math.max(0, ...samples.map(s => s.speed)) / 3.6).toFixed(3)}</MaximumSpeed>
        <Calories>${session.calories}</Calories>
        <AverageHeartRateBpm><Value>${Math.round(session.avgHr)}</Value></AverageHeartRateBpm>
        <MaximumHeartRateBpm><Value>${Math.round(session.maxHr)}</Value></MaximumHeartRateBpm>
        <Intensity>Active</Intensity>
        <Cadence>${Math.round(session.avgCadence)}</Cadence>
        <TriggerMethod>Manual</TriggerMethod>
        <Track>${trackpoints}</Track>
      </Lap>
      <Creator xsi:type="Device_t">
        <Name>${escapeXml(APP.name)}</Name>
        <UnitId>0</UnitId>
        <ProductID>0</ProductID>
        <Version>
          <VersionMajor>1</VersionMajor>
          <VersionMinor>0</VersionMinor>
        </Version>
      </Creator>
    </Activity>
  </Activities>
  <Author xsi:type="Application_t">
    <Name>${escapeXml(APP.name)}</Name>
    <Build>
      <Version>
        <VersionMajor>1</VersionMajor>
        <VersionMinor>0</VersionMinor>
      </Version>
    </Build>
    <LangID>en</LangID>
    <PartNumber>${escapeXml(APP.developer)}</PartNumber>
  </Author>
</TrainingCenterDatabase>`;
}
