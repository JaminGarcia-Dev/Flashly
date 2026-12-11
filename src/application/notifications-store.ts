import { useMemo } from 'react';
import { create } from 'zustand';

import type { UtsvCareer } from '@/domain/academic-support';
import {
  countUnreadNotifications,
  filterActiveNotifications,
  type AppNotification,
  type NewAppNotification,
  type NotificationLifecycleContext,
} from '@/domain/notification';
import type { Unsubscribe } from '@/domain/ports';
import { services } from '@/infrastructure/container';

import { useAcademic } from './academic-store';
import { useDirectory } from './directory-store';
import { useEvents } from './events-store';
import { useFeed } from './feed-store';
import { PREFERENCES } from './preference-keys';
import { useStories } from './stories-store';
import { useNow } from './use-now';

type NotificationsState = {
  items: AppNotification[];
  loaded: boolean;
  lastReadAt: number;
  seenIds: string[];
  dismissedIds: string[];
};

type NotificationsActions = {
  start: (uid: string, career?: UtsvCareer) => Unsubscribe;
  notify: (notification: NewAppNotification) => Promise<void>;
  remove: (notificationId: string) => Promise<void>;
  dismissNotification: (notificationId: string) => Promise<void>;
  markNotificationSeen: (notificationId: string) => void;
  purgeByTarget: (targetId: string, recipientId?: string) => Promise<void>;
  markAllRead: (uid: string) => void;
};

const seenKey = (uid: string) => `${PREFERENCES.notificationsLastSeenPrefix}${uid}`;

export const buildNotificationLifecycleContext = (
  dismissedIds: readonly string[],
  now = Date.now(),
): NotificationLifecycleContext => {
  const feed = useFeed.getState();
  const stories = useStories.getState();
  const academic = useAcademic.getState();
  const events = useEvents.getState();

  const activeMomentIds = new Set(feed.moments.map((m) => m.id));
  if (feed.own) activeMomentIds.add(feed.own.id);

  return {
    now,
    momentsLoaded: feed.ownLoaded,
    activeMomentIds,
    storiesLoaded: stories.loaded,
    activeStoryIds: new Set(stories.stories.map((s) => s.id)),
    academicLoaded: academic.loaded,
    activeAcademicIds: new Set(academic.posts.map((p) => p.id)),
    eventsLoaded: events.loaded,
    activeEventIds: new Set(events.events.map((e) => e.id)),
    dismissedIds: new Set(dismissedIds),
  };
};

/** Lee la lista ya filtrada de notificaciones activas (máx 48 h y sin publicaciones eliminadas o caducadas). */
export const getActiveNotificationsSnapshot = (now = Date.now()): AppNotification[] => {
  const { items, dismissedIds } = useNotifications.getState();
  const blocked = useDirectory.getState().blocked;
  const ctx = buildNotificationLifecycleContext(dismissedIds, now);
  return filterActiveNotifications(
    items.filter((n) => !blocked.includes(n.actorId)),
    ctx,
  );
};

/** Centro de notificaciones persistentes: ciclo de vida inteligente (máx 48 h) y limpieza ante borrado/caducidad. */
export const useNotifications = create<NotificationsState & NotificationsActions>()((set, get) => ({
  items: [],
  loaded: false,
  lastReadAt: 0,
  seenIds: [],
  dismissedIds: [],

  start: (uid, career) => {
    let active = true;
    set({ items: [], loaded: false, seenIds: [], dismissedIds: [] });

    void services.store.get<number>(seenKey(uid), 0).then((saved) => {
      if (active) set({ lastReadAt: typeof saved === 'number' ? saved : 0 });
    });

    const stop = services.notifications.observeForUser(
      uid,
      career,
      (items) => {
        if (active) set({ items, loaded: true });
      },
      () => {
        if (active) set({ loaded: true });
      },
    );

    return () => {
      active = false;
      stop();
    };
  },

  notify: async (notification) => {
    if (!notification.actorId) return;
    if (notification.recipientId && notification.recipientId === notification.actorId) return;
    try {
      await services.notifications.create(notification);
    } catch {
      // No interrumpir la acción principal si falla el registro de notificación.
    }
  },

  remove: async (notificationId) => {
    set((state) => ({
      items: state.items.filter((item) => item.id !== notificationId),
      dismissedIds: state.dismissedIds.includes(notificationId) ? state.dismissedIds : [...state.dismissedIds, notificationId],
    }));
    await services.notifications.remove?.(notificationId).catch(() => undefined);
  },

  dismissNotification: async (notificationId) => {
    set((state) => ({
      items: state.items.filter((item) => item.id !== notificationId),
      dismissedIds: state.dismissedIds.includes(notificationId) ? state.dismissedIds : [...state.dismissedIds, notificationId],
    }));
    await services.notifications.remove?.(notificationId).catch(() => undefined);
  },

  markNotificationSeen: (notificationId) => {
    set((state) =>
      state.seenIds.includes(notificationId) ? state : { seenIds: [...state.seenIds, notificationId] },
    );
  },

  purgeByTarget: async (targetId, recipientId) => {
    if (!targetId) return;
    const matches = get().items.filter(
      (item) => item.targetId === targetId && (!recipientId || item.recipientId === recipientId),
    );
    if (matches.length === 0) return;
    set((state) => ({
      items: state.items.filter((item) => item.targetId !== targetId),
    }));
    await Promise.allSettled(
      matches.map((item) => services.notifications.remove?.(item.id)),
    );
  },

  markAllRead: (uid) => {
    if (!uid) return;
    const activeItems = getActiveNotificationsSnapshot();
    const newest = activeItems[0]?.createdAt ?? get().items[0]?.createdAt ?? 0;
    const lastReadAt = Math.max(Date.now(), newest);
    const seenIds = activeItems.map((i) => i.id);
    set({ lastReadAt, seenIds });
    void services.store.set(seenKey(uid), lastReadAt);
  },
}));

/** Notificaciones activas en tiempo real: omite caducadas (>24h/48h), huérfanas de contenido borrado y bloqueados. */
export const useActiveNotifications = (): AppNotification[] => {
  const items = useNotifications((s) => s.items);
  const dismissedIds = useNotifications((s) => s.dismissedIds);
  const blocked = useDirectory((s) => s.blocked);
  const ownLoaded = useFeed((s) => s.ownLoaded);
  const own = useFeed((s) => s.own);
  const moments = useFeed((s) => s.moments);
  const storiesLoaded = useStories((s) => s.loaded);
  const stories = useStories((s) => s.stories);
  const academicLoaded = useAcademic((s) => s.loaded);
  const academicPosts = useAcademic((s) => s.posts);
  const eventsLoaded = useEvents((s) => s.loaded);
  const events = useEvents((s) => s.events);
  const now = useNow(60_000);

  return useMemo(() => {
    const activeMomentIds = new Set(moments.map((m) => m.id));
    if (own) activeMomentIds.add(own.id);
    return filterActiveNotifications(
      items.filter((n) => !blocked.includes(n.actorId)),
      {
        now,
        momentsLoaded: ownLoaded,
        activeMomentIds,
        storiesLoaded,
        activeStoryIds: new Set(stories.map((s) => s.id)),
        academicLoaded,
        activeAcademicIds: new Set(academicPosts.map((p) => p.id)),
        eventsLoaded,
        activeEventIds: new Set(events.map((e) => e.id)),
        dismissedIds: new Set(dismissedIds),
      },
    );
  }, [academicLoaded, academicPosts, blocked, dismissedIds, events, eventsLoaded, items, moments, now, own, ownLoaded, stories, storiesLoaded]);
};

/** Cantidad de notificaciones activas y vigentes que aún no han sido vistas por el estudiante. */
export const useUnreadNotificationsCount = (): number => {
  const active = useActiveNotifications();
  const lastReadAt = useNotifications((s) => s.lastReadAt);
  const seenIds = useNotifications((s) => s.seenIds);

  return useMemo(
    () => countUnreadNotifications(active, lastReadAt, new Set(seenIds)),
    [active, lastReadAt, seenIds],
  );
};
