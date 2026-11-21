import { create } from 'zustand';

import type { UtsvCareer } from '@/domain/academic-support';
import { countUnreadNotifications, type AppNotification, type NewAppNotification } from '@/domain/notification';
import type { Unsubscribe } from '@/domain/ports';
import { services } from '@/infrastructure/container';

import { PREFERENCES } from './preference-keys';

type NotificationsState = {
  items: AppNotification[];
  loaded: boolean;
  lastReadAt: number;
};

type NotificationsActions = {
  start: (uid: string, career?: UtsvCareer) => Unsubscribe;
  notify: (notification: NewAppNotification) => Promise<void>;
  markAllRead: (uid: string) => void;
};

const seenKey = (uid: string) => `${PREFERENCES.notificationsLastSeenPrefix}${uid}`;

/** Centro de notificaciones persistentes: interacciones en historias/momentos, apoyo de carrera y anuncios. */
export const useNotifications = create<NotificationsState & NotificationsActions>()((set, get) => ({
  items: [],
  loaded: false,
  lastReadAt: 0,

  start: (uid, career) => {
    let active = true;
    set({ items: [], loaded: false });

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

  markAllRead: (uid) => {
    if (!uid) return;
    const newest = get().items[0]?.createdAt ?? 0;
    const lastReadAt = Math.max(Date.now(), newest);
    set({ lastReadAt });
    void services.store.set(seenKey(uid), lastReadAt);
  },
}));

/** Cantidad de notificaciones aún no vistas en la pantalla de Notificaciones. */
export const useUnreadNotificationsCount = (): number =>
  useNotifications((state) => countUnreadNotifications(state.items, state.lastReadAt));
