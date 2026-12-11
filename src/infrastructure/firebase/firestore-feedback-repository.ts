import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';

import type {
  FeedbackCategory,
  FeedbackStatus,
  FeedbackSubmission,
  NewFeedbackSubmission,
} from '@/domain/feedback';
import type { ErrorListener, FeedbackRepository, Unsubscribe } from '@/domain/ports';

const COLLECTION = 'feedback';

const millis = (value: unknown, fallback: number): number =>
  value instanceof Timestamp ? value.toMillis() : fallback;

const toFeedback = (id: string, data: Record<string, unknown>, fallbackTime: number): FeedbackSubmission => ({
  id,
  category: (typeof data.category === 'string' ? data.category : 'suggestion') as FeedbackCategory,
  presetTopic: typeof data.presetTopic === 'string' && data.presetTopic ? data.presetTopic : undefined,
  message: String(data.message ?? ''),
  authorId: String(data.authorId ?? ''),
  authorName: String(data.authorName ?? ''),
  authorCareer: typeof data.authorCareer === 'string' && data.authorCareer ? data.authorCareer : undefined,
  authorSemester: typeof data.authorSemester === 'string' && data.authorSemester ? data.authorSemester : undefined,
  status: (typeof data.status === 'string' ? data.status : 'pending') as FeedbackStatus,
  createdAt: millis(data.createdAt, fallbackTime),
  adminReply: typeof data.adminReply === 'string' && data.adminReply ? data.adminReply : undefined,
  repliedBy: typeof data.repliedBy === 'string' && data.repliedBy ? data.repliedBy : undefined,
  repliedAt: data.repliedAt instanceof Timestamp ? data.repliedAt.toMillis() : undefined,
});

/** Buzón de quejas y sugerencias KISS en Cloud Firestore. */
export class FirestoreFeedbackRepository implements FeedbackRepository {
  constructor(private readonly db: Firestore) {}

  observeOwn(uid: string, onChange: (items: FeedbackSubmission[]) => void, onError: ErrorListener): Unsubscribe {
    if (!uid) {
      onChange([]);
      return () => undefined;
    }
    // Consulta con igualdad simple ordenada en cliente para no depender de índices compuestos extra.
    const q = query(collection(this.db, COLLECTION), where('authorId', '==', uid), limit(50));
    return onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        const items = snap.docs
          .map((d) => toFeedback(d.id, d.data({ serverTimestamps: 'estimate' }), now))
          .sort((a, b) => b.createdAt - a.createdAt);
        onChange(items);
      },
      onError,
    );
  }

  observeAll(onChange: (items: FeedbackSubmission[]) => void, onError: ErrorListener): Unsubscribe {
    const q = query(collection(this.db, COLLECTION), orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        onChange(snap.docs.map((d) => toFeedback(d.id, d.data({ serverTimestamps: 'estimate' }), now)));
      },
      onError,
    );
  }

  async submit(item: NewFeedbackSubmission): Promise<string> {
    const ref = await addDoc(collection(this.db, COLLECTION), {
      category: item.category,
      presetTopic: item.presetTopic?.trim().slice(0, 120) || null,
      message: item.message.trim().slice(0, 500),
      authorId: item.authorId,
      authorName: item.authorName.trim().slice(0, 60),
      authorCareer: item.authorCareer ?? null,
      authorSemester: item.authorSemester ?? null,
      status: 'pending',
      adminReply: null,
      repliedBy: null,
      repliedAt: null,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  }

  async reply(feedbackId: string, replyText: string, adminName: string, status: FeedbackStatus = 'replied'): Promise<void> {
    await updateDoc(doc(this.db, COLLECTION, feedbackId), {
      adminReply: replyText.trim().slice(0, 500),
      repliedBy: adminName.trim().slice(0, 60),
      repliedAt: serverTimestamp(),
      status,
    });
  }

  async remove(feedbackId: string): Promise<void> {
    await deleteDoc(doc(this.db, COLLECTION, feedbackId));
  }
}
