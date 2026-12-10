import type { GearConfig, GearState } from '@/types';
import { clamp } from './utils';

/**
 * Construye la caja de cambios virtual. Los piñones se interpolan
 * geométricamente entre el más grande (marcha 1, la más blanda) y el más
 * pequeño (última marcha, la más dura), como en una cassette real. Así
 * "subir marcha" siempre significa pedalada más dura.
 */
export function buildGears(config: GearConfig): GearState[] {
  const count = Math.max(1, Math.round(config.count));
  // Tolera configuraciones invertidas o incompletas sin romper la sesión.
  const smallest = Math.max(6, Math.min(config.smallestCog, config.largestCog));
  const largest = Math.max(smallest + 1, config.largestCog);
  const chainring = Math.max(10, config.chainring);
  const circumference = Math.max(0.5, config.wheelCircumference);
  const gears: GearState[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1);
    const cog = largest * (smallest / largest) ** t;
    const ratio = chainring / cog;
    gears.push({
      index: i + 1,
      ratio: Math.round(ratio * 100) / 100,
      development: Math.round(ratio * circumference * 100) / 100,
    });
  }
  return gears;
}

export function gearAtIndex(gears: GearState[], index: number): GearState {
  const i = clamp(Math.round(index) - 1, 0, gears.length - 1);
  return gears[i];
}

export function nextGear(index: number, count: number, direction: 1 | -1): number {
  return clamp(index + direction, 1, count);
}

/** Desarrollo de la marcha de referencia (la del medio) para el ajuste de pendiente. */
export function referenceDevelopment(gears: GearState[]): number {
  if (!gears.length) return 5;
  return gears[Math.floor(gears.length / 2)].development;
}

/** Velocidad teórica (km/h) para una cadencia y desarrollo dados. */
export function speedFromCadence(cadenceRpm: number, developmentM: number): number {
  return (cadenceRpm * developmentM * 60) / 1000;
}

/** Etiqueta tipo "50×17 · 6.19 m" de la marcha actual. */
export function gearLabel(gear: GearState, config: GearConfig): string {
  const cog = config.chainring / gear.ratio;
  return `${config.chainring}×${cog.toFixed(0)} · ${gear.development.toFixed(2)} m`;
}
