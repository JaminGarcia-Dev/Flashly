import type { UtsvCareer } from '@/domain/academic-support';
import {
  computeNotificationExpiry,
  isNotificationActive,
  isNotificationForStudent,
  type AppNotification,
  type NewAppNotification,
} from '@/domain/notification';
import type { ErrorListener, KeyValueStore, NotificationRepository, Unsubscribe } from '@/domain/ports';

import { LocalChangeNotifier } from './local-change-notifier';

const NOTIFS_KEY = 'flashly.local.notifications';

/** Repositorio local de notificaciones con limpieza automática a 24h / 48h máx. */
export class LocalNotificationRepository implements NotificationRepository {
  private readonly changes = new LocalChangeNotifier();

  constructor(private readonly store: KeyValueStore) {}

  observeForUser(
    uid: string,
    career: UtsvCareer | undefined,
    onChange: (notifications: AppNotification[]) => void,
    onError: ErrorListener,
  ): Unsubscribe {
    let active = true;
    const emit = () => {
      this.store
        .get<AppNotification[]>(NOTIFS_KEY, [])
        .then((items) => {
          if (!active) return;
          const now = Date.now();
          const alive = items.filter((item) => isNotificationActive(item, { now }));
          if (alive.length !== items.length) {
            void this.store.set(NOTIFS_KEY, alive);
          }
          const visible = alive
            .filter((item) => isNotificationForStudent(item, uid, career))
            .sort((a, b) => b.createdAt - a.createdAt);
          onChange(visible);
        })
        .catch((err: unknown) => active && onError(err instanceof Error ? err : new Error(String(err))));
    };
    emit();
    const stop = this.changes.subscribe(emit);
    return () => {
      active = false;
      stop();
    };
  }

  async create(notification: NewAppNotification): Promise<void> {
    const now = Date.now();
    const current = (await this.store.get<AppNotification[]>(NOTIFS_KEY, [])).filter((item) =>
      isNotificationActive(item, { now }),
    );
    const next: AppNotification = {
      ...notification,
      id: `nt-${now}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
      expiresAt: computeNotificationExpiry(notification.kind, now, notification.expiresAt),
    };
    await this.store.set(NOTIFS_KEY, [next, ...current].slice(0, 120));
    this.changes.notify();
  }

  async remove(notificationId: string): Promise<void> {
    const current = await this.store.get<AppNotification[]>(NOTIFS_KEY, []);
    await this.store.set(
      NOTIFS_KEY,
      current.filter((item) => item.id !== notificationId),
    );
    this.changes.notify();
  }
}
