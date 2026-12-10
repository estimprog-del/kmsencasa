import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, X } from 'lucide-react';
import { Badge, Button, Card, Field, Select, TextInput } from '@/components/ui';
import { WorkoutSparkline } from '@/components/charts/Sparklines';
import { useProfileStore } from '@/store/useProfileStore';
import { uuid, formatDuration } from '@/lib/utils';
import type { Workout, WorkoutBlock, WorkoutBlockType, WorkoutTargetMode } from '@/types';

const TYPES: Array<{ id: WorkoutBlockType; label: string; color: string }> = [
  { id: 'warmup', label: 'Calentamiento', color: '#38bdf8' },
  { id: 'interval', label: 'Intervalo', color: '#f97316' },
  { id: 'recovery', label: 'Recuperación', color: '#22c55e' },
  { id: 'ramp', label: 'Rampa', color: '#a855f7' },
  { id: 'steady', label: 'Constante', color: '#eab308' },
  { id: 'cooldown', label: 'Enfriamiento', color: '#64748b' },
];

function newBlock(type: WorkoutBlockType = 'interval'): WorkoutBlock {
  return {
    id: uuid(),
    type,
    label: TYPES.find(t => t.id === type)?.label,
    duration: 300,
    targetMode: 'ftp',
    targetValue: type === 'recovery' || type === 'cooldown' ? 50 : type === 'warmup' ? 60 : 85,
    cadence: undefined,
  };
}

/**
 * Constructor visual de entrenamientos por bloques.
 * Cada bloque define duración, objetivo (% FTP o vatios) y cadencia opcional.
 */
export function WorkoutBuilder({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Workout;
  onSave: (workout: Workout) => void;
  onCancel: () => void;
}) {
  const ftp = useProfileStore(s => s.profile.ftp);
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [blocks, setBlocks] = useState<WorkoutBlock[]>(initial?.blocks ?? [newBlock('warmup'), newBlock('interval'), newBlock('recovery'), newBlock('cooldown')]);

  const total = blocks.reduce((a, b) => a + b.duration, 0);
  const intensity = useMemo(() => {
    if (!total) return 0;
    const weighted = blocks.reduce((acc, b) => {
      const pct = b.targetMode === 'ftp' ? b.targetValue : (b.targetValue / Math.max(1, ftp)) * 100;
      return acc + (pct / 100) ** 2 * b.duration;
    }, 0);
    return Math.sqrt(weighted / total);
  }, [blocks, total, ftp]);
  const tss = Math.round((total / 3600) * 100 * intensity ** 2);

  const updateBlock = (id: string, patch: Partial<WorkoutBlock>) =>
    setBlocks(prev => prev.map(b => (b.id === id ? { ...b, ...patch } : b)));

  const move = (index: number, direction: -1 | 1) => {
    const next = [...blocks];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setBlocks(next);
  };

  const save = () => {
    if (!name.trim() || blocks.length === 0) return;
    onSave({
      id: initial?.id ?? uuid(),
      name: name.trim(),
      description: description.trim() || 'Entrenamiento personalizado',
      blocks,
      builtin: initial?.builtin ?? false,
      createdAt: initial?.createdAt ?? Date.now(),
    });
  };

  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100">{initial ? 'Editar entrenamiento' : 'Nuevo entrenamiento'}</h2>
          <p className="text-xs text-slate-500">Constructor por bloques · objetivos en % FTP o vatios fijos</p>
        </div>
        <Button size="icon" variant="ghost" onClick={onCancel} aria-label="Cerrar constructor">
          <X size={16} />
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre">
          <TextInput value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Umbral 2×20" />
        </Field>
        <Field label="Descripción">
          <TextInput value={description} onChange={e => setDescription(e.target.value)} placeholder="Para qué sirve…" />
        </Field>
      </div>

      <div className="rounded-xl border border-cockpit-700/60 bg-cockpit-850/50 p-3">
        <div className="mb-2 flex items-center justify-between text-[11px] text-slate-500">
          <span>Perfil previsto</span>
          <span className="font-mono">
            {formatDuration(total)} · IF {intensity.toFixed(2)} · {tss} TSS
          </span>
        </div>
        <WorkoutSparkline blocks={blocks} ftp={ftp} height={64} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TYPES.map(t => (
          <button
            key={t.id}
            onClick={() => setBlocks(prev => [...prev, newBlock(t.id)])}
            className="flex items-center gap-1 rounded-full border border-cockpit-700 bg-cockpit-850 px-2.5 py-1 text-[11px] text-slate-400 hover:border-accent/40 hover:text-slate-200"
          >
            <Plus size={11} />
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: t.color }} />
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {blocks.map((block, index) => {
          const type = TYPES.find(t => t.id === block.type);
          return (
            <div key={block.id} className="rounded-xl border border-cockpit-700/60 bg-cockpit-850/40 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: type?.color }} />
                <span className="w-6 shrink-0 font-mono text-[10px] text-slate-600">{index + 1}</span>
                <Select
                  value={block.type}
                  onChange={e => updateBlock(block.id, { type: e.target.value as WorkoutBlockType })}
                  className="h-8 w-36 text-xs"
                  aria-label="Tipo de bloque"
                >
                  {TYPES.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </Select>
                <div className="flex items-center gap-1">
                  <TextInput
                    type="number"
                    min={0.5}
                    max={180}
                    step={0.5}
                    value={Math.round((block.duration / 60) * 10) / 10}
                    onChange={e => updateBlock(block.id, { duration: Math.max(10, Number(e.target.value) * 60) })}
                    className="h-8 w-20 text-xs"
                    aria-label="Minutos"
                  />
                  <span className="text-[10px] text-slate-500">min</span>
                </div>
                <Select
                  value={block.targetMode}
                  onChange={e => updateBlock(block.id, { targetMode: e.target.value as WorkoutTargetMode })}
                  className="h-8 w-24 text-xs"
                  aria-label="Modo del objetivo"
                >
                  <option value="ftp">% FTP</option>
                  <option value="watts">Vatios</option>
                </Select>
                <div className="flex items-center gap-1">
                  <TextInput
                    type="number"
                    min={20}
                    max={400}
                    value={block.targetValue}
                    onChange={e => updateBlock(block.id, { targetValue: Number(e.target.value) })}
                    className="h-8 w-20 text-xs"
                    aria-label="Objetivo"
                  />
                  <span className="text-[10px] text-slate-500">{block.targetMode === 'ftp' ? '%' : 'W'}</span>
                </div>
                <div className="flex items-center gap-1">
                  <TextInput
                    type="number"
                    min={30}
                    max={160}
                    value={block.cadence ?? ''}
                    onChange={e => updateBlock(block.id, { cadence: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="rpm"
                    className="h-8 w-20 text-xs"
                    aria-label="Cadencia objetivo"
                  />
                  <span className="text-[10px] text-slate-500">rpm</span>
                </div>
                <div className="ml-auto flex gap-1">
                  <Button size="icon" variant="ghost" onClick={() => move(index, -1)} aria-label="Subir bloque">
                    <ArrowUp size={13} />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => move(index, 1)} aria-label="Bajar bloque">
                    <ArrowDown size={13} />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setBlocks(prev => prev.filter(b => b.id !== block.id))}
                    aria-label="Eliminar bloque"
                  >
                    <Trash2 size={13} className="text-red-300/80" />
                  </Button>
                </div>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 pl-9 text-[10px] text-slate-600">
                <span>
                  {block.targetMode === 'ftp'
                    ? `${Math.round((block.targetValue / 100) * ftp)} W a ${ftp} W de FTP`
                    : `${Math.round((block.targetValue / Math.max(1, ftp)) * 100)}% de tu FTP`}
                  {block.cadence ? ` · ${block.cadence} rpm` : ''}
                </span>
                {block.targetEndValue !== undefined ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-violet-300">
                    Rampa → {block.targetEndValue}
                    {block.targetMode === 'ftp' ? '%' : ' W'}
                    <button
                      onClick={() => updateBlock(block.id, { targetEndValue: undefined })}
                      className="text-violet-300/70 hover:text-violet-200"
                      aria-label="Quitar objetivo final de la rampa"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cockpit-700/50 pt-3">
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <Badge tone="accent">{blocks.length} bloques</Badge>
          <span>{formatDuration(total)}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={save} disabled={!name.trim() || blocks.length === 0}>
            <Save size={14} /> Guardar entrenamiento
          </Button>
        </div>
      </div>
    </Card>
  );
}
