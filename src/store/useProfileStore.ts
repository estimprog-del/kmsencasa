import { create } from 'zustand';
import type { RiderProfile } from '@/types';
import { kvGet, kvSet } from '@/services/storage/db';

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

interface ProfileState {
  profile: RiderProfile;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  update: (patch: Partial<RiderProfile>) => void;
  updateBike: (patch: Partial<RiderProfile['bike']>) => void;
  reset: () => void;
}

export const useProfileStore = create<ProfileState>()((set, get) => ({
  profile: DEFAULT_PROFILE,
  hydrated: false,
  hydrate: async () => {
    if (get().hydrated) return;
    const stored = await kvGet<RiderProfile>('profile');
    set({ profile: stored ? { ...DEFAULT_PROFILE, ...stored, bike: { ...DEFAULT_PROFILE.bike, ...stored.bike } } : DEFAULT_PROFILE, hydrated: true });
  },
  update: patch => {
    const profile = { ...get().profile, ...patch };
    set({ profile });
    void kvSet('profile', profile);
  },
  updateBike: patch => {
    const profile = { ...get().profile, bike: { ...get().profile.bike, ...patch } };
    set({ profile });
    void kvSet('profile', profile);
  },
  reset: () => {
    set({ profile: DEFAULT_PROFILE });
    void kvSet('profile', DEFAULT_PROFILE);
  },
}));
