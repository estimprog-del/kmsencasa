import {
  ArrowRight,
  Bike,
  CalendarDays,
  Flame,
  Gauge,
  Mountain,
  Play,
  Radio,
  Route as RouteIcon,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { Badge, Button, Card, Metric, ProgressBar, SectionTitle } from '@/components/ui';
import { RouteCard } from '@/components/routes/RouteCard';
import { WorkoutCard } from '@/components/workouts/WorkoutCard';
import { AdBanner } from '@/components/ads/AdBanner';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useProfileStore } from '@/store/useProfileStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useAppStore } from '@/store/useAppStore';
import { useSessionStore } from '@/store/useSessionStore';
import { useSensorStore } from '@/store/useSensorStore';
import { launchSession } from '@/hooks/useSessionEngine';
import { ACHIEVEMENTS } from '@/data/achievements';
import { formatDate, formatDistance, formatDuration } from '@/lib/utils';

export function DashboardView() {
  const routes = useLibraryStore(s => s.routes);
  const workouts = useLibraryStore(s => s.workouts);
  const sessions = useLibraryStore(s => s.sessions);
  const achievements = useLibraryStore(s => s.achievements);
  const profile = useProfileStore(s => s.profile);
  const units = useSettingsStore(s => s.settings.units);
  const setView = useAppStore(s => s.setView);
  const openModal = useAppStore(s => s.openModal);
  const summary = useSessionStore(s => s.summary);
  const sensorStatuses = useSensorStore(s => s.statuses);
  const connectedSensors = Object.values(sensorStatuses).filter(s => s.connected).length;
  const trainerConnected = sensorStatuses.trainer.connected;

  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const week = sessions.filter(s => s.date >= weekAgo && s.completed);
  const weekDistance = week.reduce((a, s) => a + s.distance, 0);
  const weekTime = week.reduce((a, s) => a + s.duration, 0);
  const weekElevation = week.reduce((a, s) => a + s.elevationGain, 0);
  const weekPower = week.length ? Math.round(week.reduce((a, s) => a + s.avgPower, 0) / week.length) : 0;

  const unlocked = achievements.filter(a => a.unlockedAt).length;
  const nextAchievements = ACHIEVEMENTS.map(def => ({
    def,
    state: achievements.find(a => a.id === def.id),
  }))
    .filter(x => !x.state?.unlockedAt)
    .sort((a, b) => (b.state?.progress ?? 0) - (a.state?.progress ?? 0))
    .slice(0, 3);

  const suggested = workouts[0];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Hero */}
      <section className="panel grid-lines relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <Badge tone="accent">
                <Bike size={11} /> Cockpit indoor
              </Badge>
              <span className="text-[10px] uppercase tracking-[0.2em] text-slate-600">Sin anuncios mientras ruedas</span>
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white md:text-4xl">
              Tus kilómetros, <span className="text-accent">en casa</span>.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
              Controla tu rodillo interactivo, sube puertos reales, sigue entrenamientos estructurados y persigue a tu
              fantasma. Todo se guarda en tu navegador.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="primary" className="min-h-[48px]" onClick={() => launchSession({ mode: 'free' })}>
                <Play size={16} /> Sesión libre
              </Button>
              <Button onClick={() => setView('routes')}>
                <RouteIcon size={15} /> Elegir ruta
              </Button>
              <Button onClick={() => setView('workouts')}>
                <Timer size={15} /> Entrenamiento
              </Button>
              <Button variant="ghost" onClick={() => openModal('sensors')}>
                <Radio size={15} /> Sensores
              </Button>
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
              <Radio size={12} className={`mt-0.5 shrink-0 ${connectedSensors ? 'text-emerald-400' : 'text-slate-500'}`} />
              {connectedSensors === 0
                ? 'Modo simulación listo · Conecta tu rodillo para datos reales'
                : !trainerConnected
                  ? `${connectedSensors} sensor${connectedSensors === 1 ? '' : 'es'} conectado${connectedSensors === 1 ? '' : 's'} · Falta el rodillo para controlar la resistencia`
                  : `Rodillo conectado · ${connectedSensors} sensor${connectedSensors === 1 ? '' : 'es'} en total`}
            </p>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-3 text-center sm:grid-cols-4 lg:grid-cols-2">
            <div className="panel-flat px-4 py-3">
              <div className="label">FTP</div>
              <div className="numeric text-xl font-bold text-slate-100">{profile.ftp} W</div>
            </div>
            <div className="panel-flat px-4 py-3">
              <div className="label">Peso</div>
              <div className="numeric text-xl font-bold text-slate-100">{profile.weightKg} kg</div>
            </div>
            <div className="panel-flat px-4 py-3">
              <div className="label">FC máx</div>
              <div className="numeric text-xl font-bold text-slate-100">{profile.maxHr}</div>
            </div>
            <div className="panel-flat px-4 py-3">
              <div className="label">Logros</div>
              <div className="numeric text-xl font-bold text-slate-100">
                {unlocked}/{ACHIEVEMENTS.length}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats semana */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <SectionTitle hint="últimos 7 días" tip="Resumen de las sesiones completadas en los últimos 7 días: distancia, tiempo, desnivel y potencia media.">
            Tu semana
          </SectionTitle>
          <button onClick={() => setView('history')} className="flex items-center gap-1 text-xs text-accent hover:underline">
            Historial <ArrowRight size={12} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="p-4">
            <Metric label="Distancia" value={formatDistance(weekDistance, units)} size="md" hint={`${week.length} sesiones`} />
          </Card>
          <Card className="p-4">
            <Metric label="Tiempo" value={formatDuration(weekTime)} size="md" hint="en el rodillo" />
          </Card>
          <Card className="p-4">
            <Metric label="Desnivel" value={`${Math.round(weekElevation)}`} unit="m" size="md" hint="acumulado" />
          </Card>
          <Card className="p-4">
            <Metric label="Potencia media" value={weekPower || '--'} unit={weekPower ? 'W' : undefined} size="md" hint="de la semana" />
          </Card>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <SectionTitle hint={`${routes.length} rutas`} tip="Las rutas se guardan en IndexedDB. Puedes importar GPX, FIT o TCX y entrenar sobre ellas con mapa y perfil de altitud.">
                Rutas listas para rodar
              </SectionTitle>
              <button onClick={() => setView('routes')} className="flex items-center gap-1 text-xs text-accent hover:underline">
                Ver todas <ArrowRight size={12} />
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {routes.slice(0, 2).map(route => (
                <RouteCard key={route.id} route={route} onStart={() => launchSession({ mode: 'route', routeId: route.id })} />
              ))}
            </div>
          </section>

          <section>
            <SectionTitle hint="recomendado" tip="Los entrenamientos estructurados controlan el rodillo en ERG y te avisan del siguiente bloque con voz y pitidos.">
              Entrenamiento de hoy
            </SectionTitle>
            {suggested ? (
              <WorkoutCard workout={suggested} onStart={() => launchSession({ mode: 'workout', workoutId: suggested.id })} />
            ) : null}
          </section>

          <section>
            <SectionTitle hint="más recientes">Últimas sesiones</SectionTitle>
            <Card className="divide-y divide-cockpit-700/50 p-0">
              {sessions.length === 0 ? (
                <p className="p-5 text-center text-xs text-slate-500">Todavía no hay sesiones. ¡Estrena el rodillo!</p>
              ) : (
                sessions.slice(0, 5).map(session => (
                  <button
                    key={session.id}
                    onClick={() => {
                      useAppStore.getState().openHistorySession(session.id);
                      setView('history');
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-cockpit-800/50"
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${session.completed ? 'bg-emerald-500/10 text-emerald-300' : 'bg-amber-500/10 text-amber-300'}`}>
                      {session.mode === 'route' ? <RouteIcon size={15} /> : session.mode === 'workout' ? <Flame size={15} /> : <Bike size={15} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-slate-200">
                        {session.routeName ?? session.workoutName ?? 'Sesión libre'}
                      </span>
                      <span className="block text-[10px] text-slate-500">
                        {formatDate(session.date)} · {formatDuration(session.duration)} · {formatDistance(session.distance, units)}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="numeric block text-xs text-slate-300">{session.avgPower} W</span>
                      <span className="block text-[10px] text-slate-600">NP {session.normalizedPower} W</span>
                    </span>
                  </button>
                ))
              )}
            </Card>
          </section>
        </div>

        <div className="space-y-5">
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <SectionTitle tip="Cada sesión terminada se guarda localmente con su telemetría y se puede exportar a TCX o FIT.">Logros</SectionTitle>
              <button onClick={() => setView('achievements')} className="flex items-center gap-1 text-xs text-accent hover:underline">
                Todos <ArrowRight size={12} />
              </button>
            </div>
            <Card className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
                  <Trophy size={20} />
                </div>
                <div>
                  <div className="numeric text-lg font-bold text-slate-100">
                    {unlocked} <span className="text-xs font-medium text-slate-500">/ {ACHIEVEMENTS.length}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">medallas desbloqueadas</div>
                </div>
              </div>
              <ProgressBar value={unlocked} max={ACHIEVEMENTS.length} color="#eab308" />
              <div className="space-y-3">
                {nextAchievements.length === 0 ? (
                  <p className="text-xs text-slate-500">¡Todas las medallas conseguidas! 🏆</p>
                ) : (
                  nextAchievements.map(({ def, state }) => (
                    <div key={def.id}>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-300">
                          {def.icon} {def.name}
                        </span>
                        <span className="numeric text-slate-500">{Math.round((state?.progress ?? 0) * 100)}%</span>
                      </div>
                      <ProgressBar className="mt-1" value={(state?.progress ?? 0) * 100} max={100} height={4} color="#eab308" />
                    </div>
                  ))
                )}
              </div>
            </Card>
          </section>

          <section>
            <SectionTitle tip="Rodillo FTMS, pulsómetro, potenciómetro, cadencia y mando BLE. Todo se conecta desde el diálogo de sensores.">
              Estado del hardware
            </SectionTitle>
            <Card className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent">
                  <Gauge size={17} />
                </span>
                <div className="flex-1">
                  <p className="text-xs font-medium text-slate-200">Sensores BLE</p>
                  <p className="text-[10px] text-slate-500">Rodillo, pulso, potencia, cadencia y mando</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => openModal('sensors')}>
                  Gestionar
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="panel-flat px-2 py-2">
                  <Zap size={13} className="mx-auto mb-1 text-slate-500" />
                  <div className="text-[10px] text-slate-500">Control</div>
                  <div className="text-[11px] text-slate-300">ERG / Sim</div>
                </div>
                <div className="panel-flat px-2 py-2">
                  <CalendarDays size={13} className="mx-auto mb-1 text-slate-500" />
                  <div className="text-[10px] text-slate-500">Historial</div>
                  <div className="text-[11px] text-slate-300">{sessions.length}</div>
                </div>
                <div className="panel-flat px-2 py-2">
                  <Mountain size={13} className="mx-auto mb-1 text-slate-500" />
                  <div className="text-[10px] text-slate-500">Rutas</div>
                  <div className="text-[11px] text-slate-300">{routes.length}</div>
                </div>
              </div>
            </Card>
          </section>

          {summary ? (
            <section>
              <SectionTitle>Último resumen</SectionTitle>
              <Card className="space-y-2">
                <p className="text-xs text-slate-300">{summary.routeName ?? summary.workoutName ?? 'Sesión libre'}</p>
                <div className="flex gap-4 text-[11px] text-slate-500">
                  <span>⏱ {formatDuration(summary.duration)}</span>
                  <span>🚴 {formatDistance(summary.distance, units)}</span>
                  <span>⚡ {summary.avgPower} W</span>
                </div>
                <Button size="sm" variant="ghost" className="w-full" onClick={() => setView('summary')}>
                  Ver resumen completo
                </Button>
              </Card>
            </section>
          ) : null}
        </div>
      </div>
      <AdBanner />
    </div>
  );
}
