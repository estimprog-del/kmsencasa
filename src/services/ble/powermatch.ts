import { clamp, lerp } from '@/lib/utils';

/**
 * PowerMatch: usa la potencia de un potenciómetro externo como referencia y
 * corrige el setpoint enviado al rodillo FTMS.
 *
 * - En modo ERG corrige los vatios objetivo.
 * - En modo simulación corrige la pendiente (si el potenciómetro lee más
 *   potencia que el rodillo para el mismo esfuerzo, reducimos la pendiente).
 *
 * La corrección es un integrador con ganancia baja y límites, para evitar
 * oscilaciones con los sensores reales.
 */
export class PowerMatch {
  enabled = false;
  private ergAdjustment = 0;
  private simAdjustment = 0;
  private lastErgUpdate = 0;
  private lastSimUpdate = 0;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.reset();
  }

  reset(): void {
    this.ergAdjustment = 0;
    this.simAdjustment = 0;
    this.lastErgUpdate = 0;
    this.lastSimUpdate = 0;
  }

  /** Vatios corregidos para ERG (mantiene el objetivo si no hay referencia). */
  updateErg(targetWatts: number, trainerPower: number, externalPower: number | null, now = performance.now()): number {
    if (!this.enabled || externalPower === null || externalPower <= 0 || trainerPower < 10) {
      return targetWatts;
    }
    if (now - this.lastErgUpdate < 1500) return clamp(targetWatts + this.ergAdjustment, 40, 2000);
    this.lastErgUpdate = now;
    const error = targetWatts - externalPower;
    this.ergAdjustment = clamp(this.ergAdjustment + error * 0.3, -80, 80);
    return clamp(targetWatts + this.ergAdjustment, 40, 2000);
  }

  /** Pendiente corregida para el modo simulación/ruta. */
  updateSimulation(
    baseGrade: number,
    trainerPower: number,
    externalPower: number | null,
    now = performance.now(),
  ): number {
    if (!this.enabled || externalPower === null || externalPower <= 0 || trainerPower < 30) {
      return baseGrade;
    }
    if (now - this.lastSimUpdate < 2000) return clamp(baseGrade + this.simAdjustment, -12, 20);
    this.lastSimUpdate = now;
    const ratio = externalPower / trainerPower;
    const targetAdjust = clamp((1 - ratio) * 3, -2, 2);
    this.simAdjustment = lerp(this.simAdjustment, targetAdjust, 0.25);
    return clamp(baseGrade + this.simAdjustment, -12, 20);
  }

  get adjustments(): { erg: number; sim: number } {
    return { erg: Math.round(this.ergAdjustment), sim: Math.round(this.simAdjustment * 100) / 100 };
  }
}

export const powerMatch = new PowerMatch();
