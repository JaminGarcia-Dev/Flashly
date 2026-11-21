import { DomainError } from './domain-error';
import type { WindowPhase } from './flash-window';
import { shouldQuarantine } from './moderation';

/** Imagen local empaquetada (require) o remota ({ uri }). */
export type PhotoSource = number | { uri: string };

export const CAPTION_MAX = 80;
export const MOMENT_TTL_MS = 24 * 60 * 60 * 1000;

export type ReactionType = 'heart' | 'flame' | 'bolt' | 'cap';

export const REACTION_META: Record<ReactionType, { label: string; color: string }> = {
  heart: { label: 'Me encanta', color: '#FF2A55' },
  flame: { label: 'Qué fuego', color: '#FF3D00' },
  bolt: { label: 'Buena vibra', color: '#8A6100' },
  cap: { label: 'Orgullo UTSV', color: '#0066FF' },
};

export type MomentComment = {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  text: string;
  createdAt: number;
};

export type NewMomentComment = Pick<MomentComment, 'authorId' | 'authorName' | 'authorPhoto' | 'text'>;

/** Resume cuántas reacciones hay de cada tipo en un momento. */
export const summarizeReactions = (
  reactions: Record<string, ReactionType> | undefined,
  likes: string[],
): { type: ReactionType; count: number }[] => {
  const counts: Record<ReactionType, number> = { heart: 0, flame: 0, bolt: 0, cap: 0 };
  const mapped = reactions ?? {};
  for (const uid of Object.keys(mapped)) {
    const type = mapped[uid];
    if (type in counts) counts[type] += 1;
  }
  // Compatibilidad con likes antiguos sin tipo explícito
  for (const uid of likes) {
    if (!mapped[uid]) counts.heart += 1;
  }
  return (['heart', 'flame', 'bolt', 'cap'] as ReactionType[])
    .map((type) => ({ type, count: counts[type] }))
    .filter((entry) => entry.count > 0);
};

/** Un "momento": la publicación diaria de un estudiante, con foto trasera y frontal. */
export type Moment = {
  id: string;
  authorId: string;
  authorName: string;
  authorGroup?: string;
  avatar?: PhotoSource;
  back: PhotoSource;
  front: PhotoSource;
  caption: string;
  location?: string;
  createdAt: number;
  late: boolean;
  likes: string[];
  reactions?: Record<string, ReactionType>;
  reports?: string[];
  quarantined?: boolean;
};

export type NewMoment = {
  id: string;
  day: string;
  authorId: string;
  authorName: string;
  authorGroup: string;
  authorPhoto?: string;
  backUrl: string;
  frontUrl: string;
  caption: string;
  location?: string;
  late: boolean;
};

/** Un momento por estudiante por día: el id siempre es dia_usuario. */
export const momentId = (day: string, uid: string): string => `${day}_${uid}`;

export const sanitizeCaption = (caption: string): string => caption.trim().replace(/\s+/g, ' ').slice(0, CAPTION_MAX);

/** Se puede publicar en cualquier momento del día mientras no hayas publicado ya hoy. */
export const assertCanPublish = (_phase: WindowPhase, alreadyPublished: boolean): void => {
  if (alreadyPublished) throw new DomainError('Ya publicaste tu momento de hoy.', 'already-published');
};

/** Publicar después de los 2 minutos está permitido, pero se marca como tarde. */
export const isLate = (phase: WindowPhase): boolean => phase === 'closed';

export const toggleLike = (moment: Moment, uid: string, reaction: ReactionType = 'heart'): Moment => {
  const currentReactions = { ...(moment.reactions ?? {}) };
  const hasReacted = moment.likes.includes(uid);
  const sameReaction = currentReactions[uid] === reaction;

  if (hasReacted && sameReaction) {
    // Quitar reacción
    delete currentReactions[uid];
    return {
      ...moment,
      likes: moment.likes.filter((id) => id !== uid),
      reactions: currentReactions,
    };
  }

  // Agregar o cambiar reacción
  currentReactions[uid] = reaction;
  return {
    ...moment,
    likes: hasReacted ? moment.likes : [...moment.likes, uid],
    reactions: currentReactions,
  };
};

/** Milisegundos que le quedan al momento antes de borrarse (24 h después de publicarse). */
export const timeToExpire = (moment: Pick<Moment, 'createdAt'>, now: number): number =>
  Math.max(0, moment.createdAt + MOMENT_TTL_MS - now);

/** Filtro del feed: todos o solo las personas que sigues (sin incluir tu propia cuenta en "Siguiendo", excluye cuarentena). */
export const filterFeed = (moments: Moment[], mode: 'all' | 'following', following: string[], uid: string): Moment[] => {
  const safe = moments.filter((m) => {
    if (m.authorId === uid) return true;
    if (m.quarantined || shouldQuarantine(m.reports?.length ?? 0)) return false;
    if (m.reports?.includes(uid)) return false;
    return true;
  });
  return mode === 'all' ? safe : safe.filter((m) => m.authorId !== uid && following.includes(m.authorId));
};
