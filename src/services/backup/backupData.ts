import type {
  AchievementState,
  BackupPayload,
  GhostTrack,
  LocalProfile,
  SessionRecord,
  Workout,
} from '@/types';
import { useProfileStore } from '@/store/useProfileStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import {
  clearLibrary,
  clearProfiles,
  getAllAchievements,
  getAllGhosts,
  getAllProfiles,
  getAllRoutes,
  getAllSessions,
  getAllWorkouts,
  getDb,
  putAchievements,
  putGhost,
  putProfileRecord,
  putRoute,
  putSession,
  putWorkout,
} from '@/services/storage/db';
import { ACTIVE_PROFILE_KEY, DEFAULT_PROFILE, PROFILE_COLORS } from '@/data/defaultProfile';

export type BackupScope = 'profile' | 'device';

/** Reúne los datos persistidos en el formato de backup cifrado. */
export async function currentBackupPayload(scope: BackupScope = 'device'): Promise<BackupPayload> {
  const profileState = useProfileStore.getState();
  const activeId = profileState.activeProfileId;
  const settings = useSettingsStore.getState().settings;
  const [profiles, routes, workouts, sessions, achievements, ghosts] = await Promise.all([
    getAllProfiles(),
    getAllRoutes(),
    getAllWorkouts(),
    getAllSessions(),
    getAllAchievements(),
    getAllGhosts(),
  ]);
  const active = profiles.find(p => p.id === activeId) ?? profiles[0];
  const scopedProfiles = scope === 'device' ? profiles : profiles.filter(p => p.id === activeId);
  return {
    version: 1,
    exportedAt: Date.now(),
    app: 'KmsEnCasa',
    scope,
    profiles: scopedProfiles,
    activeProfileId: activeId,
    profile: active ?? DEFAULT_PROFILE,
    settings,
    routes,
    workouts: scope === 'device' ? workouts : workouts.filter(w => w.builtin || w.profileId === activeId),
    sessions: scope === 'device' ? sessions : sessions.filter(s => s.profileId === activeId),
    achievements: scope === 'device' ? achievements : achievements.filter(a => a.profileId === activeId),
    ghosts: scope === 'device' ? ghosts : ghosts.filter(g => g.profileId === activeId),
  };
}

function legacyProfile(payload: BackupPayload): LocalProfile {
  const base = payload.profile ?? DEFAULT_PROFILE;
  return {
    ...DEFAULT_PROFILE,
    ...base,
    bike: { ...DEFAULT_PROFILE.bike, ...base.bike },
    id: 'default',
    color: PROFILE_COLORS[0],
    createdAt: Date.now(),
  };
}

function normalizeAchievement(achievement: AchievementState, profileId: string): AchievementState {
  if (achievement.profileId) return achievement;
  const baseId = achievement.achievementId ?? achievement.id;
  return { ...achievement, id: `${profileId}:${baseId}`, achievementId: baseId, profileId };
}

function normalizeGhost(ghost: GhostTrack, profileId: string): GhostTrack {
  if (ghost.profileId) return ghost;
  const real = ghost.realRouteId ?? ghost.routeId;
  return { ...ghost, routeId: `${profileId}:${real}`, realRouteId: real, profileId };
}

function normalizeSession(session: SessionRecord, profileId: string): SessionRecord {
  return session.profileId ? session : { ...session, profileId };
}

function normalizeWorkout(workout: Workout, profileId: string): Workout {
  if (workout.builtin || workout.profileId) return workout;
  return { ...workout, profileId };
}

/** Restaura un backup completo del dispositivo o sólo del perfil incluido. */
export async function applyBackupPayload(payload: BackupPayload): Promise<{ scope: BackupScope; profiles: number }> {
  const scope: BackupScope = payload.scope ?? 'device';
  const profiles: LocalProfile[] = payload.profiles?.length ? payload.profiles : [legacyProfile(payload)];
  const activeId = profiles.some(p => p.id === payload.activeProfileId)
    ? (payload.activeProfileId as string)
    : profiles[0].id;

  if (scope === 'device') {
    await clearLibrary();
    await clearProfiles();
    for (const profile of profiles) await putProfileRecord(profile);
    for (const route of payload.routes ?? []) await putRoute(route);
    for (const workout of payload.workouts ?? []) await putWorkout(normalizeWorkout(workout, activeId));
    for (const session of payload.sessions ?? []) await putSession(normalizeSession(session, activeId));
    await putAchievements((payload.achievements ?? []).map(a => normalizeAchievement(a, activeId)));
    for (const ghost of payload.ghosts ?? []) await putGhost(normalizeGhost(ghost, activeId));
    if (payload.settings) useSettingsStore.getState().update(payload.settings);
    localStorage.setItem(ACTIVE_PROFILE_KEY, activeId);
    await useProfileStore.getState().reloadFromDb();
    await useLibraryStore.getState().reloadForActiveProfile();
    return { scope, profiles: profiles.length };
  }

  // Restauración de un único perfil: conserva los demás perfiles del dispositivo.
  const restored = profiles[0];
  await putProfileRecord(restored);
  for (const route of payload.routes ?? []) await putRoute(route);

  const db = await getDb();
  const existingWorkouts = await db.getAll('workouts');
  for (const workout of existingWorkouts) {
    if (!workout.builtin && workout.profileId === restored.id) await db.delete('workouts', workout.id);
  }
  for (const workout of payload.workouts ?? []) {
    await putWorkout(workout.builtin ? workout : normalizeWorkout(workout, restored.id));
  }

  const existingSessions = await db.getAll('sessions');
  for (const session of existingSessions) {
    if (session.profileId === restored.id) await db.delete('sessions', session.id);
  }
  for (const session of payload.sessions ?? []) await putSession(normalizeSession(session, restored.id));

  const existingAchievements = await db.getAll('achievements');
  for (const achievement of existingAchievements) {
    if (achievement.profileId === restored.id) await db.delete('achievements', achievement.id);
  }
  await putAchievements((payload.achievements ?? []).map(a => normalizeAchievement(a, restored.id)));

  const existingGhosts = await db.getAll('ghosts');
  for (const ghost of existingGhosts) {
    if (ghost.profileId === restored.id) await db.delete('ghosts', ghost.routeId);
  }
  for (const ghost of payload.ghosts ?? []) await putGhost(normalizeGhost(ghost, restored.id));

  localStorage.setItem(ACTIVE_PROFILE_KEY, restored.id);
  await useProfileStore.getState().reloadFromDb();
  await useLibraryStore.getState().reloadForActiveProfile();
  return { scope, profiles: 1 };
}
