import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query,
  serverTimestamp, setDoc, startAfter, Timestamp, updateDoc, where, writeBatch, type Firestore,
} from 'firebase/firestore';

import {
  matchesPersistedDirectMessage,
  type DirectConversation,
  type DirectMessage,
  type MediaType,
} from '@/domain/direct-message';
import type { DirectMessageRepository, ErrorListener, Unsubscribe } from '@/domain/ports';

const COLLECTION = 'directChats';

const millis = (value: unknown, fallback: number): number =>
  value instanceof Timestamp ? value.toMillis() : fallback;

const toMessage = (id: string, data: Record<string, unknown>, now: number): DirectMessage => ({
  id,
  senderId: String(data.senderId ?? ''),
  receiverId: String(data.receiverId ?? ''),
  text: typeof data.text === 'string' ? data.text : undefined,
  mediaType: (data.mediaType as MediaType) ?? 'text',
  mediaUrl: typeof data.mediaUrl === 'string' ? data.mediaUrl : undefined,
  mediaDurationSec: typeof data.mediaDurationSec === 'number' ? data.mediaDurationSec : undefined,
  fileName: typeof data.fileName === 'string' ? data.fileName : undefined,
  fileSizeMb: typeof data.fileSizeMb === 'number' ? data.fileSizeMb : undefined,
  createdAt: millis(data.createdAt, now),
  status: (data.status as DirectMessage['status']) ?? 'sent',
  isDeleted: Boolean(data.isDeleted),
  isEdited: Boolean(data.isEdited),
});

/** Mensajes directos 1 a 1 en tiempo real en Cloud Firestore. */
export class FirestoreDirectMessageRepository implements DirectMessageRepository {
  constructor(private readonly db: Firestore) {}

  observeConversations(
    uid: string,
    onChange: (conversations: DirectConversation[]) => void,
    onError: ErrorListener,
  ): Unsubscribe {
    const q = query(
      collection(this.db, COLLECTION),
      where('participants', 'array-contains', uid),
      orderBy('updatedAt', 'desc'),
      limit(60),
    );
    return onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        const convs: DirectConversation[] = snap.docs
          .map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            const participants = Array.isArray(data.participants) ? (data.participants as string[]) : [];
            const peerId = participants.find((p) => p !== uid) ?? uid;
            const peerMap = (data.peerMap && typeof data.peerMap === 'object' ? data.peerMap : {}) as Record<
              string,
              { name?: string; avatar?: string; group?: string }
            >;
            const peerInfo = peerMap[peerId] ?? {};
            const lastRaw = data.lastMessage as Record<string, unknown> | undefined;
            return {
              id: d.id,
              peerId,
              peerName: String(peerInfo.name ?? 'Compañero'),
              peerAvatar: typeof peerInfo.avatar === 'string' ? peerInfo.avatar : undefined,
              peerGroup: typeof peerInfo.group === 'string' ? peerInfo.group : undefined,
              lastMessage: lastRaw ? toMessage('last', lastRaw, now) : undefined,
              unreadCount: 0,
              updatedAt: millis(data.updatedAt, now),
            };
          })
          .sort((a, b) => b.updatedAt - a.updatedAt);
        onChange(convs);
      },
      onError,
    );
  }

  observeMessages(chatId: string, onChange: (messages: DirectMessage[]) => void, onError: ErrorListener): Unsubscribe {
    // Leemos los 150 mensajes más recientes (descendente) y los invertimos para mantener orden cronológico.
    const q = query(collection(this.db, COLLECTION, chatId, 'messages'), orderBy('createdAt', 'desc'), limit(150));
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) => {
        const now = Date.now();
        onChange(snap.docs.map((d) => toMessage(d.id, d.data({ serverTimestamps: 'estimate' }), now)).reverse());
      },
      onError,
    );
  }

  async loadOlderMessages(
    chatId: string,
    beforeCreatedAt: number,
    pageSize = 80,
    beforeMessageId?: string,
  ): Promise<DirectMessage[]> {
    const messagesRef = collection(this.db, COLLECTION, chatId, 'messages');
    let q;
    if (beforeMessageId) {
      const anchorSnap = await getDoc(doc(this.db, COLLECTION, chatId, 'messages', beforeMessageId)).catch(() => null);
      if (anchorSnap?.exists()) {
        q = query(messagesRef, orderBy('createdAt', 'desc'), startAfter(anchorSnap), limit(pageSize));
      }
    }
    if (!q) {
      q = query(
        messagesRef,
        where('createdAt', '<', Timestamp.fromMillis(beforeCreatedAt)),
        orderBy('createdAt', 'desc'),
        limit(pageSize),
      );
    }
    const snap = await getDocs(q);
    const now = Date.now();
    return snap.docs.map((d) => toMessage(d.id, d.data({ serverTimestamps: 'estimate' }), now)).reverse();
  }

  async sendMessage(
    chatId: string,
    message: DirectMessage,
    peerMeta: { uid: string; name: string; avatar?: string; group?: string },
    senderMeta: { uid: string; name: string; avatar?: string; group?: string },
  ): Promise<void> {
    const chatRef = doc(this.db, COLLECTION, chatId);
    const msgRef = doc(this.db, COLLECTION, chatId, 'messages', message.id);
    const participants = [senderMeta.uid, peerMeta.uid].sort();
    const peerMap = {
      [senderMeta.uid]: {
        name: senderMeta.name,
        avatar: senderMeta.avatar ?? null,
        group: senderMeta.group ?? null,
      },
      [peerMeta.uid]: {
        name: peerMeta.name,
        avatar: peerMeta.avatar ?? null,
        group: peerMeta.group ?? null,
      },
    };

    const payload = {
      senderId: message.senderId,
      receiverId: message.receiverId,
      text: message.text ?? null,
      mediaType: message.mediaType,
      mediaUrl: message.mediaUrl ?? null,
      mediaDurationSec: message.mediaDurationSec ?? null,
      fileName: message.fileName ?? null,
      fileSizeMb: message.fileSizeMb ?? null,
      status: 'sent',
      createdAt: serverTimestamp(),
    };

    const lastMessageSummary = {
      id: message.id,
      senderId: message.senderId,
      receiverId: message.receiverId,
      text: message.text ?? null,
      mediaType: message.mediaType,
      mediaDurationSec: message.mediaDurationSec ?? null,
      fileName: message.fileName ?? null,
      createdAt: serverTimestamp(),
    };

    // Si es una conversación nueva, creamos primero el documento padre sin lastMessage para que
    // las reglas actuales y el lote atómico posterior verifiquen pertenencia sin dejar resúmenes huérfanos.
    const existingChat = await getDoc(chatRef).catch(() => null);
    if (!existingChat?.exists()) {
      await setDoc(chatRef, { participants, peerMap, updatedAt: serverTimestamp() }, { merge: true });
    }

    const batch = writeBatch(this.db);
    batch.set(msgRef, payload);
    batch.set(
      chatRef,
      {
        participants,
        peerMap,
        lastMessage: lastMessageSummary,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    try {
      await batch.commit();
    } catch (error) {
      // Si el reintento ocurre tras una confirmación tardía, el doc ya existe y `set` choca con reglas de update.
      // Verificamos que exista con los datos esperados y reconciliamos el resumen como éxito idempotente.
      const existingMsg = await getDoc(msgRef).catch(() => null);
      if (existingMsg?.exists() && matchesPersistedDirectMessage(existingMsg.data(), message)) {
        await this.syncLatestSummary(chatId).catch(() => undefined);
        return;
      }
      throw error;
    }
  }

  async editMessage(chatId: string, messageId: string, text: string): Promise<void> {
    const trimmed = text.trim();
    await updateDoc(doc(this.db, COLLECTION, chatId, 'messages', messageId), {
      text: trimmed,
      isEdited: true,
    });
    await this.syncLatestSummary(chatId).catch(() => undefined);
  }

  async deleteMessage(chatId: string, messageId: string): Promise<void> {
    await deleteDoc(doc(this.db, COLLECTION, chatId, 'messages', messageId));
    await this.syncLatestSummary(chatId).catch(() => undefined);
  }

  private async syncLatestSummary(chatId: string): Promise<void> {
    const latestSnap = await getDocs(
      query(collection(this.db, COLLECTION, chatId, 'messages'), orderBy('createdAt', 'desc'), limit(1)),
    );
    const chatRef = doc(this.db, COLLECTION, chatId);
    if (latestSnap.empty) {
      await updateDoc(chatRef, { lastMessage: null });
      return;
    }
    const latest = latestSnap.docs[0];
    const d = latest.data();
    await updateDoc(chatRef, {
      lastMessage: {
        id: latest.id,
        senderId: d.senderId ?? '',
        receiverId: d.receiverId ?? '',
        text: d.text ?? null,
        mediaType: d.mediaType ?? 'text',
        mediaDurationSec: d.mediaDurationSec ?? null,
        fileName: d.fileName ?? null,
        isEdited: Boolean(d.isEdited),
        createdAt: d.createdAt ?? serverTimestamp(),
      },
    });
  }
}
