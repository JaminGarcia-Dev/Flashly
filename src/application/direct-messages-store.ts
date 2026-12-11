import { create } from 'zustand';

import type { DirectConversation } from '@/domain/direct-message';
import type { Unsubscribe } from '@/domain/ports';
import { services } from '@/infrastructure/container';

import { PREFERENCES } from './preference-keys';

type LastSeenMap = Record<string, number> & { _baseline?: number };

type DirectMessagesState = {
  conversations: DirectConversation[];
  loaded: boolean;
  lastSeenMap: LastSeenMap;
  activeChatId: string | null;
};

type DirectMessagesActions = {
  start: (uid: string) => Unsubscribe;
  setActiveChatId: (chatId: string | null) => void;
  markChatSeen: (uid: string, chatId: string, newestTimestamp?: number) => void;
};

const dmSeenKey = (uid: string) => `${PREFERENCES.dmLastSeenPrefix}${uid}`;

export const isConversationUnread = (
  conv: DirectConversation,
  uid: string,
  lastSeenMap: LastSeenMap,
  activeChatId: string | null,
): boolean => {
  const last = conv.lastMessage;
  if (!last || !uid || last.isDeleted) return false;
  if (last.senderId === uid) return false;
  if (activeChatId && conv.id === activeChatId) return false;
  const seenAt = lastSeenMap[conv.id] ?? lastSeenMap._baseline ?? 0;
  return last.createdAt > seenAt;
};

const withUnreadCounts = (
  conversations: DirectConversation[],
  uid: string,
  lastSeenMap: LastSeenMap,
  activeChatId: string | null,
): DirectConversation[] =>
  conversations.map((conv) => ({
    ...conv,
    unreadCount: isConversationUnread(conv, uid, lastSeenMap, activeChatId) ? 1 : 0,
  }));

/** Suscripción global de DMs para mantener el contador de mensajes sin leer y las alertas del sistema al día. */
export const useDirectMessages = create<DirectMessagesState & DirectMessagesActions>()((set, get) => ({
  conversations: [],
  loaded: false,
  lastSeenMap: {},
  activeChatId: null,

  start: (uid) => {
    let active = true;
    let currentUid = uid;
    set({ conversations: [], loaded: false });

    void services.store.get<LastSeenMap | null>(dmSeenKey(uid), null).then((saved) => {
      if (!active) return;
      const map: LastSeenMap = saved ?? { _baseline: Date.now() };
      if (!saved) void services.store.set(dmSeenKey(uid), map);
      set((state) => ({
        lastSeenMap: map,
        conversations: withUnreadCounts(state.conversations, currentUid, map, state.activeChatId),
      }));
    });

    const stop = services.directMessages.observeConversations(
      uid,
      (list) => {
        if (!active) return;
        const { lastSeenMap, activeChatId } = get();
        set({
          conversations: withUnreadCounts(list, currentUid, lastSeenMap, activeChatId),
          loaded: true,
        });
      },
      () => {
        if (active) set({ loaded: true });
      },
    );

    return () => {
      active = false;
      currentUid = '';
      stop();
    };
  },

  setActiveChatId: (activeChatId) => set({ activeChatId }),

  markChatSeen: (uid, chatId, newestTimestamp = 0) => {
    if (!uid || !chatId) return;
    const seenAt = Math.max(Date.now(), newestTimestamp);
    const nextMap: LastSeenMap = { ...get().lastSeenMap, [chatId]: seenAt };
    set((state) => ({
      lastSeenMap: nextMap,
      conversations: withUnreadCounts(state.conversations, uid, nextMap, state.activeChatId),
    }));
    void services.store.set(dmSeenKey(uid), nextMap);
  },
}));

/** Total de conversaciones con mensajes directos sin leer. */
export const useUnreadDirectMessagesCount = (): number =>
  useDirectMessages((state) => state.conversations.reduce((sum, conv) => sum + (conv.unreadCount > 0 ? 1 : 0), 0));
