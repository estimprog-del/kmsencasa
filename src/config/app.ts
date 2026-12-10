export const APP = {
  name: 'KmsEnCasa',
  version: '1.0.0',
  developer: 'estimprog',
  email: 'estimprog@gmail.com',
  website: 'https://estimprog-del.github.io/web-personal/',
  portfolio: 'https://estimprog-del.github.io/web-personal/',
  medidasBiciPlus: 'https://estimprog-del.github.io/web-personal/medidas-bici.html',
  repository: 'https://github.com/estimprog-del/kmsencasa',
  storagePrefix: 'kmsencasa',
} as const;

export const DEFAULT_GEAR_CONFIG = {
  count: 24,
  chainring: 50,
  smallestCog: 11,
  largestCog: 34,
  wheelCircumference: 2.105,
} as const;

export const PHYSICS = {
  /** Densidad del aire kg/m3 (nivel del mar, 20 ºC). */
  airDensity: 1.225,
  /** Coeficiente aerodinámico por defecto (posición en el manillar). */
  defaultCdA: 0.32,
  /** Coeficiente de rodadura para asfalto. */
  defaultCrr: 0.005,
  /** Inercia efectiva del sistema ciclista+bici (kg). */
  gravity: 9.8067,
} as const;

export const SESSION = {
  tickMs: 250,
  sampleEverySec: 1,
  maxHrHistory: 600,
} as const;
