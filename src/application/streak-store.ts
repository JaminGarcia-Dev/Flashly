import { create } from 'zustand';

import { mergePublishedDays, recentDayIds } from '@/domain/streak';
import { services } from '@/infrastructure/container';

type StreakState = {
  uid: string | null;
  days: string[];
  backfilledUid: string | null;
};

type StreakActions = {
  hydrate: (uid: string, studentDays?: string[]) => Promise<void>;
  recordDay: (uid: string, day: string, studentDays?: string[]) => Promise<void>;
  removeDay: (uid: string, day: string, studentDays?: string[]) => Promise<void>;
  reset: () => void;
};

const storageKey = (uid: string) => `flashly.publishedDays.${uid}`;
const backfilledKey = (uid: string) => `flashly.streakBackfilled.${uid}`;

const sameDays = (a: string[], b?: string[]): boolean => {
  if (!b || a.length !== b.length) return false;
  const sortedB = [...b].sort();
  return a.every((item, i) => item === sortedB[i]);
};

const persistDays = async (uid: string, nextDays: string[], studentDays?: string[]) => {
  await services.store.set(storageKey(uid), nextDays).catch(() => undefined);
  if (!sameDays(nextDays, studentDays)) {
    await services.auth.updateProfile({ publishedDays: nextDays }).catch(() => undefined);
  }
};

/**
 * Sincroniza el historial de días publicados para calcular la racha real del estudiante
 * combinando perfil remoto, caché local y recuperación única para cuentas migradas.
 */
export const useStreak = create<StreakState & StreakActions>()((set, get) => ({
  uid: null,
  days: [],
  backfilledUid: null,

  hydrate: async (uid, studentDays) => {
    const [localDays, alreadyBackfilled] = await Promise.all([
      services.store.get<string[]>(storageKey(uid), []).catch(() => []),
      services.store.get<boolean>(backfilledKey(uid), false).catch(() => false),
    ]);
    const hasKnownDays = Boolean((studentDays && studentDays.length > 0) || localDays.length > 0);
    const shouldBackfill = get().backfilledUid !== uid && !alreadyBackfilled && !hasKnownDays;
    const recovered =
      shouldBackfill && services.moments.getPublishedDays
        ? await services.moments.getPublishedDays(uid, recentDayIds(30)).catch(() => [])
        : [];
    const currentDays = get().uid === uid ? get().days : [];
    const merged = mergePublishedDays([currentDays, localDays, studentDays, recovered]);

    set({
      uid,
      days: merged,
      backfilledUid: uid,
    });
    if (shouldBackfill || !alreadyBackfilled) {
      await services.store.set(backfilledKey(uid), true).catch(() => undefined);
    }
    await persistDays(uid, merged, studentDays);
  },

  recordDay: async (uid, day, studentDays) => {
    const localDays = await services.store.get<string[]>(storageKey(uid), []).catch(() => []);
    const currentDays = get().uid === uid ? get().days : [];
    const merged = mergePublishedDays([currentDays, localDays, studentDays, [day]]);
    set({ uid, days: merged });
    await persistDays(uid, merged, studentDays);
  },

  removeDay: async (uid, day, studentDays) => {
    const localDays = await services.store.get<string[]>(storageKey(uid), []).catch(() => []);
    const currentDays = get().uid === uid ? get().days : [];
    const merged = mergePublishedDays([currentDays, localDays, studentDays]).filter((d) => d !== day);
    set({ uid, days: merged });
    await persistDays(uid, merged, studentDays);
  },

  reset: () => set({ uid: null, days: [], backfilledUid: null }),
}));
