import {
  addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp, Timestamp, where,
  type Firestore, type QueryDocumentSnapshot,
} from 'firebase/firestore';

import type { UtsvCareer } from '@/domain/academic-support';
import {
  isNotificationForStudent, type AppNotification, type NewAppNotification, type NotificationKind,
} from '@/domain/notification';
import type { ErrorListener, NotificationRepository, Unsubscribe } from '@/domain/ports';

const COLLECTION = 'notifications';

const millis = (value: unknown, fallback: number): number =>
  value instanceof Timestamp ? value.toMillis() : fallback;

const toAppNotification = (d: QueryDocumentSnapshot, now: number): AppNotification => {
  const data = d.data({ serverTimestamps: 'estimate' });
  return {
    id: d.id,
    kind: (data.kind as NotificationKind) ?? 'announcement',
    recipientId: typeof data.recipientId === 'string' && data.recipientId ? data.recipientId : undefined,
    career: typeof data.career === 'string' && data.career ? (data.career as UtsvCareer) : undefined,
    actorId: String(data.actorId ?? ''),
    actorName: String(data.actorName ?? ''),
    actorAvatar: typeof data.actorAvatar === 'string' && data.actorAvatar ? data.actorAvatar : undefined,
    title: String(data.title ?? ''),
    body: String(data.body ?? ''),
    targetId: typeof data.targetId === 'string' && data.targetId ? data.targetId : undefined,
    targetRoute: typeof data.targetRoute === 'string' && data.targetRoute ? data.targetRoute : undefined,
    reaction: typeof data.reaction === 'string' && data.reaction ? data.reaction : undefined,
    createdAt: millis(data.createdAt, now),
  };
};

/** Repositorio en tiempo real de notificaciones de interacciones, anuncios y carrera en Cloud Firestore. */
export class FirestoreNotificationRepository implements NotificationRepository {
  constructor(private readonly db: Firestore) {}

  observeForUser(
    uid: string,
    career: UtsvCareer | undefined,
    onChange: (notifications: AppNotification[]) => void,
    onError: ErrorListener,
  ): Unsubscribe {
    const directMap = new Map<string, AppNotification>();
    const broadcastMap = new Map<string, AppNotification>();

    const emit = () => {
      const merged = new Map<string, AppNotification>([...broadcastMap, ...directMap]);
      const items = [...merged.values()]
        .filter((item) => isNotificationForStudent(item, uid, career))
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 120);
      onChange(items);
    };

    const directQuery = query(
      collection(this.db, COLLECTION),
      where('recipientId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const broadcastQuery = query(
      collection(this.db, COLLECTION),
      where('recipientId', '==', null),
      orderBy('createdAt', 'desc'),
      limit(100),
    );

    const stopDirect = onSnapshot(
      directQuery,
      (snap) => {
        const now = Date.now();
        directMap.clear();
        for (const d of snap.docs) directMap.set(d.id, toAppNotification(d, now));
        emit();
      },
      onError,
    );

    const stopBroadcast = onSnapshot(
      broadcastQuery,
      (snap) => {
        const now = Date.now();
        broadcastMap.clear();
        for (const d of snap.docs) broadcastMap.set(d.id, toAppNotification(d, now));
        emit();
      },
      onError,
    );

    return () => {
      stopDirect();
      stopBroadcast();
    };
  }

  async create(notification: NewAppNotification): Promise<void> {
    await addDoc(collection(this.db, COLLECTION), {
      kind: notification.kind,
      recipientId: notification.recipientId ?? null,
      career: notification.career ?? null,
      actorId: notification.actorId,
      actorName: notification.actorName.slice(0, 60),
      actorAvatar: notification.actorAvatar ?? null,
      title: notification.title.slice(0, 120),
      body: notification.body.slice(0, 260),
      targetId: notification.targetId ?? null,
      targetRoute: notification.targetRoute ?? null,
      reaction: notification.reaction ?? null,
      createdAt: serverTimestamp(),
    });
  }
}
