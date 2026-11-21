import type { ErrorListener, KeyValueStore, StoryRepository, Unsubscribe } from '@/domain/ports';
import {
  filterActiveStories,
  toggleStoryReaction,
  type NewStory,
  type NewStoryComment,
  type Story,
  type StoryComment,
  type StoryReactionType,
} from '@/domain/story';

import { LocalChangeNotifier } from './local-change-notifier';

const STORIES_KEY = 'flashly.local.stories';
const commentsKey = (storyId: string) => `flashly.local.story_comments.${storyId}`;

/** Repositorio local de historias de 24 horas persistido en AsyncStorage. */
export class LocalStoryRepository implements StoryRepository {
  private readonly changes = new LocalChangeNotifier();

  constructor(private readonly store: KeyValueStore) {}

  observeActive(onChange: (stories: Story[]) => void, onError: ErrorListener): Unsubscribe {
    let active = true;
    const emit = () => {
      this.load()
        .then((items) => active && onChange(items))
        .catch((err: unknown) => active && onError(err instanceof Error ? err : new Error(String(err))));
    };
    emit();
    const stop = this.changes.subscribe(emit);
    return () => {
      active = false;
      stop();
    };
  }

  async publish(story: NewStory): Promise<void> {
    const current = await this.load();
    const next: Story = {
      id: `st-${Date.now()}`,
      authorId: story.authorId,
      authorName: story.authorName,
      authorAvatar: story.authorAvatar,
      mediaUri: story.mediaUri,
      caption: story.caption,
      createdAt: Date.now(),
      views: [],
      reactions: {},
      commentsCount: 0,
    };
    await this.store.set(STORIES_KEY, [next, ...current]);
    this.changes.notify();
  }

  async markViewed(storyId: string, uid: string): Promise<void> {
    const current = await this.load();
    const updated = current.map((s) =>
      s.id === storyId && !s.views.includes(uid) ? { ...s, views: [...s.views, uid] } : s,
    );
    await this.store.set(STORIES_KEY, updated);
    this.changes.notify();
  }

  async toggleReaction(story: Story, uid: string, reaction: StoryReactionType): Promise<void> {
    const current = await this.load();
    const updated = current.map((s) => (s.id === story.id ? toggleStoryReaction(s, uid, reaction) : s));
    await this.store.set(STORIES_KEY, updated);
    this.changes.notify();
  }

  observeComments(storyId: string, onChange: (comments: StoryComment[]) => void, onError: ErrorListener): Unsubscribe {
    let active = true;
    const emit = () => {
      this.store
        .get<StoryComment[]>(commentsKey(storyId), [])
        .then((items) => active && onChange(items))
        .catch((err: unknown) => active && onError(err instanceof Error ? err : new Error(String(err))));
    };
    emit();
    const stop = this.changes.subscribe(emit);
    return () => {
      active = false;
      stop();
    };
  }

  async addComment(storyId: string, comment: NewStoryComment): Promise<void> {
    const list = await this.store.get<StoryComment[]>(commentsKey(storyId), []);
    const nextComment: StoryComment = {
      id: `sc-${Date.now()}`,
      authorId: comment.authorId,
      authorName: comment.authorName,
      authorAvatar: comment.authorAvatar,
      text: comment.text.trim(),
      createdAt: Date.now(),
    };
    const nextList = [...list, nextComment];
    await this.store.set(commentsKey(storyId), nextList);

    const current = await this.load();
    await this.store.set(
      STORIES_KEY,
      current.map((s) => (s.id === storyId ? { ...s, commentsCount: nextList.length } : s)),
    );
    this.changes.notify();
  }

  async deleteComment(storyId: string, commentId: string): Promise<void> {
    const list = await this.store.get<StoryComment[]>(commentsKey(storyId), []);
    const nextList = list.filter((c) => c.id !== commentId);
    await this.store.set(commentsKey(storyId), nextList);

    const current = await this.load();
    await this.store.set(
      STORIES_KEY,
      current.map((s) => (s.id === storyId ? { ...s, commentsCount: nextList.length } : s)),
    );
    this.changes.notify();
  }

  async delete(storyId: string): Promise<void> {
    const current = await this.load();
    await this.store.set(STORIES_KEY, current.filter((s) => s.id !== storyId));
    this.changes.notify();
  }

  private async load(): Promise<Story[]> {
    const raw = await this.store.get<Story[]>(STORIES_KEY, []);
    const active = filterActiveStories(raw, Date.now());
    if (active.length !== raw.length) {
      await this.store.set(STORIES_KEY, active);
    }
    return active;
  }
}
