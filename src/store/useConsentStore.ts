import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CookieConsent } from '@/types';

interface ConsentState {
  consent: CookieConsent;
  bannerVisible: boolean;
  settingsOpen: boolean;
  decide: (consent: Pick<CookieConsent, 'ads' | 'analytics'>) => void;
  openSettings: () => void;
  closeSettings: () => void;
  resetConsent: () => void;
}

const PENDING: CookieConsent = { necessary: true, ads: false, analytics: false };

export const useConsentStore = create<ConsentState>()(
  persist(
    (set, get) => ({
      consent: PENDING,
      bannerVisible: true,
      settingsOpen: false,
      decide: consent => {
        set({
          consent: { necessary: true, ads: consent.ads, analytics: consent.analytics, decidedAt: Date.now() },
          bannerVisible: false,
          settingsOpen: false,
        });
      },
      openSettings: () => set({ settingsOpen: true, bannerVisible: true }),
      closeSettings: () => set({ settingsOpen: false, bannerVisible: !get().consent.decidedAt }),
      resetConsent: () => set({ consent: PENDING, bannerVisible: true, settingsOpen: false }),
    }),
    {
      name: 'kmsencasa-consent',
      partialize: state => ({ consent: state.consent }),
      onRehydrateStorage: () => state => {
        if (state) state.bannerVisible = !state.consent.decidedAt;
      },
    },
  ),
);

export function adsAllowed(): boolean {
  const { consent } = useConsentStore.getState();
  return !!consent.decidedAt && consent.ads;
}
