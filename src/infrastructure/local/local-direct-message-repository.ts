import type { DirectConversation, DirectMessage } from '@/domain/direct-message';
import type { DirectMessageRepository, ErrorListener, KeyValueStore, Unsubscribe } from '@/domain/ports';

import { LocalChangeNotifier } from './local-change-notifier';

const CONVS_KEY = 'flashly.local.dm_conversations';
const msgsKey = (chatId: string) => `flashly.local.dm_messages.${chatId}`;

/** Repositorio local de mensajes directos persistido en AsyncStorage. */
export class LocalDirectMessageRepository implements DirectMessageRepository {
  private readonly changes = new LocalChangeNotifier();

  constructor(private readonly store: KeyValueStore) {}

  observeConversations(
    _uid: string,
    onChange: (conversations: DirectConversation[]) => void,
    onError: ErrorListener,
  ): Unsubscribe {
    return this.watch(() => this.store.get<DirectConversation[]>(CONVS_KEY, []), onChange, onError);
  }

  observeMessages(chatId: string, onChange: (messages: DirectMessage[]) => void, onError: ErrorListener): Unsubscribe {
    return this.watch(
      async () => {
        const all = await this.store.get<DirectMessage[]>(msgsKey(chatId), []);
        return all.slice(-150);
      },
      onChange,
      onError,
    );
  }

  async loadOlderMessages(
    chatId: string,
    beforeCreatedAt: number,
    pageSize = 80,
    beforeMessageId?: string,
  ): Promise<DirectMessage[]> {
    const all = await this.store.get<DirectMessage[]>(msgsKey(chatId), []);
    if (beforeMessageId) {
      const anchorIdx = all.findIndex((m) => m.id === beforeMessageId);
      if (anchorIdx >= 0) return all.slice(Math.max(0, anchorIdx - pageSize), anchorIdx);
    }
    return all.filter((m) => m.createdAt < beforeCreatedAt).slice(-pageSize);
  }

  async sendMessage(
    chatId: string,
    message: DirectMessage,
    peerMeta: { uid: string; name: string; avatar?: string; group?: string },
  ): Promise<void> {
    const msgs = await this.store.get<DirectMessage[]>(msgsKey(chatId), []);
    const exists = msgs.some((m) => m.id === message.id);
    const nextMsgs = exists ? msgs.map((m) => (m.id === message.id ? message : m)) : [...msgs, message];
    await this.store.set(msgsKey(chatId), nextMsgs);

    const convs = await this.store.get<DirectConversation[]>(CONVS_KEY, []);
    const existing = convs.find((c) => c.id === chatId);
    const updatedConv: DirectConversation = {
      id: chatId,
      peerId: peerMeta.uid,
      peerName: peerMeta.name,
      peerAvatar: peerMeta.avatar,
      peerGroup: peerMeta.group,
      lastMessage: message,
      unreadCount: 0,
      updatedAt: message.createdAt,
    };
    const nextConvs = existing
      ? [updatedConv, ...convs.filter((c) => c.id !== chatId)]
      : [updatedConv, ...convs];
    await this.store.set(CONVS_KEY, nextConvs);
    this.changes.notify();
  }

  async editMessage(chatId: string, messageId: string, text: string): Promise<void> {
    const msgs = await this.store.get<DirectMessage[]>(msgsKey(chatId), []);
    const nextMsgs = msgs.map((m) => (m.id === messageId ? { ...m, text: text.trim(), isEdited: true } : m));
    await this.store.set(msgsKey(chatId), nextMsgs);
    await this.syncConversationLastMessage(chatId, nextMsgs);
    this.changes.notify();
  }

  async deleteMessage(chatId: string, messageId: string): Promise<void> {
    const msgs = await this.store.get<DirectMessage[]>(msgsKey(chatId), []);
    const nextMsgs = msgs.filter((m) => m.id !== messageId);
    await this.store.set(msgsKey(chatId), nextMsgs);
    await this.syncConversationLastMessage(chatId, nextMsgs);
    this.changes.notify();
  }

  private async syncConversationLastMessage(chatId: string, msgs: DirectMessage[]): Promise<void> {
    const convs = await this.store.get<DirectConversation[]>(CONVS_KEY, []);
    if (!convs.some((c) => c.id === chatId)) return;
    const latest = msgs[msgs.length - 1];
    await this.store.set(
      CONVS_KEY,
      convs.map((c) => (c.id === chatId ? { ...c, lastMessage: latest } : c)),
    );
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
