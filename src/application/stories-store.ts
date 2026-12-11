import { create } from 'zustand';

import type { Unsubscribe } from '@/domain/ports';
import {
  groupStoriesByAuthor,
  STORY_REACTION_META,
  toggleStoryReaction,
  type NewStory,
  type Story,
  type StoryReactionType,
  type UserStories,
} from '@/domain/story';
import { services } from '@/infrastructure/container';
import { createResilientSubscription } from '@/infrastructure/resilient-subscribe';

import { useNotifications } from './notifications-store';
import { useSession } from './session-store';

type StoriesState = {
  stories: Story[];
  loaded: boolean;
};

type StoriesActions = {
  start: () => Unsubscribe;
  publish: (input: Omit<NewStory, 'mediaUri'> & { localOrRemoteUri: string }) => Promise<void>;
  markViewed: (storyId: string, uid: string) => Promise<void>;
  react: (story: Story, uid: string, reaction: StoryReactionType) => Promise<void>;
  addComment: (story: Story, text: string) => Promise<void>;
  deleteComment: (storyId: string, commentId: string) => Promise<void>;
  remove: (storyId: string) => Promise<void>;
};

export const useStories = create<StoriesState & StoriesActions>()((set, get) => ({
  stories: [],
  loaded: false,

  start: () =>
    createResilientSubscription(({ onHealthy, onError }) =>
      services.stories.observeActive(
        (stories) => {
          onHealthy();
          set({ stories, loaded: true });
        },
        () => onError(),
      ),
    ),

  publish: async ({ localOrRemoteUri, ...rest }) => {
    const isRemote = localOrRemoteUri.startsWith('https://');
    const mediaUri = isRemote
      ? localOrRemoteUri
      : await services.photos.upload(localOrRemoteUri, {
          folder: `stories/${rest.authorId}`,
          name: `${Date.now()}`,
        });
    await services.stories.publish({ ...rest, mediaUri });
  },

  markViewed: async (storyId, uid) => {
    if (!uid) return;
    set((state) => ({
      stories: state.stories.map((s) =>
        s.id === storyId && !s.views.includes(uid) ? { ...s, views: [...s.views, uid] } : s,
      ),
    }));
    await services.stories.markViewed(storyId, uid).catch(() => undefined);
  },

  react: async (story, uid, reaction) => {
    if (!uid) return;
    const flip = (s: Story) => (s.id === story.id ? toggleStoryReaction(s, uid, reaction) : s);
    const updated = flip(story);
    const nextReaction = updated.reactions?.[uid];
    set((state) => ({ stories: state.stories.map(flip) }));
    try {
      await services.stories.toggleReaction(story, uid, reaction);
      if (nextReaction && story.authorId !== uid) {
        const actor = useSession.getState().student;
        if (actor) {
          void useNotifications.getState().notify({
            kind: 'story_reaction',
            recipientId: story.authorId,
            actorId: actor.uid,
            actorName: actor.name,
            actorAvatar: actor.photoUrl,
            title: `${actor.name} reaccionó a tu historia`,
            body: STORY_REACTION_META[nextReaction].label,
            targetId: story.id,
            targetRoute: '/(tabs)/today',
            reaction: nextReaction,
          });
        }
      }
    } catch {
      set((state) => ({ stories: state.stories.map(flip) }));
    }
  },

  addComment: async (story, text) => {
    const trimmed = text.trim();
    const actor = useSession.getState().student;
    if (!trimmed || !actor) return;
    await services.stories.addComment(story.id, {
      authorId: actor.uid,
      authorName: actor.name,
      authorAvatar: actor.photoUrl,
      text: trimmed,
    });
    set((state) => ({
      stories: state.stories.map((s) =>
        s.id === story.id ? { ...s, commentsCount: (s.commentsCount ?? 0) + 1 } : s,
      ),
    }));
    if (story.authorId !== actor.uid) {
      void useNotifications.getState().notify({
        kind: 'story_comment',
        recipientId: story.authorId,
        actorId: actor.uid,
        actorName: actor.name,
        actorAvatar: actor.photoUrl,
        title: `${actor.name} comentó tu historia`,
        body: trimmed,
        targetId: story.id,
        targetRoute: '/(tabs)/today',
      });
    }
  },

  deleteComment: async (storyId, commentId) => {
    await services.stories.deleteComment(storyId, commentId);
    set((state) => ({
      stories: state.stories.map((s) =>
        s.id === storyId ? { ...s, commentsCount: Math.max(0, (s.commentsCount ?? 1) - 1) } : s,
      ),
    }));
  },

  remove: async (storyId) => {
    const target = get().stories.find((s) => s.id === storyId);
    await services.stories.delete(storyId);
    void useNotifications.getState().purgeByTarget(storyId);
    set((state) => ({ stories: state.stories.filter((s) => s.id !== storyId) }));
    if (target?.mediaUri?.startsWith('https://')) {
      void services.photos.deleteByUrl?.(target.mediaUri)?.catch(() => undefined);
    }
  },
}));

/** Agrupa las historias activas (últimas 24 h) por autor, poniendo las propias al principio si existen. */
export const selectGroupedStories = (stories: Story[], uid: string): UserStories[] => {
  const grouped = groupStoriesByAuthor(stories, uid);
  const mineIdx = grouped.findIndex((g) => g.authorId === uid);
  if (mineIdx <= 0) return grouped;
  const mine = grouped[mineIdx];
  return [mine, ...grouped.slice(0, mineIdx), ...grouped.slice(mineIdx + 1)];
};
