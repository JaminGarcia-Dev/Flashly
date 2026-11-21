import { useEffect, useState } from 'react';
import { create } from 'zustand';

import type { Classmate } from '@/domain/classmate';
import type { Unsubscribe } from '@/domain/ports';
import { services } from '@/infrastructure/container';
import { createResilientSubscription } from '@/infrastructure/resilient-subscribe';

import { PREFERENCES } from './preference-keys';

type DirectoryState = {
  people: Classmate[];
  following: string[];
  blocked: string[];
  followers: number;
  loaded: boolean;
};

type DirectoryActions = {
  start: (uid: string) => Unsubscribe;
  toggleFollow: (uid: string, targetId: string) => Promise<void>;
  toggleBlock: (uid: string, targetId: string) => Promise<boolean>;
};

/** Pasa la lista de "amigos" que antes vivía solo en el teléfono a "seguir" (sincronizado). */
const migrateLegacyFriends = async (uid: string, following: string[]) => {
  const legacy = await services.store.get<string[]>(PREFERENCES.legacyFriends, []);
  if (legacy.length === 0) return;
  await Promise.all(legacy.filter((id) => !following.includes(id)).map((id) => services.social.setFollowing(uid, id, true)));
  await services.store.remove(PREFERENCES.legacyFriends);
};

/** Personas del campus, seguimientos y bloqueos persistentes en tiempo real. */
export const useDirectory = create<DirectoryState & DirectoryActions>()((set, get) => ({
  people: [],
  following: [],
  blocked: [],
  followers: 0,
  loaded: false,

  start: (uid) => {
    let migrated = false;
    const localBlockedKey = `flashly.blocked.${uid}`;
    void services.store.get<string[]>(localBlockedKey, []).then((cached) => {
      if (cached.length > 0 && get().blocked.length === 0) set({ blocked: cached });
    });

    const stops = [
      createResilientSubscription(({ onHealthy, onError }) =>
        services.directory.observe(
          (people) => {
            onHealthy();
            set({ people, loaded: true });
          },
          () => onError(),
        ),
      ),
      services.social.observeFollowing(uid, (following) => {
        set({ following });
        if (migrated) return;
        migrated = true;
        migrateLegacyFriends(uid, following).catch(() => undefined);
      }),
      services.social.observeFollowers(uid, (followers) => set({ followers })),
      ...(services.social.observeBlocked
        ? [
            services.social.observeBlocked(uid, (blocked) => {
              set({ blocked });
              void services.store.set(localBlockedKey, blocked);
            }),
          ]
        : []),
    ];
    return () => stops.forEach((stop) => stop());
  },

  toggleFollow: async (uid, targetId) => {
    const follow = !get().following.includes(targetId);
    const previous = get().following;
    set({ following: follow ? [...previous, targetId] : previous.filter((id) => id !== targetId) });
    try {
      await services.social.setFollowing(uid, targetId, follow);
    } catch (error) {
      set({ following: previous });
      throw error;
    }
  },

  toggleBlock: async (uid, targetId) => {
    const nextBlocked = !get().blocked.includes(targetId);
    const prevBlocked = get().blocked;
    const updatedBlocked = nextBlocked
      ? [...new Set([...prevBlocked, targetId])]
      : prevBlocked.filter((id) => id !== targetId);
    set({ blocked: updatedBlocked });
    const localBlockedKey = `flashly.blocked.${uid}`;
    void services.store.set(localBlockedKey, updatedBlocked);

    try {
      await services.social.setBlocked?.(uid, targetId, nextBlocked);
      if (nextBlocked && get().following.includes(targetId)) {
        const prevFollowing = get().following;
        set({ following: prevFollowing.filter((id) => id !== targetId) });
        await services.social.setFollowing(uid, targetId, false).catch(() => undefined);
      }
      return nextBlocked;
    } catch (error) {
      set({ blocked: prevBlocked });
      void services.store.set(localBlockedKey, prevBlocked);
      throw error;
    }
  },
}));

/** Seguidores de otra persona, en vivo (para su ficha de perfil). */
export const useFollowerCount = (uid: string): number => {
  const [count, setCount] = useState(0);
  useEffect(() => services.social.observeFollowers(uid, setCount), [uid]);
  return count;
};
