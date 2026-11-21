import {
  addDoc, collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, serverTimestamp, Timestamp, where, type Firestore,
} from 'firebase/firestore';

import { CHAT_TTL_MS, filterActiveChatMessages, sanitizeMessage, type ChatMessage, type NewChatMessage } from '@/domain/chat-message';
import type { ChatRepository, ErrorListener, Unsubscribe } from '@/domain/ports';

const COLLECTION = 'campusChat';

/**
 * Chat público del campus en tiempo real.
 * Los mensajes del chat global caducan automáticamente después de 24 horas.
 */
export class FirestoreChatRepository implements ChatRepository {
  constructor(private readonly db: Firestore) {}

  subscribe(onChange: (messages: ChatMessage[]) => void, onError: ErrorListener): Unsubscribe {
    const cutoff = Timestamp.fromMillis(Date.now() - CHAT_TTL_MS);
    const q = query(
      collection(this.db, COLLECTION),
      where('createdAt', '>=', cutoff),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) => {
        const now = Date.now();
        const mapped = snap.docs.map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          return {
            id: d.id,
            authorId: String(data.authorId ?? ''),
            authorName: String(data.authorName ?? ''),
            authorPhoto: typeof data.authorPhoto === 'string' && data.authorPhoto ? data.authorPhoto : undefined,
            text: String(data.text ?? ''),
            createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : now,
            pending: d.metadata.hasPendingWrites,
          };
        });
        onChange(filterActiveChatMessages(mapped, now));
      },
      onError,
    );
  }

  async send(message: NewChatMessage): Promise<void> {
    await addDoc(collection(this.db, COLLECTION), {
      authorId: message.authorId,
      authorName: message.authorName.slice(0, 60),
      authorPhoto: message.authorPhoto ?? null,
      text: sanitizeMessage(message.text),
      createdAt: serverTimestamp(),
    });
  }

  async remove(messageId: string): Promise<void> {
    await deleteDoc(doc(this.db, COLLECTION, messageId));
  }
}
