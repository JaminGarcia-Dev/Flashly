import type { UtsvCareer } from '@/domain/academic-support';
import { isNotificationForStudent, type AppNotification, type NewAppNotification } from '@/domain/notification';
import type { ErrorListener, KeyValueStore, NotificationRepository, Unsubscribe } from '@/domain/ports';

import { LocalChangeNotifier } from './local-change-notifier';

const NOTIFS_KEY = 'flashly.local.notifications';

/** Repositorio local de notificaciones para el modo demostración sin conexión. */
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
          const visible = items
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
    const current = await this.store.get<AppNotification[]>(NOTIFS_KEY, []);
    const next: AppNotification = {
      ...notification,
      id: `nt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    };
    await this.store.set(NOTIFS_KEY, [next, ...current].slice(0, 120));
    this.changes.notify();
  }
}
