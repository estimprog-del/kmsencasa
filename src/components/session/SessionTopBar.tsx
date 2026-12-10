import { useState } from 'react';
import {
  Clapperboard,
  Flag,
  LayoutDashboard,
  Map as MapIcon,
  Mountain,
  Pause,
  Play,
  Radio,
  Square,
} from 'lucide-react';
import { Badge, Button, Modal } from '@/components/ui';
import { SensorStatusPills } from '@/components/sensors/SensorStatusPills';
import { useSessionStore, type SessionView as SessionViewMode } from '@/store/useSessionStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useAppStore } from '@/store/useAppStore';
import { finalizeSession } from '@/hooks/useSessionEngine';
import { bleManager } from '@/services/ble/manager';
import { sendFanState } from '@/services/ble/fan';
import { formatDistance, formatDuration } from '@/lib/utils';
import { cn } from '@/lib/utils';

const VIEW_TABS: Array<{ id: SessionViewMode; label: string; icon: typeof MapIcon }> = [
  { id: 'hud', label: 'HUD', icon: LayoutDashboard },
  { id: 'map', label: 'Mapa', icon: MapIcon },
  { id: 'profile', label: 'Perfil', icon: Mountain },
  { id: 'video', label: 'Vídeo', icon: Clapperboard },
];

/** Barra superior de la sesión: título, tiempo, pausa, vistas y finalizar. */
export function SessionTopBar() {
  const route = useSessionStore(s => s.route);
  const workout = useSessionStore(s => s.workout);
  const mode = useSessionStore(s => s.mode);
  const elapsed = useSessionStore(s => s.elapsed);
  const distance = useSessionStore(s => s.distance);
  const paused = useSessionStore(s => s.paused);
  const togglePause = useSessionStore(s => s.togglePause);
  const view = useSessionStore(s => s.view);
  const setView = useSessionStore(s => s.setView);
  const resetSession = useSessionStore(s => s.resetSession);
  const setAppView = useAppStore(s => s.setView);
  const units = useSettingsStore(s => s.settings.units);
  const [finishOpen, setFinishOpen] = useState(false);

  const title = route?.name ?? workout?.name ?? 'Sesión libre';
  const modeLabel = mode === 'route' ? 'Ruta GPS' : mode === 'workout' ? 'Entrenamiento' : 'Libre';

  return (
    <header className="sticky top-0 z-30 border-b border-cockpit-700/60 bg-cockpit-950/90 backdrop-blur">
      <div className="flex flex-wrap items-center gap-3 px-3 py-2.5 md:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Badge tone={mode === 'route' ? 'accent' : mode === 'workout' ? 'warning' : 'neutral'}>{modeLabel}</Badge>
            <span className="truncate text-sm font-semibold text-slate-100">{title}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-3 font-mono text-[11px] text-slate-500">
            <span className="text-slate-300">{formatDuration(elapsed)}</span>
            <span>{formatDistance(distance, units)}</span>
            <span className={cn('flex items-center gap-1', paused ? 'text-amber-300' : 'text-emerald-400')}>
              <span className={cn('h-1.5 w-1.5 rounded-full', paused ? 'bg-amber-400' : 'animate-pulse bg-emerald-400')} />
              {paused ? 'Pausa' : 'En marcha'}
            </span>
          </div>
        </div>

        <div className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:ml-auto md:w-auto">
          {VIEW_TABS.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setView(tab.id)}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors',
                  view === tab.id ? 'bg-accent/15 text-accent-soft' : 'text-slate-500 hover:bg-cockpit-800 hover:text-slate-300',
                )}
              >
                <Icon size={13} /> {tab.label}
              </button>
            );
          })}
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <SensorStatusPills compact />
          <button
            onClick={() => useAppStore.getState().openModal('sensors')}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-cockpit-700 bg-cockpit-850 text-slate-500 hover:text-accent"
            title="Sensores"
          >
            <Radio size={12} />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <Button variant={paused ? 'success' : 'secondary'} size="sm" onClick={togglePause} aria-label={paused ? 'Reanudar sesión' : 'Pausar sesión'}>
            {paused ? <Play size={14} /> : <Pause size={14} />}
            <span className="hidden sm:inline">{paused ? 'Reanudar' : 'Pausa'}</span>
          </Button>
          <Button variant="danger" size="sm" onClick={() => setFinishOpen(true)} aria-label="Terminar sesión">
            <Square size={13} /> <span className="hidden sm:inline">Terminar</span>
          </Button>
        </div>
      </div>

      <Modal
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        title="Terminar sesión"
        subtitle="¿Qué quieres hacer con esta sesión?"
        size="sm"
      >
        <div className="space-y-2">
          <Button
            variant="primary"
            className="w-full justify-start"
            onClick={() => {
              setFinishOpen(false);
              finalizeSession(false);
            }}
          >
            <Flag size={15} /> Guardar y ver resumen
          </Button>
          <Button variant="secondary" className="w-full justify-start" onClick={() => setFinishOpen(false)}>
            <Play size={15} /> Seguir entrenando
          </Button>
          <Button
            variant="danger"
            className="w-full justify-start"
            onClick={() => {
              setFinishOpen(false);
              if (bleManager.isConnected('trainer')) void bleManager.sendTrainer({ mode: 'stop' });
              const state = useSessionStore.getState();
              const fan = useSettingsStore.getState().settings.fan;
              if (state.fanOn) void sendFanState(false, fan, { hr: state.heartRate, power: state.power });
              resetSession();
              setAppView('dashboard');
            }}
          >
            <Square size={15} /> Descartar sesión
          </Button>
        </div>
      </Modal>
    </header>
  );
}
