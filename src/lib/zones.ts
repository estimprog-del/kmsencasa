export interface Zone {
  zone: number;
  name: string;
  min: number;
  max: number;
  color: string;
}

const POWER_COLORS = ['#64748b', '#38bdf8', '#22c55e', '#eab308', '#f97316', '#ef4444', '#a855f7'];
const HR_COLORS = ['#64748b', '#38bdf8', '#22c55e', '#eab308', '#f97316', '#ef4444'];

/** Zonas de potencia Z1-Z7 de Coggan a partir del FTP. */
export function powerZones(ftp: number): Zone[] {
  const f = Math.max(1, ftp);
  const ranges: Array<[number, number, string]> = [
    [0, 0.55, 'Recuperación'],
    [0.55, 0.75, 'Resistencia'],
    [0.75, 0.9, 'Tempo'],
    [0.9, 1.05, 'Umbral'],
    [1.05, 1.2, 'VO2máx'],
    [1.2, 1.5, 'Anaeróbica'],
    [1.5, 9, 'Neuromuscular'],
  ];
  return ranges.map(([min, max, name], i) => ({
    zone: i + 1,
    name,
    min: Math.round(min * f),
    max: Math.round(max * f),
    color: POWER_COLORS[i],
  }));
}

export function zoneForPower(ftp: number, watts: number): Zone {
  const zones = powerZones(ftp);
  return zones.find(z => watts >= z.min && watts < z.max) ?? zones[zones.length - 1];
}

/** Zonas de pulso Z1-Z5 usando el método Karvonen (reserva de frecuencia). */
export function hrZones(maxHr: number, restHr: number): Zone[] {
  const reserve = Math.max(1, maxHr - restHr);
  const ranges: Array<[number, number, string]> = [
    [0.5, 0.6, 'Recuperación'],
    [0.6, 0.7, 'Aeróbico'],
    [0.7, 0.8, 'Tempo'],
    [0.8, 0.9, 'Umbral'],
    [0.9, 1.01, 'Máximo'],
  ];
  return ranges.map(([min, max, name], i) => ({
    zone: i + 1,
    name,
    min: Math.round(restHr + reserve * min),
    max: Math.round(restHr + reserve * max),
    color: HR_COLORS[i],
  }));
}

export function zoneForHr(maxHr: number, restHr: number, bpm: number): Zone {
  const zones = hrZones(maxHr, restHr);
  return zones.find(z => bpm >= z.min && bpm < z.max) ?? (bpm >= maxHr ? zones[zones.length - 1] : zones[0]);
}

/** Reparto de tiempo en zonas para el resumen post-sesión. */
export function timeInPowerZones(ftp: number, samples: Array<{ power: number; t: number }>): Array<{ zone: Zone; seconds: number }> {
  const zones = powerZones(ftp);
  const seconds = zones.map(() => 0);
  for (let i = 1; i < samples.length; i++) {
    const dt = Math.max(0, samples[i].t - samples[i - 1].t);
    const z = zoneForPower(ftp, samples[i].power);
    seconds[z.zone - 1] += dt;
  }
  return zones.map((zone, i) => ({ zone, seconds: Math.round(seconds[i]) }));
}
