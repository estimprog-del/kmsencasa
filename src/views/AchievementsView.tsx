import { Award, Lock, Trophy } from 'lucide-react';
import { Badge, Card, ProgressBar, SectionTitle } from '@/components/ui';
import { ACHIEVEMENTS, computeAchievementStats } from '@/data/achievements';
import { useLibraryStore } from '@/store/useLibraryStore';
import { formatDate } from '@/lib/utils';

export function AchievementsView() {
  const sessions = useLibraryStore(s => s.sessions);
  const achievements = useLibraryStore(s => s.achievements);
  const stats = computeAchievementStats(sessions);
  const unlocked = achievements.filter(a => a.unlockedAt).length;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <SectionTitle
            hint={`${unlocked}/${ACHIEVEMENTS.length} desbloqueados`}
            tip="Medallas que se desbloquean con tu historial local: distancia, desnivel, racha de días, sesiones y potencia media."
          >
            Logros
          </SectionTitle>
          <p className="text-xs text-slate-500">Medallas locales guardadas en tu navegador. Sin cuentas ni servidores.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
          <Trophy size={15} /> {unlocked} medallas
        </div>
      </div>

      <Card className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <div className="label">Distancia total</div>
          <div className="numeric mt-1 text-xl font-bold text-slate-100">{stats.totalDistanceKm.toFixed(1)} km</div>
        </div>
        <div>
          <div className="label">Desnivel total</div>
          <div className="numeric mt-1 text-xl font-bold text-slate-100">{stats.totalElevationM} m</div>
        </div>
        <div>
          <div className="label">Racha</div>
          <div className="numeric mt-1 text-xl font-bold text-slate-100">{stats.streakDays} días</div>
        </div>
        <div>
          <div className="label">Sesiones</div>
          <div className="numeric mt-1 text-xl font-bold text-slate-100">{stats.sessions}</div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map(def => {
          const state = achievements.find(a => a.id === def.id);
          const isUnlocked = !!state?.unlockedAt;
          const progress = state?.progress ?? 0;
          return (
            <Card
              key={def.id}
              className={`relative overflow-hidden transition-colors ${isUnlocked ? 'border-amber-500/25' : 'opacity-90'}`}
            >
              {isUnlocked ? <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-amber-500/5 blur-2xl" /> : null}
              <div className="relative flex items-start gap-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${
                    isUnlocked ? 'bg-amber-500/10 ring-1 ring-amber-500/30' : 'bg-cockpit-800 grayscale'
                  }`}
                >
                  {isUnlocked ? def.icon : <Lock size={18} className="text-slate-600" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-slate-100">{def.name}</h3>
                    {isUnlocked ? <Award size={14} className="shrink-0 text-amber-300" /> : null}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{def.description}</p>
                  <ProgressBar
                    className="mt-2"
                    value={progress * 100}
                    max={100}
                    height={5}
                    color={isUnlocked ? '#eab308' : '#22d3ee'}
                  />
                  <div className="mt-1 flex items-center justify-between text-[10px]">
                    <span className="text-slate-600">{Math.round(progress * 100)}%</span>
                    {state?.unlockedAt ? (
                      <Badge tone="warning">{formatDate(state.unlockedAt)}</Badge>
                    ) : (
                      <span className="text-slate-600">en progreso</span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
