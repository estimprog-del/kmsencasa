import type { BackupPayload } from '@/types';
import { useProfileStore, DEFAULT_PROFILE } from '@/store/useProfileStore';
import { useSettingsStore, DEFAULT_SETTINGS } from '@/store/useSettingsStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import { evaluateAchievements } from '@/data/achievements';

/** Reúne todos los datos persistidos en el formato de backup cifrado. */
export function currentBackupPayload(): BackupPayload {
  const profile = useProfileStore.getState().profile;
  const settings = useSettingsStore.getState().settings;
  const library = useLibraryStore.getState();
  return {
    version: 1,
    exportedAt: Date.now(),
    app: 'KmsEnCasa',
    profile,
    settings,
    routes: library.routes,
    workouts: library.workouts,
    sessions: library.sessions,
    achievements: library.achievements,
    ghosts: library.ghosts,
  };
}

/** Restaura un backup (los datos ya vienen descifrados y validados). */
export async function applyBackupPayload(payload: BackupPayload): Promise<void> {
  const profile = payload.profile ?? DEFAULT_PROFILE;
  const settings = payload.settings ?? DEFAULT_SETTINGS;
  const sessions = Array.isArray(payload.sessions) ? payload.sessions : [];
  const achievements =
    Array.isArray(payload.achievements) && payload.achievements.length
      ? payload.achievements
      : evaluateAchievements(sessions);
  useProfileStore.getState().update({
    ...DEFAULT_PROFILE,
    ...profile,
    bike: { ...DEFAULT_PROFILE.bike, ...profile.bike },
  });
  useSettingsStore.getState().update({
    ...DEFAULT_SETTINGS,
    ...settings,
    gears: { ...DEFAULT_SETTINGS.gears, ...settings.gears },
    fan: { ...DEFAULT_SETTINGS.fan, ...settings.fan },
  });
  await useLibraryStore.getState().replaceAll({
    routes: Array.isArray(payload.routes) ? payload.routes : [],
    workouts: Array.isArray(payload.workouts) ? payload.workouts : [],
    sessions,
    achievements,
    ghosts: Array.isArray(payload.ghosts) ? payload.ghosts : [],
  });
}
