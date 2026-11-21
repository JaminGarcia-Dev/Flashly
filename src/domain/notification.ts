import type { UtsvCareer } from './academic-support';

export type NotificationKind =
  | 'story_reaction'
  | 'story_comment'
  | 'moment_reaction'
  | 'moment_comment'
  | 'academic_post'
  | 'announcement';

/** Preferencias por canal y privacidad de vista previa en alertas locales y push remotas. */
export type NotificationPrefs = {
  /** Alertas de mensajes directos 1 a 1. */
  dms: boolean;
  /** Alertas del Chat Global del campus. */
  campusChat: boolean;
  /** Alertas de Apoyo Escolar, eventos, reacciones y anuncios. */
  community: boolean;
  /** Oculta el texto real en banners de notificación para mayor privacidad. */
  hidePreview: boolean;
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  dms: true,
  campusChat: true,
  community: true,
  hidePreview: false,
};

/** Notificación persistente del campus y de interacciones sobre contenido del usuario. */
export type AppNotification = {
  id: string;
  kind: NotificationKind;
  /** Destinatario específico para interacciones 1 a 1; vacío o 'all' para avisos del campus/carrera. */
  recipientId?: string;
  /** Carrera asociada cuando kind === 'academic_post'. */
  career?: UtsvCareer;
  actorId: string;
  actorName: string;
  actorAvatar?: string;
  title: string;
  body: string;
  targetId?: string;
  targetRoute?: string;
  reaction?: string;
  createdAt: number;
};

export type NewAppNotification = Omit<AppNotification, 'id' | 'createdAt'>;

/** Determina si una notificación debe mostrarse y alertar al estudiante actual. */
export const isNotificationForStudent = (
  item: AppNotification,
  uid: string,
  studentCareer?: UtsvCareer,
): boolean => {
  if (!uid) return false;
  if (item.actorId === uid) return false;

  if (
    item.kind === 'story_reaction' ||
    item.kind === 'story_comment' ||
    item.kind === 'moment_reaction' ||
    item.kind === 'moment_comment'
  ) {
    return item.recipientId === uid;
  }

  if (item.kind === 'academic_post') {
    if (item.recipientId) {
      return item.recipientId === uid;
    }
    if (studentCareer && item.career) {
      return item.career === studentCareer;
    }
    return true;
  }

  return true;
};

/** Cuenta cuántas notificaciones llegaron después de la última vez que el usuario abrió Notificaciones. */
export const countUnreadNotifications = (items: AppNotification[], lastReadAt: number): number =>
  items.filter((item) => item.createdAt > lastReadAt).length;
