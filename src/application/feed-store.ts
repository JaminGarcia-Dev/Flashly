import { create } from 'zustand';

import { toggleLike, type Moment, type ReactionType } from '@/domain/moment';
import type { Unsubscribe } from '@/domain/ports';
import { services } from '@/infrastructure/container';
import { createResilientSubscription } from '@/infrastructure/resilient-subscribe';

import { useNotifications } from './notifications-store';
import { useSession } from './session-store';
import { useStreak } from './streak-store';

type FeedState = {
  day: string;
  /** Tu momento de hoy; null si aún no publicas. */
  own: Moment | null;
  ownLoaded: boolean;
  moments: Moment[];
  hiddenIds: string[];
  feedLoaded: boolean;
};

type FeedActions = {
  start: (uid: string, day: string, windowStart: number) => Unsubscribe;
  like: (moment: Moment, uid: string, reaction?: ReactionType) => Promise<void>;
  remove: (moment: Moment) => Promise<void>;
  report: (moment: Moment, uid: string) => Promise<void>;
};

/**
 * Feed del día en tiempo real, compartido por Hoy, Descubrir y las fichas de lugares y personas.
 * Escucha tu propio momento; en cuanto existe, se suscribe a los de todos ("si no publicas, no ves").
 */
export const useFeed = create<FeedState & FeedActions>()((set, get) => ({
  day: '',
  own: null,
  ownLoaded: false,
  moments: [],
  hiddenIds: [],
  feedLoaded: false,

  start: (uid, day, windowStart) => {
    const keepCurrent = get().day === day && get().own?.authorId === uid;
    if (!keepCurrent) {
      set({ day, own: null, ownLoaded: false, moments: [], hiddenIds: [], feedLoaded: false });
    }
    let stopDay: Unsubscribe | null = null;

    const openDaySubscription = () => {
      if (stopDay) return;
      stopDay = createResilientSubscription(({ onHealthy, onError }) =>
        services.moments.observeDay(
          day,
          windowStart,
          (moments) => {
            onHealthy();
            const hidden = new Set(get().hiddenIds);
            const current = get().moments;
            const merged = moments
              .filter((m) => !hidden.has(m.id))
              .map((m) => {
                const prev = current.find((p) => p.id === m.id);
                if (!m.reactions && prev?.reactions) {
                  return { ...m, reactions: prev.reactions };
                }
                return m;
              });
            set({ moments: merged, feedLoaded: true });
          },
          () => onError(),
        ),
      );
    };

    const stopOwn = createResilientSubscription(({ onHealthy, onError }) =>
      services.moments.observeOwn(
        day,
        uid,
        (own) => {
          onHealthy();
          set({ own, ownLoaded: true });
          if (own) {
            void useStreak.getState().recordDay(uid, day, useSession.getState().student?.publishedDays);
            openDaySubscription();
          } else if (stopDay) {
            stopDay();
            stopDay = null;
            set({ moments: [], feedLoaded: false });
          }
        },
        // Ante un corte de red transitorio en iOS PWA, no marcamos "Bloqueado" falso: reintentamos en automático.
        () => onError(),
      ),
    );

    return () => {
      stopOwn();
      stopDay?.();
      stopDay = null;
    };
  },

  like: async (moment, uid, reaction = 'heart') => {
    const flip = (m: Moment) => (m.id === moment.id ? toggleLike(m, uid, reaction) : m);
    const updated = flip(moment);
    const nextReaction = updated.reactions?.[uid];
    set((state) => ({ moments: state.moments.map(flip), own: state.own ? flip(state.own) : null }));
    try {
      await services.moments.toggleLike(moment, uid, reaction);
      if (nextReaction && moment.authorId !== uid) {
        const actor = useSession.getState().student;
        if (actor) {
          void useNotifications.getState().notify({
            kind: 'moment_reaction',
            recipientId: moment.authorId,
            actorId: actor.uid,
            actorName: actor.name,
            actorAvatar: actor.photoUrl,
            title: `${actor.name} reaccionó a tu momento`,
            body: 'Tu publicación diaria recibió una nueva reacción.',
            targetId: moment.id,
            targetRoute: '/(tabs)/today',
            reaction: nextReaction,
          });
        }
      }
    } catch {
      // Revertir optimismo si el servidor rechazó totalmente la acción
      set((state) => ({ moments: state.moments.map(flip), own: state.own ? flip(state.own) : null }));
    }
  },

  remove: async (moment) => {
    const removedOwn = get().own?.id === moment.id;
    set((state) => ({
      moments: state.moments.filter((m) => m.id !== moment.id),
      own: removedOwn ? null : state.own,
    }));
    await services.moments.delete(moment.id);
    void useNotifications.getState().purgeByTarget(moment.id);
    const extractUri = (source: Moment['back'] | undefined): string | null =>
      source && typeof source === 'object' && 'uri' in source && typeof source.uri === 'string' && source.uri.startsWith('https://')
        ? source.uri
        : null;
    const urls = [extractUri(moment.back), extractUri(moment.front)].filter((u): u is string => u !== null);
    if (urls.length > 0) {
      void Promise.allSettled(urls.map((u) => services.photos.deleteByUrl?.(u)));
    }
    if (removedOwn) {
      const day = moment.id.split('_')[0];
      const student = useSession.getState().student;
      if (student && day) {
        void useStreak.getState().removeDay(student.uid, day, student.publishedDays);
      }
    }
  },

  report: async (moment, uid) => {
    set((state) => ({
      hiddenIds: state.hiddenIds.includes(moment.id) ? state.hiddenIds : [...state.hiddenIds, moment.id],
      moments: state.moments.filter((m) => m.id !== moment.id),
    }));
    await services.reports.report({ kind: 'moment', targetId: moment.id, authorId: moment.authorId, reportedBy: uid });
  },
}));
