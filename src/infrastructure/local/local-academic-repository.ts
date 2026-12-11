import type { AcademicComment, AcademicPost, NewAcademicComment, NewAcademicPost } from '@/domain/academic-support';
import type { AcademicSupportRepository, ErrorListener, KeyValueStore, Unsubscribe } from '@/domain/ports';

import { LocalChangeNotifier } from './local-change-notifier';

const POSTS_KEY = 'flashly.local.academic_posts';
const commentsKey = (postId: string) => `flashly.local.academic_comments.${postId}`;

/** Repositorio local de Apoyo Escolar persistido en AsyncStorage. */
export class LocalAcademicRepository implements AcademicSupportRepository {
  private readonly changes = new LocalChangeNotifier();

  constructor(private readonly store: KeyValueStore) {}

  observePosts(onChange: (posts: AcademicPost[]) => void, onError: ErrorListener): Unsubscribe {
    return this.watch(() => this.store.get<AcademicPost[]>(POSTS_KEY, []), onChange, onError);
  }

  async createPost(post: NewAcademicPost): Promise<string> {
    const current = await this.store.get<AcademicPost[]>(POSTS_KEY, []);
    const next: AcademicPost = {
      id: `ap-${Date.now()}`,
      career: post.career,
      type: post.type,
      audience: post.audience ?? 'general',
      title: post.title.trim(),
      description: post.description.trim(),
      authorId: post.authorId,
      authorName: post.authorName,
      authorAvatar: post.authorAvatar,
      authorGroup: post.authorGroup,
      authorPronouns: post.authorPronouns,
      createdAt: Date.now(),
      solved: false,
      likes: [],
      commentsCount: 0,
    };
    await this.store.set(POSTS_KEY, [next, ...current]);
    this.changes.notify();
    return next.id;
  }

  async solvePost(postId: string, helperId?: string): Promise<void> {
    const current = await this.store.get<AcademicPost[]>(POSTS_KEY, []);
    await this.store.set(
      POSTS_KEY,
      current.map((p) => (p.id === postId ? { ...p, solved: true, ...(helperId ? { helperId } : {}) } : p)),
    );
    this.changes.notify();
  }

  async deletePost(postId: string): Promise<void> {
    const current = await this.store.get<AcademicPost[]>(POSTS_KEY, []);
    await this.store.set(POSTS_KEY, current.filter((p) => p.id !== postId));
    await this.store.set(commentsKey(postId), []);
    this.changes.notify();
  }

  async toggleLike(postId: string, uid: string, liked: boolean): Promise<void> {
    const current = await this.store.get<AcademicPost[]>(POSTS_KEY, []);
    const updated = current.map((p) => {
      if (p.id !== postId) return p;
      const likes = liked ? p.likes.filter((id) => id !== uid) : [...new Set([...p.likes, uid])];
      return { ...p, likes };
    });
    await this.store.set(POSTS_KEY, updated);
    this.changes.notify();
  }

  observeComments(postId: string, onChange: (comments: AcademicComment[]) => void, onError: ErrorListener): Unsubscribe {
    return this.watch(() => this.store.get<AcademicComment[]>(commentsKey(postId), []), onChange, onError);
  }

  async addComment(postId: string, comment: NewAcademicComment): Promise<void> {
    const list = await this.store.get<AcademicComment[]>(commentsKey(postId), []);
    list.push({
      id: `ac-${Date.now()}`,
      authorId: comment.authorId,
      authorName: comment.authorName,
      authorAvatar: comment.authorAvatar,
      text: comment.text.trim(),
      createdAt: Date.now(),
    });
    await this.store.set(commentsKey(postId), list);

    const posts = await this.store.get<AcademicPost[]>(POSTS_KEY, []);
    await this.store.set(
      POSTS_KEY,
      posts.map((p) => (p.id === postId ? { ...p, commentsCount: list.length } : p)),
    );
    this.changes.notify();
  }

  async deleteComment(postId: string, commentId: string): Promise<void> {
    const list = await this.store.get<AcademicComment[]>(commentsKey(postId), []);
    const nextList = list.filter((c) => c.id !== commentId);
    await this.store.set(commentsKey(postId), nextList);

    const posts = await this.store.get<AcademicPost[]>(POSTS_KEY, []);
    await this.store.set(
      POSTS_KEY,
      posts.map((p) => (p.id === postId ? { ...p, commentsCount: nextList.length } : p)),
    );
    this.changes.notify();
  }

  private watch<T>(read: () => Promise<T>, onChange: (value: T) => void, onError: ErrorListener): Unsubscribe {
    let active = true;
    const emit = () => {
      read()
        .then((val) => active && onChange(val))
        .catch((err: unknown) => active && onError(err instanceof Error ? err : new Error(String(err))));
    };
    emit();
    const stop = this.changes.subscribe(emit);
    return () => {
      active = false;
      stop();
    };
  }
}
