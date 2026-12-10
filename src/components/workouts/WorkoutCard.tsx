import { Clock, Pencil, Play, Trash2 } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { WorkoutSparkline } from '@/components/charts/Sparklines';
import { useProfileStore } from '@/store/useProfileStore';
import { workoutDuration } from '@/data/workouts';
import { formatDuration } from '@/lib/utils';
import type { Workout } from '@/types';

export function WorkoutCard({
  workout,
  onStart,
  onDelete,
  onEdit,
}: {
  workout: Workout;
  onStart: () => void;
  onDelete?: () => void;
  onEdit?: () => void;
}) {
  const ftp = useProfileStore(s => s.profile.ftp);
  const duration = workoutDuration(workout);
  const weighted = workout.blocks.reduce((acc, b) => {
    const pct = b.targetMode === 'ftp' ? b.targetValue : (b.targetValue / Math.max(1, ftp)) * 100;
    return acc + (pct / 100) ** 2 * b.duration;
  }, 0);
  const intensity = duration > 0 ? Math.sqrt(weighted / duration) : 0;
  const tss = Math.round((duration / 3600) * 100 * intensity ** 2);
  return (
    <div className="panel flex min-w-0 flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-slate-100">{workout.name}</h3>
          <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{workout.description}</p>
        </div>
        {workout.builtin ? <Badge tone="accent">Oficial</Badge> : <Badge>Propio</Badge>}
      </div>
      <div className="my-3">
        <WorkoutSparkline blocks={workout.blocks} ftp={ftp} height={52} />
      </div>
      <div className="flex items-center gap-2 border-t border-cockpit-700/60 pt-2 text-[11px] text-slate-500">
        <Clock size={12} /> {formatDuration(duration)}
        <span>·</span>
        <span>{workout.blocks.length} bloques</span>
        <span className="ml-auto font-mono text-[10px]">{tss} TSS est.</span>
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="primary" className="flex-1" onClick={onStart}>
          <Play size={13} /> Empezar
        </Button>
        {onEdit ? (
          <Button size="sm" variant="secondary" onClick={onEdit} aria-label="Editar entrenamiento">
            <Pencil size={13} />
          </Button>
        ) : null}
        {onDelete ? (
          <Button size="sm" variant="danger" onClick={onDelete} aria-label="Eliminar entrenamiento">
            <Trash2 size={13} />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
