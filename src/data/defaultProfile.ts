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
