import { Bike, Gamepad2, HeartPulse, Radio, RefreshCw, Zap } from 'lucide-react';
import { useSensorStore } from '@/store/useSensorStore';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import type { SensorKind } from '@/types';

const ICONS: Record<SensorKind, typeof Bike> = {
  trainer: Bike,
  hr: HeartPulse,
  power: Zap,
  cadence: RefreshCw,
  controller: Gamepad2,
};

const LABELS: Record<SensorKind, string> = {
  trainer: 'Rodillo',
  hr: 'Pulsómetro',
  power: 'Potenciómetro',
  cadence: 'Cadencia',
  controller: 'Mando',
};

export function SensorStatusPills({ compact = false }: { compact?: boolean }) {
  const statuses = useSensorStore(s => s.statuses);
  const openModal = useAppStore(s => s.openModal);
  const kinds: SensorKind[] = ['trainer', 'hr', 'power', 'cadence', 'controller'];
  return (
    <div className="flex items-center gap-1.5">
      {kinds.map(kind => {
        const status = statuses[kind];
        const Icon = ICONS[kind];
        return (
          <button
            key={kind}
            onClick={() => openModal('sensors')}
            title={`${LABELS[kind]}: ${status.connected ? status.name ?? 'conectado' : 'desconectado'}${status.battery !== undefined ? ` · batería ${status.battery}%` : ''}`}
            className={cn(
              'focus-ring relative flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-medium transition-colors',
              status.connected
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-cockpit-700 bg-cockpit-850 text-slate-500 hover:text-slate-300',
            )}
          >
            <Icon size={12} />
            {!compact ? <span className="hidden sm:inline">{LABELS[kind]}</span> : null}
            <span className={cn('h-1.5 w-1.5 rounded-full', status.connected ? 'bg-emerald-400' : 'bg-slate-600')} />
          </button>
        );
      })}
      <button
        onClick={() => openModal('sensors')}
        className="focus-ring flex h-7 w-7 items-center justify-center rounded-full border border-cockpit-700 bg-cockpit-850 text-slate-400 hover:text-accent"
        title="Gestionar sensores"
      >
        <Radio size={12} />
      </button>
    </div>
  );
}
