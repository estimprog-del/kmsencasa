import { useState } from 'react';
import { ArrowLeft, Download, FileDown, History, Play, Trash2, Upload } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Metric, SectionTitle } from '@/components/ui';
import { PowerChart } from '@/components/charts/PowerChart';
import { ZoneBars } from '@/components/charts/ZoneBars';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useAppStore } from '@/store/useAppStore';
import { useProfileStore } from '@/store/useProfileStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { downloadSession } from '@/services/export';
import { launchSession } from '@/hooks/useSessionEngine';
import { timeInPowerZones } from '@/lib/zones';
import { formatDate, formatDateTime, formatDistance, formatDuration } from '@/lib/utils';

export function HistoryView() {
  const sessions = useLibraryStore(s => s.sessions);
  const removeSession = useLibraryStore(s => s.removeSession);
  const selectedId = useAppStore(s => s.historySessionId);
  const openHistorySession = useAppStore(s => s.openHistorySession);
  const clear = useAppStore(s => s.clearHistorySession);
  const setView = useAppStore(s => s.setView);
  const setSettingsSection = useAppStore(s => s.setSettingsSection);
  const toast = useAppStore(s => s.toast);
  const units = useSettingsStore(s => s.settings.units);
  const profileFtp = useProfileStore(s => s.profile.ftp);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selected = sessions.find(s => s.id === selectedId) ?? null;

  if (selected) {
    const zones = timeInPowerZones(selected.ftp ?? profileFtp, selected.samples);
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button onClick={clear} className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200">
            <ArrowLeft size={13} /> Volver al historial
          </button>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => void downloadSession(selected, 'tcx')}>
              <FileDown size={13} /> TCX
            </Button>
            <Button size="sm" onClick={() => void downloadSession(selected, 'fit')}>
              <Download size={13} /> FIT
            </Button>
            {confirmDelete ? (
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  await removeSession(selected.id);
                  clear();
                  toast('Sesión eliminada', 'info');
                }}
              >
                ¿Seguro?
              </Button>
            ) : (
              <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={13} />
              </Button>
            )}
          </div>
        </div>

        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-slate-100">
                  {selected.routeName ?? selected.workoutName ?? 'Sesión libre'}
                </h2>
                <Badge tone={selected.completed ? 'success' : 'warning'}>{selected.completed ? 'Completada' : 'Incompleta'}</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {formatDateTime(selected.date)} · {selected.mode === 'route' ? 'Ruta GPS' : selected.mode === 'workout' ? 'Entrenamiento' : 'Modo libre'}
              </p>
            </div>
            {selected.tss !== undefined ? <Badge tone="accent">{selected.tss} TSS</Badge> : null}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-cockpit-700/60 pt-4 sm:grid-cols-4">
            <Metric label="Duración" value={formatDuration(selected.duration)} size="sm" />
            <Metric label="Distancia" value={formatDistance(selected.distance, units)} size="sm" />
            <Metric label="Desnivel" value={`${selected.elevationGain} m`} size="sm" />
            <Metric label="Calorías" value={selected.calories} unit="kcal" size="sm" />
            <Metric label="Potencia media" value={selected.avgPower} unit="W" size="sm" />
            <Metric label="NP" value={selected.normalizedPower} unit="W" size="sm" />
            <Metric label="Potencia máx" value={selected.maxPower} unit="W" size="sm" />
            <Metric label="Cadencia media" value={selected.avgCadence} unit="rpm" size="sm" />
            <Metric label="Pulso medio" value={selected.avgHr || '--'} unit={selected.avgHr ? 'bpm' : undefined} size="sm" />
            <Metric label="Pulso máx" value={selected.maxHr || '--'} unit={selected.maxHr ? 'bpm' : undefined} size="sm" />
          </div>
        </Card>

        <Card>
          <h3 className="mb-2 text-sm font-medium text-slate-200">Potencia y pulso</h3>
          <PowerChart samples={selected.samples} height={280} />
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-medium text-slate-200">Tiempo en zonas de potencia</h3>
          <ZoneBars data={zones} />
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <SectionTitle
        hint={`${sessions.length} sesiones`}
        tip="Historial local de sesiones completadas o parciales. Abre una para ver gráficas, zonas y exportar a TCX/FIT."
      >
        Historial
      </SectionTitle>

      {sessions.length > 0 ? (
        <Card className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
          <Metric label="Sesiones" value={sessions.length} size="sm" />
          <Metric label="Distancia total" value={formatDistance(sessions.reduce((a, s) => a + s.distance, 0), units)} size="sm" />
          <Metric label="Tiempo total" value={formatDuration(sessions.reduce((a, s) => a + s.duration, 0))} size="sm" />
          <Metric label="TSS acumulado" value={Math.round(sessions.reduce((a, s) => a + (s.tss ?? 0), 0))} size="sm" />
        </Card>
      ) : null}

      {sessions.length === 0 ? (
        <EmptyState
          icon={<History size={24} />}
          title="Sin sesiones"
          description="Cuando completes tu primera sesión, ruta o entrenamiento aparecerá aquí."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="primary" onClick={() => launchSession({ mode: 'free' })}>
                <Play size={14} /> Iniciar sesión libre
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setSettingsSection('data');
                  setView('settings');
                }}
              >
                <Upload size={14} /> Restaurar backup .kmscasa
              </Button>
            </div>
          }
        />
      ) : (
        <Card className="divide-y divide-cockpit-700/50 p-0">
          {sessions.map(session => (
            <button
              key={session.id}
              onClick={() => openHistorySession(session.id)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-cockpit-800/50"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${session.completed ? 'bg-emerald-500/10 text-emerald-300' : 'bg-amber-500/10 text-amber-300'}`}>
                {session.mode === 'route' ? '🗺️' : session.mode === 'workout' ? '🔥' : '🚴'}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-slate-200">
                  {session.routeName ?? session.workoutName ?? 'Sesión libre'}
                </span>
                <span className="block text-[11px] text-slate-500">
                  {formatDate(session.date)} · {formatDuration(session.duration)} · {formatDistance(session.distance, units)}
                </span>
              </span>
              <span className="text-right">
                <span className="numeric block text-sm text-slate-200">{session.avgPower} W</span>
                <span className="block text-[10px] text-slate-600">NP {session.normalizedPower} W</span>
              </span>
            </button>
          ))}
        </Card>
      )}
    </div>
  );
}
