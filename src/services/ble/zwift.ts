import type { ButtonAction, ButtonMapping } from '@/types';

/** Acciones mapeables desde un mando BLE o el teclado. */
export const CONTROLLER_ACTIONS: Array<{ action: ButtonAction; label: string; icon: string; key: string }> = [
  { action: 'gear_up', label: 'Subir marcha', icon: '⬆️', key: '+' },
  { action: 'gear_down', label: 'Bajar marcha', icon: '⬇️', key: '-' },
  { action: 'pause_resume', label: 'Pausar / Reanudar', icon: '⏯️', key: 'Space' },
  { action: 'next_interval', label: 'Siguiente intervalo', icon: '⏭️', key: 'ArrowRight' },
  { action: 'change_view', label: 'Cambiar vista', icon: '🔄', key: 'V' },
  { action: 'toggle_erg', label: 'Activar / Desactivar ERG', icon: '🎯', key: 'E' },
  { action: 'power_up', label: '+10 W', icon: '➕', key: 'ArrowUp' },
  { action: 'power_down', label: '-10 W', icon: '➖', key: 'ArrowDown' },
  { action: 'lap', label: 'Lap / Vuelta', icon: '🏁', key: 'L' },
  { action: 'zoom_map', label: 'Zoom mapa', icon: '🔍', key: 'Z' },
];

export function actionLabel(action: ButtonAction): string {
  return CONTROLLER_ACTIONS.find(a => a.action === action)?.label ?? action;
}

/** Código estable a partir de los bytes de una notificación BLE. */
export function controllerCode(view: DataView): string {
  const bytes: string[] = [];
  for (let i = 0; i < Math.min(view.byteLength, 16); i++) {
    bytes.push(view.getUint8(i).toString(16).padStart(2, '0'));
  }
  return bytes.join('-');
}

export function isZwiftDevice(name?: string): boolean {
  if (!name) return false;
  return /zwift/i.test(name);
}

/** Busca el mapeo guardado para un código + dispositivo (o comodín '*'). */
export function matchButtonMapping(
  mappings: ButtonMapping[],
  deviceId: string,
  code: string,
): ButtonMapping | undefined {
  return (
    mappings.find(m => m.code === code && m.deviceId === deviceId) ??
    mappings.find(m => m.code === code && m.deviceId === '*') ??
    mappings.find(m => m.deviceId === '*' && m.label === code)
  );
}

/** Atajos de teclado equivalentes a las acciones del mando. */
export function actionFromKeyboard(event: KeyboardEvent): ButtonAction | null {
  const key = event.key;
  if (key === '+' || key === '=') return 'gear_up';
  if (key === '-' || key === '_') return 'gear_down';
  if (key === ' ') return 'pause_resume';
  if (key === 'ArrowRight') return 'next_interval';
  if (key === 'ArrowUp') return 'power_up';
  if (key === 'ArrowDown') return 'power_down';
  if (key.toLowerCase() === 'v') return 'change_view';
  if (key.toLowerCase() === 'e') return 'toggle_erg';
  if (key.toLowerCase() === 'l') return 'lap';
  if (key.toLowerCase() === 'z') return 'zoom_map';
  return null;
}
