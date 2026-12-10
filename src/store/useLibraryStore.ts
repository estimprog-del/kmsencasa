import { create } from 'zustand';
import type {
  AchievementState,
  GhostTrack,
  RouteData,
  SessionRecord,
  Workout,
} from '@/types';
import { createSampleRoutes } from '@/data/routes';
import { createBuiltInWorkouts } from '@/data/workouts';
import { evaluateAchievements } from '@/data/achievements';
import {
  clearLibrary,
  deleteRoute,
  deleteSession,
  deleteWorkout,
  getAllAchievements,
  getAllGhosts,
  getAllRoutes,
  getAllSessions,
  getAllWorkouts,
  getGhost,
  putAchievements,
  putGhost,
  putRoute,
  putSession,
  putWorkout,
} from '@/services/storage/db';

interface LibraryState {
  routes: RouteData[];
  workouts: Workout[];
  sessions: SessionRecord[];
  achievements: AchievementState[];
  ghosts: GhostTrack[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addRoute: (route: RouteData) => Promise<void>;
  removeRoute: (id: string) => Promise<void>;
  addWorkout: (workout: Workout) => Promise<void>;
  removeWorkout: (id: string) => Promise<void>;
  addSession: (session: SessionRecord) => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  saveGhost: (ghost: GhostTrack) => Promise<void>;
  ghostForRoute: (routeId: string) => GhostTrack | undefined;
  refreshAchievements: () => Promise<AchievementState[]>;
  replaceAll: (data: {
    routes: RouteData[];
    workouts: Workout[];
    sessions: SessionRecord[];
    achievements: AchievementState[];
    ghosts: GhostTrack[];
  }) => Promise<void>;
}

export const useLibraryStore = create<LibraryState>()((set, get) => ({
  routes: [],
  workouts: [],
  sessions: [],
  achievements: [],
  ghosts: [],
  hydrated: false,
  hydrate: async () => {
    if (get().hydrated) return;
    let routes = await getAllRoutes();
    if (!routes.length) {
      routes = createSampleRoutes();
      await Promise.all(routes.map(r => putRoute(r)));
    }
    let workouts = await getAllWorkouts();
    if (!workouts.length) {
      workouts = createBuiltInWorkouts();
      await Promise.all(workouts.map(w => putWorkout(w)));
    }
    const sessions = await getAllSessions();
    const achievements = evaluateAchievements(sessions, await getAllAchievements());
    await putAchievements(achievements);
    const ghosts = await getAllGhosts();
    set({
      routes: routes.sort((a, b) => a.name.localeCompare(b.name)),
      workouts: workouts.sort((a, b) => Number(!!b.builtin) - Number(!!a.builtin) || a.name.localeCompare(b.name)),
      sessions,
      achievements,
      ghosts,
      hydrated: true,
    });
  },
  addRoute: async route => {
    await putRoute(route);
    set({ routes: [...get().routes.filter(r => r.id !== route.id), route].sort((a, b) => a.name.localeCompare(b.name)) });
  },
  removeRoute: async id => {
    await deleteRoute(id);
    set({ routes: get().routes.filter(r => r.id !== id) });
  },
  addWorkout: async workout => {
    await putWorkout(workout);
    set({ workouts: [...get().workouts.filter(w => w.id !== workout.id), workout] });
  },
  removeWorkout: async id => {
    await deleteWorkout(id);
    set({ workouts: get().workouts.filter(w => w.id !== id) });
  },
  addSession: async session => {
    await putSession(session);
    const sessions = [session, ...get().sessions].sort((a, b) => b.date - a.date);
    const achievements = evaluateAchievements(sessions, get().achievements);
    await putAchievements(achievements);
    set({ sessions, achievements });
  },
  removeSession: async id => {
    await deleteSession(id);
    const sessions = get().sessions.filter(s => s.id !== id);
    set({ sessions });
  },
  saveGhost: async ghost => {
    await putGhost(ghost);
    const existing = get().ghosts.find(g => g.routeId === ghost.routeId);
    if (existing && existing.duration <= ghost.duration) return;
    set({ ghosts: [...get().ghosts.filter(g => g.routeId !== ghost.routeId), ghost] });
  },
  ghostForRoute: routeId => get().ghosts.find(g => g.routeId === routeId),
  refreshAchievements: async () => {
    const achievements = evaluateAchievements(get().sessions, get().achievements);
    await putAchievements(achievements);
    set({ achievements });
    return achievements;
  },
  replaceAll: async data => {
    // Restaurar un backup sustituye la biblioteca actual (no mezcla datos).
    await clearLibrary();
    for (const r of data.routes) await putRoute(r);
    for (const w of data.workouts) await putWorkout(w);
    for (const s of data.sessions) await putSession(s);
    for (const g of data.ghosts) await putGhost(g);
    await putAchievements(data.achievements);
    set({
      routes: data.routes,
      workouts: data.workouts,
      sessions: data.sessions,
      achievements: data.achievements,
      ghosts: data.ghosts,
    });
  },
}));

export { getGhost };
