import { PHYSICS } from '@/config/app';
import { clamp } from './utils';

export interface PhysicsInput {
  totalMassKg: number;
  cda?: number;
  crr?: number;
  airDensity?: number;
}

/**
 * Potencia mecánica necesaria para rodar a una velocidad dada.
 * P = v · (m·g·(sen θ + Crr·cos θ) + ½·ρ·CdA·v²)
 */
export function powerForSpeed(
  speedMs: number,
  gradePct: number,
  input: PhysicsInput,
): number {
  if (speedMs <= 0) return 0;
  const { totalMassKg, cda = PHYSICS.defaultCdA, crr = PHYSICS.defaultCrr, airDensity = PHYSICS.airDensity } = input;
  const theta = Math.atan(gradePct / 100);
  const gravityForce = totalMassKg * PHYSICS.gravity * (Math.sin(theta) + crr * Math.cos(theta));
  const aeroForce = 0.5 * airDensity * cda * speedMs * speedMs;
  return speedMs * (gravityForce + aeroForce);
}

/**
 * Resuelve la velocidad (km/h) para una potencia dada mediante bisección.
 * Función monótona en v, así que la bisección converge rápido y es estable.
 */
export function speedForPower(powerWatts: number, gradePct: number, input: PhysicsInput): number {
  if (powerWatts <= 0) return 0;
  let lo = 0;
  let hi = 35; // m/s (126 km/h) - techo más que suficiente
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    const p = powerForSpeed(mid, gradePct, input);
    if (p < powerWatts) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * 3.6;
}

/** Convierte un nivel de resistencia manual (0-100%) en pendiente equivalente. */
export function resistanceToGrade(level: number): number {
  return clamp(-2 + (level / 100) * 12, -5, 15);
}

/** Convierte una pendiente en un nivel de resistencia aproximado (0-100%). */
export function gradeToResistance(gradePct: number): number {
  return Math.round(clamp(((gradePct + 2) / 12) * 100, 0, 100));
}

/**
 * Ajuste de pendiente por desarrollo de marcha.
 * Una marcha más dura (mayor desarrollo) añade resistencia efectiva; una más
 * blanda la reduce. Es el equivalente simplificado del "virtual shifting".
 */
export function gearGradeOffset(development: number, referenceDevelopment: number): number {
  return clamp((development - referenceDevelopment) * 1.5, -8, 8);
}

/** Ajuste de resistencia del ventilador: devuelve true si se supera el umbral. */
export function shouldTriggerFan(params: {
  hr: number;
  power: number;
  hrThreshold: number;
  powerThreshold: number;
}): boolean {
  return params.hr >= params.hrThreshold || params.power >= params.powerThreshold;
}

/** Vatios/kg. */
export function wPerKg(watts: number, weightKg: number): number {
  return weightKg > 0 ? watts / weightKg : 0;
}
