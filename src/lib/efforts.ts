/** Mejor esfuerzo medio para una ventana de tiempo (ventana móvil por tiempo). */
export function bestAveragePower(
  samples: Array<{ t: number; power: number }>,
  windowSec: number,
): { watts: number; startT: number; endT: number } | null {
  if (samples.length < 2 || windowSec <= 0) return null;
  let start = 0;
  let sum = 0;
  let best: { watts: number; startT: number; endT: number } | null = null;
  for (let end = 0; end < samples.length; end++) {
    sum += samples[end].power;
    while (start < end && samples[end].t - samples[start].t > windowSec) {
      sum -= samples[start].power;
      start++;
    }
    const span = samples[end].t - samples[start].t;
    if (span >= windowSec - 1.5) {
      const count = end - start + 1;
      const watts = sum / count;
      if (!best || watts > best.watts) {
        best = { watts: Math.round(watts), startT: samples[start].t, endT: samples[end].t };
      }
    }
  }
  return best;
}

/** Estimación clásica de FTP: 95% del mejor esfuerzo de 20 minutos. */
export function estimatedFtpFrom20Min(best20: number): number {
  return Math.round(best20 * 0.95);
}
