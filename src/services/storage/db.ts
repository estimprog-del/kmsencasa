import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AchievementState,
  GhostTrack,
  RouteData,
  SessionRecord,
  Workout,
} from '@/types';

interface KmsDB extends DBSchema {
  kv: {
    key: 'profile' | 'settings' | 'missedWorkout';
    value: unknown;
  };
  routes: { key: string; value: RouteData };
  workouts: { key: string; value: Workout };
  sessions: { key: string; value: SessionRecord; indexes: { 'by-date': number } };
  achievements: { key: string; value: AchievementState };
  ghosts: { key: string; value: GhostTrack };
}

let dbPromise: Promise<IDBPDatabase<KmsDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<KmsDB>> {
  if (!dbPromise) {
    dbPromise = openDB<KmsDB>('kmsencasa', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
        if (!db.objectStoreNames.contains('routes')) db.createObjectStore('routes', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('workouts')) db.createObjectStore('workouts', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('sessions')) {
          const store = db.createObjectStore('sessions', { keyPath: 'id' });
          store.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('achievements')) db.createObjectStore('achievements', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('ghosts')) db.createObjectStore('ghosts', { keyPath: 'routeId' });
      },
    }).catch(err => {
      // Permite reintentar si IndexedDB falló (modo privado, cuota, etc.).
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export async function kvGet<T>(key: 'profile' | 'settings'): Promise<T | undefined> {
  const db = await getDb();
  return (await db.get('kv', key)) as T | undefined;
}

export async function kvSet(key: 'profile' | 'settings', value: unknown): Promise<void> {
  const db = await getDb();
  await db.put('kv', value, key);
}

export async function getAllRoutes(): Promise<RouteData[]> {
  const db = await getDb();
  return db.getAll('routes');
}

export async function putRoute(route: RouteData): Promise<void> {
  const db = await getDb();
  await db.put('routes', route);
}

export async function deleteRoute(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('routes', id);
}

export async function getAllWorkouts(): Promise<Workout[]> {
  const db = await getDb();
  return db.getAll('workouts');
}

export async function putWorkout(workout: Workout): Promise<void> {
  const db = await getDb();
  await db.put('workouts', workout);
}

export async function deleteWorkout(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('workouts', id);
}

export async function getAllSessions(): Promise<SessionRecord[]> {
  const db = await getDb();
  const all = await db.getAll('sessions');
  return all.sort((a, b) => b.date - a.date);
}

export async function putSession(session: SessionRecord): Promise<void> {
  const db = await getDb();
  await db.put('sessions', session);
}

export async function deleteSession(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('sessions', id);
}

export async function getAllAchievements(): Promise<AchievementState[]> {
  const db = await getDb();
  return db.getAll('achievements');
}

export async function putAchievements(list: AchievementState[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('achievements', 'readwrite');
  await Promise.all([...list.map(a => tx.store.put(a)), tx.done]);
}

export async function getGhost(routeId: string): Promise<GhostTrack | undefined> {
  const db = await getDb();
  return db.get('ghosts', routeId);
}

export async function getAllGhosts(): Promise<GhostTrack[]> {
  const db = await getDb();
  return db.getAll('ghosts');
}

export async function putGhost(ghost: GhostTrack): Promise<void> {
  const db = await getDb();
  // Sólo guardamos el mejor tiempo histórico de cada ruta.
  const existing = await db.get('ghosts', ghost.routeId);
  if (existing && existing.duration <= ghost.duration) return;
  await db.put('ghosts', ghost);
}

export async function clearAllData(): Promise<void> {
  const db = await getDb();
  const stores = ['routes', 'workouts', 'sessions', 'achievements', 'ghosts'] as const;
  for (const store of stores) await db.clear(store);
  await db.delete('kv', 'profile');
  await db.delete('kv', 'settings');
}

/** Borra sólo la biblioteca (rutas, entrenos, historial, logros y fantasmas). */
export async function clearLibrary(): Promise<void> {
  const db = await getDb();
  const stores = ['routes', 'workouts', 'sessions', 'achievements', 'ghosts'] as const;
  for (const store of stores) await db.clear(store);
}
