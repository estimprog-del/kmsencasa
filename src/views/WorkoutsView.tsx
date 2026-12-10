import { useState } from 'react';
import { Dumbbell, Plus } from 'lucide-react';
import { Button, EmptyState, Modal, SectionTitle } from '@/components/ui';
import { WorkoutCard } from '@/components/workouts/WorkoutCard';
import { WorkoutBuilder } from '@/components/workouts/WorkoutBuilder';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useAppStore } from '@/store/useAppStore';
import { launchSession } from '@/hooks/useSessionEngine';
import type { Workout } from '@/types';

export function WorkoutsView() {
  const workouts = useLibraryStore(s => s.workouts);
  const addWorkout = useLibraryStore(s => s.addWorkout);
  const removeWorkout = useLibraryStore(s => s.removeWorkout);
  const toast = useAppStore(s => s.toast);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editing, setEditing] = useState<Workout | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<Workout | null>(null);

  const builtins = workouts.filter(w => w.builtin);
  const custom = workouts.filter(w => !w.builtin);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <SectionTitle
            hint={`${workouts.length} entrenamientos`}
            tip="Los bloques se definen en % de tu FTP o en vatios fijos. En sesión el rodillo se controla en ERG y se avisa del siguiente bloque."
          >
            Entrenamientos
          </SectionTitle>
          <p className="text-xs text-slate-500">Estructurados por bloques con control ERG, avisos de voz y cuenta atrás.</p>
        </div>
        {!builderOpen ? (
          <Button
            variant="primary"
            onClick={() => {
              setEditing(undefined);
              setBuilderOpen(true);
            }}
          >
            <Plus size={15} /> Crear entrenamiento
          </Button>
        ) : null}
      </div>

      {builderOpen ? (
        <WorkoutBuilder
          initial={editing}
          onCancel={() => {
            setBuilderOpen(false);
            setEditing(undefined);
          }}
          onSave={async workout => {
            await addWorkout(workout);
            toast(`Entrenamiento «${workout.name}» guardado`, 'success');
            setBuilderOpen(false);
            setEditing(undefined);
          }}
        />
      ) : null}

      <section>
        <h3 className="mb-3 text-sm font-medium text-slate-300">Oficiales</h3>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {builtins.map(workout => (
            <WorkoutCard
              key={workout.id}
              workout={workout}
              onStart={() => launchSession({ mode: 'workout', workoutId: workout.id })}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-medium text-slate-300">Mis entrenamientos</h3>
        {custom.length === 0 ? (
          <EmptyState
            icon={<Dumbbell size={24} />}
            title="Aún no has creado entrenamientos"
            description="Usa el constructor para diseñar tus propios intervalos."
            action={
              <Button size="sm" onClick={() => setBuilderOpen(true)}>
                <Plus size={13} /> Crear el primero
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {custom.map(workout => (
              <WorkoutCard
                key={workout.id}
                workout={workout}
                onStart={() => launchSession({ mode: 'workout', workoutId: workout.id })}
                onEdit={() => {
                  setEditing(workout);
                  setBuilderOpen(true);
                }}
                onDelete={() => setPendingDelete(workout)}
              />
            ))}
          </div>
        )}
      </section>

      <Modal open={!!pendingDelete} onClose={() => setPendingDelete(null)} title="Eliminar entrenamiento" size="sm">
        <p className="text-xs leading-relaxed text-slate-400">
          ¿Eliminar <strong className="text-slate-200">{pendingDelete?.name}</strong>? Esta acción no se puede deshacer (las
          sesiones ya realizadas se conservan en el historial).
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPendingDelete(null)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (!pendingDelete) return;
              await removeWorkout(pendingDelete.id);
              toast('Entrenamiento eliminado', 'info');
              setPendingDelete(null);
            }}
          >
            Eliminar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
