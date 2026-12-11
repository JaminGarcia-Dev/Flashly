import { formatMessagePreview } from '@/domain/direct-message';
import { countUnread } from '@/domain/chat-message';
import { countUnreadNotifications } from '@/domain/notification';
import { services } from '@/infrastructure/container';

import { useAcademic } from './academic-store';
import { useChat } from './chat-store';
import { useDirectMessages } from './direct-messages-store';
import { useDirectory } from './directory-store';
import { useEvents } from './events-store';
import { useFeed } from './feed-store';
import { getActiveNotificationsSnapshot, useNotifications } from './notifications-store';
import { usePreferences } from './preferences-store';
import { useStories } from './stories-store';

const formatChatNotificationBody = (text: string): string => {
  if (text.startsWith('stamp:')) return '⚡ Envió un sello FlashStamp';
  if (text.startsWith('image:')) return '📷 Envió una foto';
  if (text.startsWith('audio:')) return '🎙️ Envió una nota de voz';
  return text;
};

/**
 * Conecta avisos locales del sistema (banner + sonido) y el badge numérico de la app
 * para chat global, mensajes directos, interacciones, carrera y anuncios.
 * Respeta usuarios bloqueados, preferencias por canal y la opción de ocultar vista previa.
 */
export const startLiveSystemAlerts = (uid: string): (() => void) => {
  const seenChatIds = new Set<string>();
  let chatBootstrapped = false;

  const stopChatWatch = useChat.subscribe((state) => {
    if (!state.loaded) return;
    if (!chatBootstrapped) {
      for (const m of state.messages) seenChatIds.add(m.id);
      chatBootstrapped = true;
      return;
    }
    const prefs = usePreferences.getState().notificationPrefs;
    const blocked = useDirectory.getState().blocked;
    for (const msg of state.messages) {
      if (seenChatIds.has(msg.id)) continue;
      seenChatIds.add(msg.id);
      if (!prefs.campusChat) continue;
      if (msg.authorId && msg.authorId !== uid && !blocked.includes(msg.authorId)) {
        void services.reminders
          .notifyNow(
            {
              title: `💬 Chat Global · ${msg.authorName}`,
              body: prefs.hidePreview ? 'Nuevo mensaje en el campus' : formatChatNotificationBody(msg.text),
            },
            { route: '/campus-chat' },
          )
          .catch(() => undefined);
      }
    }
  });

  const seenDmByChat = new Map<string, string>();
  let dmBootstrapped = false;

  const stopDmWatch = useDirectMessages.subscribe((state) => {
    if (!state.loaded) return;
    if (!dmBootstrapped) {
      for (const conv of state.conversations) {
        if (conv.lastMessage) {
          seenDmByChat.set(conv.id, `${conv.lastMessage.senderId}:${conv.lastMessage.createdAt}`);
        }
      }
      dmBootstrapped = true;
      return;
    }
    const prefs = usePreferences.getState().notificationPrefs;
    const blocked = useDirectory.getState().blocked;
    for (const conv of state.conversations) {
      const last = conv.lastMessage;
      if (!last) continue;
      const fingerprint = `${last.senderId}:${last.createdAt}`;
      if (seenDmByChat.get(conv.id) === fingerprint) continue;
      seenDmByChat.set(conv.id, fingerprint);
      if (!prefs.dms || blocked.includes(conv.peerId)) continue;
      if (last.senderId && last.senderId !== uid && state.activeChatId !== conv.id) {
        void services.reminders
          .notifyNow(
            {
              title: `✉️ ${conv.peerName}`,
              body: prefs.hidePreview ? 'Nuevo mensaje privado' : formatMessagePreview(last),
            },
            { route: '/messages', peerId: conv.peerId, peerName: conv.peerName },
          )
          .catch(() => undefined);
      }
    }
  });

  const seenNotifIds = new Set<string>();
  let notifsBootstrapped = false;

  const stopNotifsWatch = useNotifications.subscribe((state) => {
    if (!state.loaded) return;
    if (!notifsBootstrapped) {
      for (const item of state.items) seenNotifIds.add(item.id);
      notifsBootstrapped = true;
      return;
    }
    const prefs = usePreferences.getState().notificationPrefs;
    const blocked = useDirectory.getState().blocked;
    for (const item of state.items) {
      if (seenNotifIds.has(item.id)) continue;
      seenNotifIds.add(item.id);
      if (!prefs.community) continue;
      if (item.actorId !== uid && !blocked.includes(item.actorId)) {
        void services.reminders
          .notifyNow(
            {
              title: item.title,
              body: prefs.hidePreview ? 'Tienes una nueva actividad en Flashly' : item.body,
            },
            { route: item.targetRoute ?? '/notifications', targetId: item.targetId },
          )
          .catch(() => undefined);
      }
    }
  });

  const syncAppBadge = () => {
    const chat = useChat.getState();
    const dm = useDirectMessages.getState();
    const notifs = useNotifications.getState();
    const blocked = useDirectory.getState().blocked;
    const visibleChat = chat.messages.filter((m) => !blocked.includes(m.authorId));
    const visibleConvs = dm.conversations.filter((c) => !blocked.includes(c.peerId));
    const activeNotifs = getActiveNotificationsSnapshot();
    const unreadChat = countUnread(visibleChat, uid, chat.lastSeenAt);
    const unreadDms = visibleConvs.reduce((acc, c) => acc + (c.unreadCount > 0 ? 1 : 0), 0);
    const unreadNotifs = countUnreadNotifications(activeNotifs, notifs.lastReadAt, new Set(notifs.seenIds));
    void services.reminders.setBadgeCount?.(unreadChat + unreadDms + unreadNotifs).catch(() => undefined);
  };

  syncAppBadge();
  const stopBadgeChat = useChat.subscribe(syncAppBadge);
  const stopBadgeDm = useDirectMessages.subscribe(syncAppBadge);
  const stopBadgeNotifs = useNotifications.subscribe(syncAppBadge);
  const stopBadgeFeed = useFeed.subscribe(syncAppBadge);
  const stopBadgeStories = useStories.subscribe(syncAppBadge);
  const stopBadgeAcademic = useAcademic.subscribe(syncAppBadge);
  const stopBadgeEvents = useEvents.subscribe(syncAppBadge);

  return () => {
    stopChatWatch();
    stopDmWatch();
    stopNotifsWatch();
    stopBadgeChat();
    stopBadgeDm();
    stopBadgeNotifs();
    stopBadgeFeed();
    stopBadgeStories();
    stopBadgeAcademic();
    stopBadgeEvents();
  };
};
