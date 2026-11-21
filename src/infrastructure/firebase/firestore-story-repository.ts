import {
  addDoc, arrayUnion, collection, deleteDoc, deleteField, doc, getDocs, increment, limit, onSnapshot, orderBy, query,
  serverTimestamp, Timestamp, updateDoc, where, type Firestore,
} from 'firebase/firestore';

import type { ErrorListener, StoryRepository, Unsubscribe } from '@/domain/ports';
import {
  filterActiveStories,
  STORY_TTL_MS,
  type NewStory,
  type NewStoryComment,
  type Story,
  type StoryComment,
  type StoryReactionType,
} from '@/domain/story';

const COLLECTION = 'stories';

const millis = (value: unknown, fallback: number): number =>
  value instanceof Timestamp ? value.toMillis() : fallback;

/** Historias efímeras de 24 horas en Cloud Firestore. */
export class FirestoreStoryRepository implements StoryRepository {
  constructor(private readonly db: Firestore) {}

  observeActive(onChange: (stories: Story[]) => void, onError: ErrorListener): Unsubscribe {
    const cutoff = Timestamp.fromMillis(Date.now() - STORY_TTL_MS);
    const q = query(
      collection(this.db, COLLECTION),
      where('createdAt', '>=', cutoff),
      orderBy('createdAt', 'desc'),
      limit(150),
    );
    return onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        const items: Story[] = snap.docs.map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          return {
            id: d.id,
            authorId: String(data.authorId ?? ''),
            authorName: String(data.authorName ?? ''),
            authorAvatar: typeof data.authorAvatar === 'string' && data.authorAvatar ? data.authorAvatar : undefined,
            mediaUri: String(data.mediaUri ?? ''),
            caption: typeof data.caption === 'string' && data.caption ? data.caption : undefined,
            createdAt: millis(data.createdAt, now),
            views: Array.isArray(data.views) ? (data.views as string[]) : [],
            reactions:
              data.reactions && typeof data.reactions === 'object'
                ? (data.reactions as Record<string, StoryReactionType>)
                : undefined,
            commentsCount: typeof data.commentsCount === 'number' ? data.commentsCount : 0,
          };
        });
        onChange(filterActiveStories(items, now));
      },
      onError,
    );
  }

  async publish(story: NewStory): Promise<void> {
    await addDoc(collection(this.db, COLLECTION), {
      authorId: story.authorId,
      authorName: story.authorName.slice(0, 60),
      authorAvatar: story.authorAvatar ?? null,
      mediaUri: story.mediaUri,
      caption: story.caption?.trim().slice(0, 140) ?? null,
      views: [],
      reactions: {},
      commentsCount: 0,
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromMillis(Date.now() + STORY_TTL_MS),
    });
  }

  async markViewed(storyId: string, uid: string): Promise<void> {
    await updateDoc(doc(this.db, COLLECTION, storyId), {
      views: arrayUnion(uid),
    });
  }

  async toggleReaction(story: Story, uid: string, reaction: StoryReactionType): Promise<void> {
    const alreadySame = story.reactions?.[uid] === reaction;
    await updateDoc(doc(this.db, COLLECTION, storyIdSafe(story.id)), {
      [`reactions.${uid}`]: alreadySame ? deleteField() : reaction,
    });
  }

  observeComments(storyId: string, onChange: (comments: StoryComment[]) => void, onError: ErrorListener): Unsubscribe {
    const q = query(collection(this.db, COLLECTION, storyId, 'comments'), orderBy('createdAt', 'asc'), limit(120));
    return onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        onChange(
          snap.docs.map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              authorId: String(data.authorId ?? ''),
              authorName: String(data.authorName ?? ''),
              authorAvatar: typeof data.authorAvatar === 'string' && data.authorAvatar ? data.authorAvatar : undefined,
              text: String(data.text ?? ''),
              createdAt: millis(data.createdAt, now),
            };
          }),
        );
      },
      onError,
    );
  }

  async addComment(storyId: string, comment: NewStoryComment): Promise<void> {
    await addDoc(collection(this.db, COLLECTION, storyId, 'comments'), {
      authorId: comment.authorId,
      authorName: comment.authorName.slice(0, 60),
      authorAvatar: comment.authorAvatar ?? null,
      text: comment.text.trim().slice(0, 200),
      createdAt: serverTimestamp(),
    });
    await this.reconcileCommentsCount(storyId, 1);
  }

  async deleteComment(storyId: string, commentId: string): Promise<void> {
    await deleteDoc(doc(this.db, COLLECTION, storyId, 'comments', commentId));
    await this.reconcileCommentsCount(storyId, -1);
  }

  async syncCommentsCount(storyId: string, count: number): Promise<void> {
    await updateDoc(doc(this.db, COLLECTION, storyId), {
      commentsCount: Math.max(0, count),
    }).catch(() => undefined);
  }

  private async reconcileCommentsCount(storyId: string, fallbackDelta: 1 | -1): Promise<void> {
    try {
      const snap = await getDocs(collection(this.db, COLLECTION, storyId, 'comments'));
      await updateDoc(doc(this.db, COLLECTION, storyId), {
        commentsCount: snap.size,
      });
    } catch {
      await updateDoc(doc(this.db, COLLECTION, storyId), {
        commentsCount: increment(fallbackDelta),
      }).catch(() => undefined);
    }
  }

  async delete(storyId: string): Promise<void> {
    try {
      const commentsSnap = await getDocs(collection(this.db, COLLECTION, storyId, 'comments'));
      await Promise.allSettled(commentsSnap.docs.map((d) => deleteDoc(d.ref)));
    } catch {
      // Si algún comentario no puede borrarse, continuamos borrando la historia principal.
    }
    await deleteDoc(doc(this.db, COLLECTION, storyId));
  }
}

const storyIdSafe = (id: string) => id;
