import type { AchievementState, GhostTrack, LocalProfile, RiderProfile, SessionRecord, Workout } from '@/types';
import { getDb } from '@/services/storage/db';
import { ACTIVE_PROFILE_KEY, DEFAULT_PROFILE, PROFILE_COLORS } from '@/data/defaultProfile';

const LEGACY_PROFILE_ID = 'default';

/**
 * Migración v1 (un ciclista) → v2 (multi-perfil).
 * Es idempotente: crea el perfil por defecto si no existe, etiqueta los datos
 * antiguos con profileId y convierte logros/fantasmas a claves compuestas.
 */
export async function migrateToMultiProfile(): Promise<string> {
  const db = await getDb();
  let profiles = await db.getAll('profiles');
  let active = localStorage.getItem(ACTIVE_PROFILE_KEY) ?? '';

  if (!profiles.length) {
    const legacy = (await db.get('kv', 'profile')) as RiderProfile | undefined;
    const base = legacy ?? DEFAULT_PROFILE;
    const profile: LocalProfile = {
      ...DEFAULT_PROFILE,
      ...base,
      bike: { ...DEFAULT_PROFILE.bike, ...base.bike },
      id: LEGACY_PROFILE_ID,
      color: PROFILE_COLORS[0],
      createdAt: Date.now(),
    };
    await db.put('profiles', profile);
    profiles = [profile];
  }

  if (!active || !profiles.some(p => p.id === active)) {
    active = profiles[0].id;
  }
  localStorage.setItem(ACTIVE_PROFILE_KEY, active);

  const legacyId = profiles.some(p => p.id === LEGACY_PROFILE_ID) ? LEGACY_PROFILE_ID : active;

  // Sesiones
  const sessions = (await db.getAll('sessions')) as SessionRecord[];
  for (const session of sessions) {
    if (!session.profileId) await db.put('sessions', { ...session, profileId: legacyId });
  }

  // Entrenamientos propios (los oficiales son compartidos)
  const workouts = (await db.getAll('workouts')) as Workout[];
  for (const workout of workouts) {
    if (!workout.builtin && !workout.profileId) await db.put('workouts', { ...workout, profileId: legacyId });
  }

  // Logros: id compuesto "profileId:achievementId"
  const achievements = (await db.getAll('achievements')) as AchievementState[];
  for (const achievement of achievements) {
    if (achievement.profileId) continue;
    const baseId = achievement.achievementId ?? achievement.id;
    await db.delete('achievements', achievement.id);
    await db.put('achievements', {
      ...achievement,
      id: `${legacyId}:${baseId}`,
      achievementId: baseId,
      profileId: legacyId,
    });
  }

  // Fantasmas: routeId compuesto "profileId:routeId"
  const ghosts = (await db.getAll('ghosts')) as GhostTrack[];
  for (const ghost of ghosts) {
    if (ghost.profileId) continue;
    const realRouteId = ghost.realRouteId ?? ghost.routeId;
    await db.delete('ghosts', ghost.routeId);
    await db.put('ghosts', {
      ...ghost,
      routeId: `${legacyId}:${realRouteId}`,
      realRouteId,
      profileId: legacyId,
    });
  }

  return active;
}
