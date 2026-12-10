import type { ReactNode } from 'react';
import { Bike, Play, Radio, Settings2 } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { CookieBanner } from './CookieBanner';
import { ToastContainer } from './ToastContainer';
import { GlobalModals } from './GlobalModals';
import { CompatibilityNotice } from './CompatibilityNotice';
import { UpdateBanner } from './UpdateBanner';
import { SensorStatusPills } from '@/components/sensors/SensorStatusPills';
import { ProfileSwitcher } from '@/components/profiles/ProfileSwitcher';
import { useAppStore } from '@/store/useAppStore';
import { launchSession } from '@/hooks/useSessionEngine';
import { cn } from '@/lib/utils';
import type { AppView } from '@/types';
import { NavChip } from '@/components/ui/NavLink';

const TITLES: Record<AppView, string> = {
  dashboard: 'Inicio',
  routes: 'Rutas',
  workouts: 'Entrenamientos',
  history: 'Historial',
  achievements: 'Logros',
  profile: 'Perfil',
  settings: 'Ajustes',
  help: 'Ayuda',
  session: 'Sesión',
  summary: 'Resumen',
  legal: 'Privacidad y legal',
};

const MOBILE_NAV: Array<{ view: AppView; label: string }> = [
  { view: 'dashboard', label: 'Inicio' },
  { view: 'routes', label: 'Rutas' },
  { view: 'workouts', label: 'Entrenos' },
  { view: 'history', label: 'Historial' },
  { view: 'achievements', label: 'Logros' },
  { view: 'profile', label: 'Perfil' },
  { view: 'settings', label: 'Ajustes' },
  { view: 'help', label: 'Ayuda' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const view = useAppStore(s => s.view);
  const setView = useAppStore(s => s.setView);
  const openModal = useAppStore(s => s.openModal);

  if (view === 'session') {
    return (
      <div className="min-h-screen bg-cockpit-950">
        {children}
        <ToastContainer />
        <GlobalModals />
      </div>
    );
  }

  return (
    <div className="min-h-screen md:pl-60">
      <Sidebar />
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-cockpit-700/60 bg-cockpit-950/85 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 md:px-8">
            <button onClick={() => setView('dashboard')} className="flex items-center gap-2 md:hidden">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <Bike size={18} />
              </span>
              <span className="text-sm font-bold text-white">KmsEnCasa</span>
            </button>
            <div className="hidden md:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">KmsEnCasa</p>
              <h1 className="text-sm font-semibold text-slate-200">{TITLES[view]}</h1>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <div className="hidden xl:block">
                <SensorStatusPills compact />
              </div>
              <button
                onClick={() => launchSession({ mode: 'free' })}
                className={cn(
                  'focus-ring hidden min-h-[48px] items-center gap-1.5 rounded-full bg-accent px-5 text-sm font-semibold text-cockpit-950 hover:bg-accent-soft lg:flex',
                )}
              >
                <Play size={14} /> Sesión libre
              </button>
              <button
                onClick={() => openModal('sensors')}
                className="focus-ring flex h-8 w-8 items-center justify-center rounded-full border border-cockpit-700 bg-cockpit-850 text-slate-400 hover:text-accent xl:hidden"
                aria-label="Sensores"
              >
                <Radio size={14} />
              </button>
              <button
                onClick={() => setView('settings')}
                className="focus-ring hidden h-8 w-8 items-center justify-center rounded-full border border-cockpit-700 bg-cockpit-850 text-slate-400 hover:text-accent sm:flex"
                aria-label="Ajustes"
              >
                <Settings2 size={14} />
              </button>
              <ProfileSwitcher />
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto px-4 pb-2 md:hidden">
            {MOBILE_NAV.map(item => (
              <NavChip key={item.view} active={view === item.view} onClick={() => setView(item.view)}>
                {item.label}
              </NavChip>
            ))}
          </div>
        </header>

        <CompatibilityNotice />
        <UpdateBanner />
        <main className="flex-1 px-4 py-5 md:px-8 md:py-7">{children}</main>
        <Footer />
      </div>
      <CookieBanner />
      <ToastContainer />
      <GlobalModals />
    </div>
  );
}
