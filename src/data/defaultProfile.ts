import type { RiderProfile } from '@/types';

export const ACTIVE_PROFILE_KEY = 'kmsencasa-active-profile';
export const PROFILE_GATE_KEY = 'kmsencasa_profile_chosen';

export const PROFILE_COLORS = [
  '#22d3ee',
  '#f97316',
  '#a855f7',
  '#22c55e',
  '#eab308',
  '#ef4444',
  '#38bdf8',
  '#ec4899',
] as const;

/** Evita inyectar valores arbitrarios en estilos al restaurar backups. */
export function safeProfileColor(color?: string): string {
  return color && /^#[0-9a-f]{3,8}$/i.test(color) ? color : PROFILE_COLORS[0];
}

export const DEFAULT_PROFILE: RiderProfile = {
  name: 'Ciclista',
  weightKg: 72,
  bikeWeightKg: 9,
  ftp: 200,
  maxHr: 185,
  restHr: 55,
  heightCm: 175,
  bike: {
    saddleHeightMm: 710,
    saddleSetbackMm: 55,
    reachMm: 385,
    crankLengthMm: 172.5,
    riderHeightCm: 175,
  },
};
