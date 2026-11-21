/**
 * Modelo de Dominio: Flash Stories (Historias Diarias)
 * Regla de negocio: Desbloqueadas exclusivamente si el estudiante ya publicó su momento del día.
 * Una vez desbloqueadas, permite publicaciones ilimitadas durante la vigencia de la ventana de 24 horas.
 */

export type StoryReactionType = 'flame' | 'bolt' | 'heart';

export const STORY_REACTION_META: Record<StoryReactionType, { label: string; emoji: string }> = {
  heart: { label: 'Me encanta', emoji: '❤️' },
  flame: { label: 'Fuego', emoji: '🔥' },
  bolt: { label: 'Energía', emoji: '⚡' },
};

export type StoryComment = {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  createdAt: number;
};

export type NewStoryComment = Omit<StoryComment, 'id' | 'createdAt'>;

export type Story = {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  mediaUri: string;
  createdAt: number;
  caption?: string;
  views: string[];
  reactions?: Record<string, StoryReactionType>;
  commentsCount?: number;
};

export type NewStory = Pick<Story, 'authorId' | 'authorName' | 'authorAvatar' | 'mediaUri' | 'caption'>;

/** Alterna o cambia la reacción de un usuario sobre una historia. */
export const toggleStoryReaction = (story: Story, uid: string, reaction: StoryReactionType): Story => {
  const current = story.reactions ?? {};
  const nextReactions: Record<string, StoryReactionType> = { ...current };
  if (nextReactions[uid] === reaction) {
    delete nextReactions[uid];
  } else {
    nextReactions[uid] = reaction;
  }
  return { ...story, reactions: nextReactions };
};

/** Resume cuántas reacciones hay por tipo en una historia. */
export const summarizeStoryReactions = (
  reactions?: Record<string, StoryReactionType>,
): { type: StoryReactionType; count: number }[] => {
  const counts: Record<StoryReactionType, number> = { heart: 0, flame: 0, bolt: 0 };
  if (reactions) {
    for (const reaction of Object.values(reactions)) {
      if (reaction in counts) counts[reaction] += 1;
    }
  }
  return (['heart', 'flame', 'bolt'] as StoryReactionType[])
    .filter((type) => counts[type] > 0)
    .map((type) => ({ type, count: counts[type] }));
};

/** Total de reacciones acumuladas en la historia. */
export const totalStoryReactions = (story: Pick<Story, 'reactions'>): number =>
  story.reactions ? Object.keys(story.reactions).length : 0;

export const STORY_TTL_MS = 24 * 60 * 60 * 1000;

/** Milisegundos restantes antes de que caduque la historia (24 h desde su publicación). */
export const storyTimeToExpire = (story: Pick<Story, 'createdAt'>, now = Date.now()): number =>
  Math.max(0, story.createdAt + STORY_TTL_MS - now);

export type UserStories = {
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  stories: Story[];
  hasUnseen: boolean;
  latestCreatedAt: number;
};

const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

export const isStoryActive = (story: Story, now = Date.now()): boolean => {
  return now - story.createdAt < TWENTY_FOUR_HOURS;
};

/** Filtra historias activas (<24h) ordenando la más reciente primero. */
export const filterActiveStories = (stories: Story[], now = Date.now()): Story[] => {
  return stories.filter((s) => isStoryActive(s, now)).sort((a, b) => b.createdAt - a.createdAt);
};

export const groupStoriesByAuthor = (stories: Story[], currentUid: string, now = Date.now()): UserStories[] => {
  const active = filterActiveStories(stories, now);
  const byAuthor = new Map<string, Story[]>();

  for (const s of active) {
    const list = byAuthor.get(s.authorId) ?? [];
    list.push(s);
    byAuthor.set(s.authorId, list);
  }

  const result: UserStories[] = [];
  for (const [authorId, authorStories] of byAuthor.entries()) {
    const newest = authorStories[0];
    const hasUnseen = authorStories.some((s) => !s.views.includes(currentUid));
    result.push({
      authorId,
      authorName: newest.authorName,
      authorAvatar: newest.authorAvatar,
      stories: authorStories,
      hasUnseen,
      latestCreatedAt: newest.createdAt,
    });
  }

  // Las historias no vistas van primero y, dentro de cada grupo, la más reciente aparece antes.
  return result.sort((a, b) => {
    if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
    return b.latestCreatedAt - a.latestCreatedAt;
  });
};
