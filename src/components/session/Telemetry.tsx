import { useMemo } from 'react';
import { Activity, Gauge, HeartPulse, Mountain, Timer, Zap } from 'lucide-react';
import { Metric } from '@/components/ui';
import { HelpTip } from '@/components/ui/HelpTip';
import { useSessionStore } from '@/store/useSessionStore';
import { useSensorStore } from '@/store/useSensorStore';
import { useProfileStore } from '@/store/useProfileStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { zoneForHr, zoneForPower } from '@/lib/zones';
import { formatDistance, formatDuration, formatSpeed } from '@/lib/utils';

function LivePowerSparkline({ samples, ftp }: { samples: Array<{ power: number }>; ftp: number }) {
  const geometry = useMemo(() => {
    const slice = samples.slice(-300);
    if (slice.length < 2) return null;
    const max = Math.max(ftp * 1.3, 100, ...slice.map(s => s.power));
    const points = slice
      .map((s, i) => `${((i / (slice.length - 1)) * 100).toFixed(2)},${(100 - (s.power / max) * 94 - 3).toFixed(2)}`)
      .join(' ');
    return { points, max };
  }, [samples, ftp]);

  if (!geometry) {
    return <div className="h-10 rounded-lg bg-cockpit-800/40" />;
  }
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-10 w-full" aria-label="Potencia reciente">
      <polygon points={`0,100 ${geometry.points} 100,100`} fill="rgba(34,211,238,0.14)" />
      <polyline points={geometry.points} fill="none" stroke="#22d3ee" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Panel principal del HUD: potencia, pulso, cadencia, velocidad, distancia... */
export function SessionHud() {
  const rawPower = useSessionStore(s => s.power);
  const smoothedPower = useSessionStore(s => s.smoothedPower);
  const avgPower = useSessionStore(s => s.avgPower);
  const np = useSessionStore(s => s.normalizedPower);
  const maxPower = useSessionStore(s => s.maxPower);
  const cadence = useSessionStore(s => s.cadence);
  const hr = useSessionStore(s => s.heartRate);
  const speed = useSessionStore(s => s.speed);
  const distance = useSessionStore(s => s.distance);
  const elapsed = useSessionStore(s => s.elapsed);
  const gearIndex = useSessionStore(s => s.gearIndex);
  const gearCount = useSessionStore(s => s.gearCount);
  const grade = useSessionStore(s => s.grade);
  const samples = useSessionStore(s => s.samples);
  const simulatedPower = useSessionStore(s => s.simulatedPower);
  const profile = useProfileStore(s => s.profile);
  const settings = useSettingsStore(s => s.settings);
  const updateSettings = useSettingsStore(s => s.update);
  const units = settings.units;
  const trainerConnected = useSensorStore(s => s.statuses.trainer.connected);
  const externalPower = useSensorStore(s => s.externalPower);
  const powerSource = externalPower !== null ? 'potenciómetro externo' : trainerConnected ? 'rodillo FTMS' : 'simulada';

  const smoothing = settings.powerSmoothingSec ?? 3;
  const power = smoothing > 0 ? smoothedPower : rawPower;
  const powerZone = zoneForPower(profile.ftp, power);
  const hrZone = hr > 0 ? zoneForHr(profile.maxHr, profile.restHr, hr) : null;
  const wkg = profile.weightKg > 0 ? power / profile.weightKg : 0;
  const markerPct = Math.min(130, (power / Math.max(1, profile.ftp)) * 100);

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className="panel relative col-span-full overflow-hidden p-5 xl:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="label flex items-center gap-1.5">
              <Zap size={12} /> Potencia
              <HelpTip
                align="left"
                text="Potencia actual del rodillo o del potenciómetro externo. Puedes suavizarla a 3 o 10 segundos para leer mejor los intervalos; la física, NP y las muestras guardadas usan el valor instantáneo."
                title="Potencia, NP y media"
              />
            </div>
            <div className="numeric mt-1 text-7xl font-bold leading-none text-slate-50">
              {power}
              <span className="ml-2 text-lg font-medium text-slate-500">W</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{ background: `${powerZone.color}22`, color: powerZone.color }}
              >
                Z{powerZone.zone} · {powerZone.name}
              </span>
              {simulatedPower ? <span className="text-[10px] text-amber-300/80">Potencia simulada (sin sensores)</span> : null}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1 text-[9px] text-slate-600">
              <span className="uppercase tracking-wider">Suavizado</span>
              {[0, 3, 10].map(sec => (
                <button
                  key={sec}
                  onClick={() => updateSettings({ powerSmoothingSec: sec })}
                  aria-pressed={smoothing === sec}
                  className={`rounded-md border px-1.5 py-0.5 transition-colors ${
                    smoothing === sec
                      ? 'border-accent/50 bg-accent/10 text-accent-soft'
                      : 'border-cockpit-700 bg-cockpit-850 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {sec === 0 ? 'Instantánea' : `${sec} s`}
                </button>
              ))}
            </div>
          </div>
          <div className="text-right">
            <div className="label flex items-center justify-end gap-1">
              W/kg
              <HelpTip
                align="right"
                text="Vatios por kilo de peso del ciclista. Sirve para comparar el esfuerzo relativo, sobre todo en subida."
              />
            </div>
            <div className="numeric text-3xl font-semibold text-slate-100">{wkg.toFixed(2)}</div>
            <div className="mt-1 text-[10px] text-slate-500">FTP {profile.ftp} W</div>
          </div>
        </div>

        <div className="mt-4">
          <div className="relative h-2.5 overflow-hidden rounded-full bg-gradient-to-r from-slate-500 via-emerald-500 via-40% to-red-500">
            <div className="absolute inset-y-0 w-px bg-white/80" style={{ left: `${Math.min(99, markerPct)}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-[9px] text-slate-600">
            <span>0%</span>
            <span>FTP</span>
            <span>130%</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-cockpit-700/60 pt-3">
          <Metric label="Media" value={avgPower} unit="W" size="sm" />
          <Metric label="NP" value={np || '--'} unit={np ? 'W' : undefined} size="sm" />
          <Metric label="Máx" value={maxPower} unit="W" size="sm" />
        </div>
        <div className="mt-3 border-t border-cockpit-700/60 pt-2">
          <div className="label mb-1">Últimos 5 minutos</div>
          <LivePowerSparkline samples={samples} ftp={profile.ftp} />
        </div>
      </div>

      <div className="panel p-4">
        <div className="label flex items-center gap-1.5">
          <HeartPulse size={12} /> Pulso
          <HelpTip
            align="left"
            text="Frecuencia cardiaca en tiempo real. El color indica la zona calculada con tu FC máxima y de reposo (método Karvonen)."
          />
        </div>
        <div className="numeric mt-1 text-4xl font-semibold" style={{ color: hrZone?.color ?? '#e2e8f0' }}>
          {hr || '--'}
          <span className="ml-1 text-sm text-slate-500">bpm</span>
        </div>
        {hrZone ? (
          <span className="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: `${hrZone.color}22`, color: hrZone.color }}>
            Z{hrZone.zone} · {hrZone.name}
          </span>
        ) : (
          <p className="mt-1 text-[10px] text-slate-600">Conecta un pulsómetro</p>
        )}
        <div className="mt-4 space-y-3 border-t border-cockpit-700/60 pt-3">
          <Metric label="Cadencia" value={cadence || '--'} unit="rpm" size="sm" />
          <Metric label="Marcha" value={`${gearIndex} / ${gearCount}`} size="sm" />
        </div>
      </div>

      <div className="panel p-4">
        <div className="label flex items-center gap-1.5">
          <Gauge size={12} /> Velocidad
          <HelpTip
            align="left"
            text="Velocidad virtual calculada con tu potencia, la pendiente efectiva, el peso total y la aerodinámica. No es la velocidad real de la rueda."
          />
        </div>
        <div className="numeric mt-1 text-4xl font-semibold text-slate-100">
          {speed.toFixed(1)}
          <span className="ml-1 text-sm text-slate-500">km/h</span>
        </div>
        <div className="mt-4 space-y-3 border-t border-cockpit-700/60 pt-3">
          <Metric label="Distancia" value={formatDistance(distance, units)} size="sm" />
          <Metric label="Pendiente" value={`${grade > 0 ? '+' : ''}${grade.toFixed(1)}`} unit="%" size="sm" />
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-cockpit-700/60 pt-3 text-[11px] text-slate-500">
          <Timer size={12} /> {formatDuration(elapsed)}
          <span className="ml-auto flex items-center gap-1">
            <Mountain size={12} /> {formatSpeed(speed, units)}
          </span>
        </div>
      </div>

      <div className="panel col-span-full flex items-center gap-4 overflow-hidden p-4 xl:col-span-4">
        <Activity size={16} className="shrink-0 text-accent" />
        <p className="truncate text-xs text-slate-500">
          {simulatedPower
            ? 'Sin sensores conectados: se muestra una potencia simulada para que puedas probar la app.'
            : `Fuente de potencia: ${powerSource} · Marcha ${gearIndex}/${gearCount} · Pendiente efectiva ${grade.toFixed(1)}%`}
        </p>
      </div>
    </div>
  );
}
