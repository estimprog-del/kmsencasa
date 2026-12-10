import type { Workout, WorkoutBlock, WorkoutBlockType, WorkoutTargetMode } from '@/types';
import { clamp, uuid } from '@/lib/utils';

/** Súbela cuando cambien los entrenamientos oficiales para refrescarlos en clientes existentes. */
export const BUILTIN_WORKOUT_VERSION = 2;

function block(
  type: WorkoutBlockType,
  durationMin: number,
  targetMode: WorkoutTargetMode,
  targetValue: number,
  cadence?: number,
  label?: string,
): WorkoutBlock {
  return {
    id: uuid(),
    type,
    label,
    duration: Math.round(durationMin * 60),
    targetMode,
    targetValue,
    cadence,
  };
}

/** 6 entrenamientos estructurados listos para usar. */
export function createBuiltInWorkouts(): Workout[] {
  const now = 0;
  return [
    {
      id: 'builtin-ftp-test',
      name: 'Test FTP (20 min)',
      description: 'Calentamiento progresivo con 3 esfuerzos cortos y 20 minutos a tope para estimar el FTP.',
      builtin: true,
      createdAt: now,
      blocks: [
        block('warmup', 10, 'ftp', 55, 90, 'Calentamiento'),
        block('interval', 1, 'ftp', 80, 95, 'Aceleración 1'),
        block('recovery', 1, 'ftp', 50, 85, 'Recuperación'),
        block('interval', 1, 'ftp', 90, 95, 'Aceleración 2'),
        block('recovery', 1, 'ftp', 50, 85, 'Recuperación'),
        block('interval', 1, 'ftp', 100, 100, 'Aceleración 3'),
        block('recovery', 3, 'ftp', 55, 85, 'Recuperación'),
        { ...block('interval', 20, 'ftp', 105, 90, '¡Test de 20 minutos!'), freeEffort: true },
        block('cooldown', 6, 'ftp', 45, 80, 'Enfriamiento'),
      ],
    },
    {
      id: 'builtin-sweet-spot',
      name: 'Sweet Spot 3×10',
      description: 'Tres bloques de 10 minutos justo por debajo del umbral para ganar potencia sostenida.',
      builtin: true,
      createdAt: now,
      blocks: [
        block('warmup', 10, 'ftp', 55, 90, 'Calentamiento'),
        block('recovery', 2, 'ftp', 60, 90),
        ...Array.from({ length: 3 }).flatMap((_, i) => [
          block('interval', 10, 'ftp', 88, 88 + i, `Sweet Spot ${i + 1}/3`),
          block('recovery', 5, 'ftp', 50, 85, 'Recuperación'),
        ]),
        block('cooldown', 8, 'ftp', 45, 80, 'Enfriamiento'),
      ],
    },
    {
      id: 'builtin-vo2-30-30',
      name: 'VO2máx 30/30',
      description: '3 series de 10 repeticiones de 30 s al 120% con 30 s de recuperación.',
      builtin: true,
      createdAt: now,
      blocks: [
        block('warmup', 12, 'ftp', 60, 90, 'Calentamiento'),
        ...Array.from({ length: 3 }).flatMap((_, s) => [
          ...Array.from({ length: 10 }).flatMap((_, r) => [
            block('interval', 0.5, 'ftp', 120, 100, `Serie ${s + 1} · Rep ${r + 1}`),
            block('recovery', 0.5, 'ftp', 50, 85),
          ]),
          block('recovery', 3, 'ftp', 45, 80, 'Recuperación entre series'),
        ]),
        block('cooldown', 8, 'ftp', 45, 80, 'Enfriamiento'),
      ],
    },
    {
      id: 'builtin-z2',
      name: 'Rodaje Regenerativo Z2',
      description:
        'Una hora continua en Z2 más calentamiento y vuelta a la calma (10 minutos extra) para construir base aeróbica sin acumular fatiga.',
      builtin: true,
      createdAt: now,
      blocks: [
        block('warmup', 5, 'ftp', 50, 90),
        block('steady', 60, 'ftp', 65, 88, 'Z2 constante'),
        block('cooldown', 5, 'ftp', 45, 80),
      ],
    },
    {
      id: 'builtin-pyramid',
      name: 'Pirámide de Umbral',
      description: 'Sube y baja alrededor del umbral: 85-90-95-100-95-90-85% con recuperaciones cortas.',
      builtin: true,
      createdAt: now,
      blocks: [
        block('warmup', 10, 'ftp', 55, 90, 'Calentamiento'),
        ...[85, 90, 95, 100, 95, 90, 85].flatMap((pct, i) => [
          block('interval', 5, 'ftp', pct, 85 + (i % 3) * 5, `Escalón ${pct}%`),
          block('recovery', 2, 'ftp', 50, 85),
        ]),
        block('cooldown', 8, 'ftp', 45, 80),
      ],
    },
    {
      id: 'builtin-cadence-force',
      name: 'Cadencia y Fuerza',
      description: 'Alterna baja cadencia (fuerza) y alta cadencia (coordinación) a intensidad moderada.',
      builtin: true,
      createdAt: now,
      blocks: [
        block('warmup', 10, 'ftp', 55, 90, 'Calentamiento'),
        ...Array.from({ length: 3 }).flatMap((_, i) => [
          block('interval', 2, 'ftp', 85, 50, `Fuerza ${i + 1} · 50 rpm`),
          block('recovery', 2, 'ftp', 55, 85),
          block('interval', 2, 'ftp', 85, 110, `Coordinación ${i + 1} · 110 rpm`),
          block('recovery', 2, 'ftp', 55, 85),
        ]),
        block('cooldown', 8, 'ftp', 45, 80),
      ],
    },
  ];
}

/** Duración total en segundos. */
export function workoutDuration(workout: Workout): number {
  return workout.blocks.reduce((acc, b) => acc + b.duration, 0);
}

/** Vatios objetivo de un bloque según el FTP actual. */
export function blockTargetWatts(block: WorkoutBlock, ftp: number): number {
  if (block.targetMode === 'watts') return Math.max(0, Math.round(block.targetValue));
  return Math.max(0, Math.round((block.targetValue / 100) * Math.max(1, ftp)));
}

/** Vatios del objetivo final (rampas) o del inicial si no hay final. */
export function blockTargetEndWatts(block: WorkoutBlock, ftp: number): number {
  if (block.targetEndValue === undefined) return blockTargetWatts(block, ftp);
  if (block.targetMode === 'watts') return Math.max(0, Math.round(block.targetEndValue));
  return Math.max(0, Math.round((block.targetEndValue / 100) * Math.max(1, ftp)));
}

/** Objetivo interpolado dentro de un bloque (0 = inicio, 1 = final). */
export function blockTargetAt(block: WorkoutBlock, ftp: number, fraction: number): number {
  const start = blockTargetWatts(block, ftp);
  const end = blockTargetEndWatts(block, ftp);
  return Math.max(0, Math.round(start + (end - start) * clamp(fraction, 0, 1)));
}

export interface WorkoutStep {
  blockIndex: number;
  block: WorkoutBlock;
  startSec: number;
  endSec: number;
}

export function workoutSteps(workout: Workout): WorkoutStep[] {
  let acc = 0;
  return workout.blocks.map((block, blockIndex) => {
    const startSec = acc;
    acc += block.duration;
    return { blockIndex, block, startSec, endSec: acc };
  });
}

/** Intensidad media (IF) del entrenamiento para el FTP actual. */
export function workoutIntensity(workout: Workout, ftp: number): number {
  const total = workoutDuration(workout);
  if (!total) return 0;
  const weighted = workout.blocks.reduce((acc, b) => {
    const pct = b.targetMode === 'ftp' ? b.targetValue : (b.targetValue / Math.max(1, ftp)) * 100;
    return acc + (pct / 100) ** 2 * b.duration;
  }, 0);
  return Math.sqrt(weighted / total);
}

/** TSS estimado del entrenamiento para el FTP actual. */
export function workoutTss(workout: Workout, ftp: number): number {
  return Math.round((workoutDuration(workout) / 3600) * 100 * workoutIntensity(workout, ftp) ** 2);
}

export function stepAtTime(workout: Workout, elapsed: number): { step: WorkoutStep; stepElapsed: number } | null {
  const steps = workoutSteps(workout);
  const step = steps.find(s => elapsed >= s.startSec && elapsed < s.endSec) ?? null;
  if (!step) return null;
  return { step, stepElapsed: elapsed - step.startSec };
}

/** Perfil teórico de vatios por segundo (para la gráfica del constructor). */
export function workoutProfile(workout: Workout, ftp: number): Array<{ t: number; watts: number }> {
  const out: Array<{ t: number; watts: number }> = [];
  let t = 0;
  for (const b of workout.blocks) {
    const target = blockTargetWatts(b, ftp);
    const start = b.type === 'ramp' ? Math.round(target * 0.7) : target;
    const steps = Math.max(2, Math.round(b.duration / 5));
    for (let i = 0; i < steps; i++) {
      const frac = i / steps;
      out.push({ t: t + frac * b.duration, watts: start + (target - start) * frac });
    }
    t += b.duration;
  }
  return out;
}
