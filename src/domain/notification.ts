import type { UtsvCareer } from './academic-support';

export type NotificationKind =
  | 'story_reaction'
  | 'story_comment'
  | 'moment_reaction'
  | 'moment_comment'
  | 'academic_post'
  | 'announcement'
  | 'feedback_reply';

export const EPHEMERAL_CONTENT_TTL_MS = 24 * 60 * 60 * 1000;
export const NOTIFICATION_MAX_TTL_MS = 48 * 60 * 60 * 1000;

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
  /** Marca de expiración automática (24h para momentos/historias, máx 48h para avisos). */
  expiresAt?: number;
};

export type NewAppNotification = Omit<AppNotification, 'id' | 'createdAt'>;

export type NotificationLifecycleContext = {
  now?: number;
  momentsLoaded?: boolean;
  activeMomentIds?: ReadonlySet<string>;
  storiesLoaded?: boolean;
  activeStoryIds?: ReadonlySet<string>;
  academicLoaded?: boolean;
  activeAcademicIds?: ReadonlySet<string>;
  eventsLoaded?: boolean;
  activeEventIds?: ReadonlySet<string>;
  dismissedIds?: ReadonlySet<string>;
};

const isEphemeralKind = (kind: NotificationKind): boolean =>
  kind === 'moment_reaction' ||
  kind === 'moment_comment' ||
  kind === 'story_reaction' ||
  kind === 'story_comment';

/** Calcula cuándo debe eliminarse la notificación según tipo y tope máximo de 48 horas. */
export const computeNotificationExpiry = (
  kind: NotificationKind,
  createdAt: number,
  overrideExpiresAt?: number,
): number => {
  const ttl = isEphemeralKind(kind) ? EPHEMERAL_CONTENT_TTL_MS : NOTIFICATION_MAX_TTL_MS;
  const maxAllowed = createdAt + NOTIFICATION_MAX_TTL_MS;
  const base = createdAt + ttl;
  if (typeof overrideExpiresAt === 'number' && Number.isFinite(overrideExpiresAt)) {
    return Math.min(maxAllowed, Math.max(createdAt, overrideExpiresAt));
  }
  return Math.min(maxAllowed, base);
};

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
    item.kind === 'moment_comment' ||
    item.kind === 'feedback_reply'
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

/**
 * Valida si una notificación sigue viva:
 * - Nunca supera 48 h (o 24 h si es momento/historia).
 * - Desaparece al instante si la publicación, historia, evento o duda vinculada se borró o expiró.
 */
export const isNotificationActive = (
  item: AppNotification,
  ctx: NotificationLifecycleContext = {},
): boolean => {
  const now = ctx.now ?? Date.now();
  if (ctx.dismissedIds?.has(item.id)) return false;

  const effectiveExpiry = computeNotificationExpiry(item.kind, item.createdAt, item.expiresAt);
  if (now >= effectiveExpiry) return false;

  if (item.kind === 'moment_reaction' || item.kind === 'moment_comment') {
    if (ctx.momentsLoaded && item.targetId && !ctx.activeMomentIds?.has(item.targetId)) {
      return false;
    }
  } else if (item.kind === 'story_reaction' || item.kind === 'story_comment') {
    if (ctx.storiesLoaded && item.targetId && !ctx.activeStoryIds?.has(item.targetId)) {
      return false;
    }
  } else if (item.kind === 'academic_post') {
    if (!item.reaction && ctx.academicLoaded && item.targetId && !ctx.activeAcademicIds?.has(item.targetId)) {
      return false;
    }
  } else if (item.kind === 'announcement') {
    if (ctx.eventsLoaded && item.targetId && !ctx.activeEventIds?.has(item.targetId)) {
      return false;
    }
  }

  return true;
};

/** Filtra notificaciones activas (no caducadas ni huérfanas de contenido eliminado). */
export const filterActiveNotifications = (
  items: AppNotification[],
  ctx: NotificationLifecycleContext = {},
): AppNotification[] => items.filter((item) => isNotificationActive(item, ctx));

/** Cuenta únicamente las notificaciones activas que aún no han sido vistas por el usuario. */
export const countUnreadNotifications = (
  items: AppNotification[],
  lastReadAt: number,
  seenIds?: ReadonlySet<string>,
): number =>
  items.filter((item) => item.createdAt > lastReadAt && !seenIds?.has(item.id)).length;
