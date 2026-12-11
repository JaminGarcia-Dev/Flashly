import {
  addDoc, arrayRemove, arrayUnion, collection, deleteDoc, doc, getDocs, increment, limit, onSnapshot, orderBy, query,
  serverTimestamp, Timestamp, updateDoc, type Firestore,
} from 'firebase/firestore';

import type {
  AcademicAudience, AcademicComment, AcademicPost, AcademicPostType, NewAcademicComment, NewAcademicPost, UtsvCareer,
} from '@/domain/academic-support';
import type { AcademicSupportRepository, ErrorListener, Unsubscribe } from '@/domain/ports';

const COLLECTION = 'academicPosts';

const millis = (value: unknown, fallback: number): number =>
  value instanceof Timestamp ? value.toMillis() : fallback;

/** Publicaciones y respuestas de Apoyo Escolar UTSV en Cloud Firestore. */
export class FirestoreAcademicRepository implements AcademicSupportRepository {
  constructor(private readonly db: Firestore) {}

  observePosts(onChange: (posts: AcademicPost[]) => void, onError: ErrorListener): Unsubscribe {
    const q = query(collection(this.db, COLLECTION), orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        onChange(
          snap.docs.map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              career: (data.career as UtsvCareer) ?? 'ti-software',
              type: (data.type as AcademicPostType) ?? 'duda',
              audience: typeof data.audience === 'string' ? (data.audience as AcademicAudience) : 'general',
              title: String(data.title ?? ''),
              description: String(data.description ?? ''),
              authorId: String(data.authorId ?? ''),
              authorName: String(data.authorName ?? ''),
              authorAvatar: typeof data.authorAvatar === 'string' && data.authorAvatar ? data.authorAvatar : undefined,
              authorGroup: typeof data.authorGroup === 'string' && data.authorGroup ? data.authorGroup : undefined,
              authorPronouns: typeof data.authorPronouns === 'string' && data.authorPronouns ? data.authorPronouns : undefined,
              createdAt: millis(data.createdAt, now),
              solved: Boolean(data.solved),
              helperId: typeof data.helperId === 'string' && data.helperId ? data.helperId : undefined,
              likes: Array.isArray(data.likes) ? (data.likes as string[]) : [],
              commentsCount: typeof data.commentsCount === 'number' ? data.commentsCount : 0,
            };
          }),
        );
      },
      onError,
    );
  }

  async createPost(post: NewAcademicPost): Promise<string> {
    const ref = await addDoc(collection(this.db, COLLECTION), {
      career: post.career,
      type: post.type,
      audience: post.audience ?? 'general',
      title: post.title.trim().slice(0, 120),
      description: post.description.trim().slice(0, 600),
      authorId: post.authorId,
      authorName: post.authorName.slice(0, 60),
      authorAvatar: post.authorAvatar ?? null,
      authorGroup: post.authorGroup ?? null,
      authorPronouns: post.authorPronouns ? post.authorPronouns.slice(0, 24) : null,
      solved: false,
      helperId: null,
      likes: [],
      commentsCount: 0,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  }

  async solvePost(postId: string, helperId?: string): Promise<void> {
    await updateDoc(doc(this.db, COLLECTION, postId), {
      solved: true,
      ...(helperId ? { helperId } : {}),
    });
  }

  async deletePost(postId: string): Promise<void> {
    const commentsSnap = await getDocs(collection(this.db, COLLECTION, postId, 'comments')).catch(() => null);
    if (commentsSnap) {
      await Promise.all(commentsSnap.docs.map((c) => deleteDoc(c.ref).catch(() => undefined)));
    }
    await deleteDoc(doc(this.db, COLLECTION, postId));
  }

  async toggleLike(postId: string, uid: string, liked: boolean): Promise<void> {
    await updateDoc(doc(this.db, COLLECTION, postId), {
      likes: liked ? arrayRemove(uid) : arrayUnion(uid),
    });
  }

  observeComments(postId: string, onChange: (comments: AcademicComment[]) => void, onError: ErrorListener): Unsubscribe {
    const q = query(collection(this.db, COLLECTION, postId, 'comments'), orderBy('createdAt', 'asc'), limit(100));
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
              isSolution: Boolean(data.isSolution),
            };
          }),
        );
      },
      onError,
    );
  }

  async addComment(postId: string, comment: NewAcademicComment): Promise<void> {
    await addDoc(collection(this.db, COLLECTION, postId, 'comments'), {
      authorId: comment.authorId,
      authorName: comment.authorName.slice(0, 60),
      authorAvatar: comment.authorAvatar ?? null,
      text: comment.text.trim().slice(0, 300),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(this.db, COLLECTION, postId), {
      commentsCount: increment(1),
    }).catch(() => undefined);
  }

  async deleteComment(postId: string, commentId: string): Promise<void> {
    await deleteDoc(doc(this.db, COLLECTION, postId, 'comments', commentId));
    await updateDoc(doc(this.db, COLLECTION, postId), {
      commentsCount: increment(-1),
    }).catch(() => undefined);
  }
}
