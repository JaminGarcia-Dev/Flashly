import { useEffect, useMemo, useRef, useState } from 'react';

import { actionSheet } from '@/application/action-sheet-store';
import { useDirectory } from '@/application/directory-store';
import { useDirectMessages } from '@/application/direct-messages-store';
import { PREFERENCES } from '@/application/preference-keys';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import type { Classmate } from '@/domain/classmate';
import {
  directChatId,
  mergeDirectMessages,
  type DirectConversation,
  type DirectMessage,
  type MediaType,
} from '@/domain/direct-message';
import { type FlashStamp } from '@/domain/flash-stamp';
import { getEffectiveMaxUploadBytes, isProLegend } from '@/domain/membership';
import { services } from '@/infrastructure/container';

export { mergeDirectMessages };

export const createDirectMessageId = (): string =>
  `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

type SendMediaInput = {
  type: MediaType;
  uri: string;
  fileName?: string;
  mimeType?: string;
  fileSizeMb?: number;
  webFile?: Blob;
};

/**
 * Controlador de mensajería directa 1 a 1 (`A5`): separa estado, suscripciones en vivo,
 * entregas atómicas/reintentos, paginación con cursor y bloqueos de la vista `messages.tsx`.
 */
export const useDirectChat = (initialPeer?: { peerId?: string; peerName?: string }) => {
  const student = useSession((s) => s.student);
  const myUid = student?.uid ?? 'me';
  const following = useDirectory((s) => s.following);
  const blocked = useDirectory((s) => s.blocked);
  const people = useDirectory((s) => s.people);
  const toggleFollow = useDirectory((s) => s.toggleFollow);
  const toggleBlock = useDirectory((s) => s.toggleBlock);
  const conversations = useDirectMessages((s) => s.conversations);

  const [activeChat, setActiveChat] = useState<DirectConversation | null>(() => {
    if (initialPeer?.peerId && initialPeer?.peerName) {
      return {
        id: directChatId(myUid, initialPeer.peerId),
        peerId: initialPeer.peerId,
        peerName: initialPeer.peerName,
        peerGroup: 'UTSV',
        unreadCount: 0,
        updatedAt: Date.now(),
      };
    }
    return null;
  });

  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [pendingMessages, setPendingMessages] = useState<DirectMessage[]>([]);
  const [olderMessages, setOlderMessages] = useState<DirectMessage[]>([]);
  const [hasMoreOlder, setHasMoreOlder] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [chatInitialized, setChatInitialized] = useState(false);
  const [hiddenMessageIds, setHiddenMessageIds] = useState<string[]>([]);
  const [rejectedPeerIds, setRejectedPeerIds] = useState<string[]>([]);
  const [inputText, setInputText] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [pinnedMessageId, setPinnedMessageId] = useState<string | null>(null);
  const [editingMessage, setEditingMessage] = useState<DirectMessage | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<DirectMessage | null>(null);
  const [actionMenuVisible, setActionMenuVisible] = useState(false);

  const activePeerId = activeChat?.peerId;
  const activeChatId = activePeerId ? directChatId(myUid, activePeerId) : null;
  const activeContextRef = useRef<{ chatId: string | null; uid: string }>({ chatId: activeChatId, uid: myUid });
  useEffect(() => {
    activeContextRef.current = { chatId: activeChatId, uid: myUid };
  }, [activeChatId, myUid]);
  const isContextActive = (chatId: string, uid: string) =>
    activeContextRef.current.chatId === chatId && activeContextRef.current.uid === uid;

  const conversationExists = Boolean(
    activeChatId && (chatInitialized || conversations.some((conv) => conv.id === activeChatId)),
  );

  useEffect(() => {
    if (!activePeerId || !student?.uid) {
      useDirectMessages.getState().setActiveChatId(null);
      return;
    }
    const chatId = directChatId(student.uid, activePeerId);
    const newest = messages[messages.length - 1]?.createdAt ?? Date.now();
    useDirectMessages.getState().setActiveChatId(chatId);
    useDirectMessages.getState().markChatSeen(student.uid, chatId, newest);
    return () => {
      useDirectMessages.getState().setActiveChatId(null);
    };
  }, [activePeerId, student?.uid, messages]);

  useEffect(() => {
    if (!activeChatId || !conversationExists) return;
    return services.directMessages.observeMessages(
      activeChatId,
      (list) => {
        setMessages(list);
        const serverIds = new Set(list.map((m) => m.id));
        setPendingMessages((prev) => prev.filter((m) => !serverIds.has(m.id)));
      },
      () => toast.error('No se pudieron sincronizar los mensajes recientes'),
    );
  }, [activeChatId, conversationExists]);

  const prevUidRef = useRef(myUid);
  useEffect(() => {
    if (prevUidRef.current !== myUid && prevUidRef.current !== 'me') {
      setActiveChat(null);
      setMessages([]);
      setPendingMessages([]);
      setOlderMessages([]);
      setHasMoreOlder(true);
      setLoadingOlder(false);
      setChatInitialized(false);
      setPinnedMessageId(null);
      setEditingMessage(null);
    }
    prevUidRef.current = myUid;
  }, [myUid]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      services.store.get<string[]>(`flashly.dm_hidden.${myUid}`, []),
      services.store.get<string[]>(`${PREFERENCES.dmRejectedPrefix}${myUid}`, []),
    ]).then(([hiddenIds, rejectedIds]) => {
      if (!active) return;
      setHiddenMessageIds(hiddenIds);
      setRejectedPeerIds(rejectedIds);
    });
    return () => {
      active = false;
    };
  }, [myUid]);

  const resolvePeerAvatar = (peerId?: string, fallback?: string) => {
    const match = peerId ? people.find((p) => p.id === peerId) : undefined;
    return match?.photoUrl ?? fallback;
  };

  const closeActiveChat = () => {
    activeContextRef.current = { chatId: null, uid: myUid };
    setActiveChat(null);
    setMessages([]);
    setPendingMessages([]);
    setOlderMessages([]);
    setHasMoreOlder(true);
    setLoadingOlder(false);
    setChatInitialized(false);
    setPinnedMessageId(null);
    setEditingMessage(null);
  };

  const openChatWithPerson = (person: Classmate) => {
    const nextChatId = directChatId(myUid, person.id);
    activeContextRef.current = { chatId: nextChatId, uid: myUid };
    setMessages([]);
    setPendingMessages([]);
    setOlderMessages([]);
    setHasMoreOlder(true);
    setLoadingOlder(false);
    setChatInitialized(false);
    setPinnedMessageId(null);
    setEditingMessage(null);
    setActiveChat({
      id: nextChatId,
      peerId: person.id,
      peerName: person.name,
      peerAvatar: person.photoUrl,
      peerGroup: person.group,
      unreadCount: 0,
      updatedAt: Date.now(),
    });
  };

  const selectConversation = (conv: DirectConversation) => {
    if (conv.peerId !== activePeerId) {
      activeContextRef.current = { chatId: directChatId(myUid, conv.peerId), uid: myUid };
      setMessages([]);
      setPendingMessages([]);
      setOlderMessages([]);
      setHasMoreOlder(true);
      setLoadingOlder(false);
      setChatInitialized(true);
      setPinnedMessageId(null);
      setEditingMessage(null);
    }
    setActiveChat(conv);
  };

  const persistMessage = async (
    targetChat: DirectConversation,
    senderUid: string,
    newMsg: DirectMessage,
  ) => {
    const chatId = directChatId(senderUid, targetChat.peerId);
    await services.directMessages.sendMessage(
      chatId,
      newMsg,
      {
        uid: targetChat.peerId,
        name: targetChat.peerName,
        avatar: resolvePeerAvatar(targetChat.peerId, targetChat.peerAvatar),
        group: targetChat.peerGroup,
      },
      {
        uid: senderUid,
        name: student?.name ?? 'Tú',
        avatar: student?.photoUrl,
        group: student?.group,
      },
    );
  };

  const deliverMessage = async (
    newMsg: DirectMessage,
    { successToast, errorToast }: { successToast?: string; errorToast: string },
    targetChatOverride?: DirectConversation,
  ) => {
    const targetChat = targetChatOverride ?? activeChat;
    if (!targetChat) return;
    const senderUid = myUid;
    const targetChatId = directChatId(senderUid, targetChat.peerId);
    if (blocked.includes(targetChat.peerId)) {
      toast.error('Desbloquea a este usuario antes de enviarle mensajes.');
      return;
    }
    if (isContextActive(targetChatId, senderUid)) {
      setPendingMessages((prev) => [...prev.filter((m) => m.id !== newMsg.id), { ...newMsg, status: 'sending' }]);
    }
    try {
      await persistMessage(targetChat, senderUid, { ...newMsg, status: 'sent' });
      if (isContextActive(targetChatId, senderUid)) {
        setChatInitialized(true);
        setPendingMessages((prev) => prev.map((m) => (m.id === newMsg.id ? { ...m, status: 'sent' } : m)));
      }
      if (successToast) toast.success(successToast);
    } catch {
      if (isContextActive(targetChatId, senderUid)) {
        setPendingMessages((prev) => prev.map((m) => (m.id === newMsg.id ? { ...m, status: 'failed' } : m)));
      }
      toast.error(errorToast);
    }
  };

  const retryFailedMessage = (failedMsg: DirectMessage) => {
    void deliverMessage(failedMsg, {
      successToast: failedMsg.mediaType === 'text' ? 'Mensaje reenviado' : 'Adjunto reenviado',
      errorToast: 'Sigues sin poder enviar el mensaje. Revisa tu conexión.',
    });
  };

  const loadOlderMessages = async () => {
    if (!activeChat || loadingOlder || !hasMoreOlder || !services.directMessages.loadOlderMessages) return;
    const oldestMsg = olderMessages[0] ?? messages[0];
    if (!oldestMsg) return;
    const senderUid = myUid;
    const targetChatId = directChatId(senderUid, activeChat.peerId);
    setLoadingOlder(true);
    try {
      const older = await services.directMessages.loadOlderMessages(
        targetChatId,
        oldestMsg.createdAt,
        80,
        oldestMsg.id,
      );
      if (!isContextActive(targetChatId, senderUid)) return;
      if (older.length < 80) setHasMoreOlder(false);
      if (older.length > 0) {
        setOlderMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          return [...older.filter((m) => !seen.has(m.id)), ...prev];
        });
      }
    } catch {
      if (isContextActive(targetChatId, senderUid)) {
        toast.error('No se pudieron cargar mensajes anteriores');
      }
    } finally {
      if (isContextActive(targetChatId, senderUid)) {
        setLoadingOlder(false);
      }
    }
  };

  const sendText = () => {
    if (!inputText.trim()) return;
    if (editingMessage) {
      const targetChat = activeChat;
      const targetMessage = editingMessage;
      const updatedText = inputText.trim();
      const senderUid = myUid;
      setMessages((prev) =>
        prev.map((m) => (m.id === targetMessage.id ? { ...m, text: updatedText, isEdited: true } : m)),
      );
      setEditingMessage(null);
      setInputText('');
      if (targetChat) {
        const targetChatId = directChatId(senderUid, targetChat.peerId);
        void services.directMessages
          .editMessage(targetChatId, targetMessage.id, updatedText)
          .then(() => toast.success('Mensaje editado'))
          .catch(() => {
            if (isContextActive(targetChatId, senderUid)) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === targetMessage.id
                    ? { ...m, text: targetMessage.text, isEdited: targetMessage.isEdited }
                    : m,
                ),
              );
            }
            toast.error('No se pudo editar el mensaje');
          });
      }
      return;
    }

    if (!activeChat) return;
    const newMsg: DirectMessage = {
      id: createDirectMessageId(),
      senderId: myUid,
      receiverId: activeChat.peerId,
      text: inputText.trim(),
      mediaType: 'text',
      createdAt: Date.now(),
      status: 'sending',
    };
    setInputText('');
    void deliverMessage(newMsg, { errorToast: 'No se pudo enviar el mensaje' }, activeChat);
  };

  const sendMedia = async ({ type, uri, fileName, mimeType, fileSizeMb, webFile }: SendMediaInput) => {
    const targetChat = activeChat;
    if (!targetChat) return;
    const senderUid = myUid;
    const targetChatId = directChatId(senderUid, targetChat.peerId);
    let finalUrl = uri;
    if (!uri.startsWith('https://') && services.photos.uploadMedia) {
      const mediaKind = type === 'video' ? 'video' : type === 'audio' ? 'audio' : type === 'document' ? 'file' : 'image';
      setUploadingMedia(true);
      try {
        finalUrl = await services.photos.uploadMedia(
          uri,
          {
            folder: `dm/${targetChatId}/${senderUid}`,
            name: `${Date.now()}`,
            fileName,
            mimeType,
            webFile,
            maxBytes: getEffectiveMaxUploadBytes(mediaKind, isProLegend(student)),
          },
          mediaKind,
        );
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'No se pudo subir el archivo');
        return;
      } finally {
        setUploadingMedia(false);
      }
    }
    const newMsg: DirectMessage = {
      id: createDirectMessageId(),
      senderId: senderUid,
      receiverId: targetChat.peerId,
      mediaType: type,
      mediaUrl: finalUrl,
      ...(fileName ? { fileName } : {}),
      ...(typeof fileSizeMb === 'number' ? { fileSizeMb } : {}),
      createdAt: Date.now(),
      status: 'sending',
    };
    await deliverMessage(
      newMsg,
      {
        successToast:
          type === 'video'
            ? 'Video enviado'
            : type === 'image'
              ? 'Imagen enviada'
              : `Archivo "${fileName ?? 'documento'}" adjuntado`,
        errorToast: 'No se pudo enviar el archivo',
      },
      targetChat,
    );
  };

  const sendVoiceNote = async (note: { url: string; durationSec: number }) => {
    const targetChat = activeChat;
    if (!targetChat) return;
    const newMsg: DirectMessage = {
      id: createDirectMessageId(),
      senderId: myUid,
      receiverId: targetChat.peerId,
      mediaType: 'audio',
      mediaUrl: note.url,
      mediaDurationSec: note.durationSec,
      createdAt: Date.now(),
      status: 'sending',
    };
    await deliverMessage(
      newMsg,
      {
        successToast: `Nota de voz enviada (${note.durationSec}s)`,
        errorToast: 'No se pudo enviar la nota de voz',
      },
      targetChat,
    );
  };

  const sendStamp = (stamp: FlashStamp) => {
    const targetChat = activeChat;
    if (!targetChat) return;
    const newMsg: DirectMessage = {
      id: createDirectMessageId(),
      senderId: myUid,
      receiverId: targetChat.peerId,
      text: `stamp:${stamp.id}`,
      mediaType: 'stamp',
      createdAt: Date.now(),
      status: 'sending',
    };
    void deliverMessage(
      newMsg,
      {
        successToast: 'FlashStamp enviado',
        errorToast: 'No se pudo enviar el FlashStamp',
      },
      targetChat,
    );
  };

  const acceptRequest = async (peerId: string) => {
    if (!student) return;
    try {
      await toggleFollow(student.uid, peerId);
      toast.success('Solicitud aceptada. Ahora están conectados como amigos.');
    } catch {
      toast.error('Error al aceptar la solicitud');
    }
  };

  const rejectRequest = (peerId: string) => {
    setRejectedPeerIds((prev) => {
      if (prev.includes(peerId)) return prev;
      const next = [...prev, peerId];
      void services.store.set(`${PREFERENCES.dmRejectedPrefix}${myUid}`, next);
      return next;
    });
    if (student?.uid) {
      useDirectMessages.getState().markChatSeen(student.uid, directChatId(student.uid, peerId), Date.now());
    }
    if (activeChat?.peerId === peerId) closeActiveChat();
    toast.info('Solicitud rechazada');
  };

  const blockActivePeer = () => {
    if (!student?.uid || !activeChat) return;
    const targetId = activeChat.peerId;
    const targetName = activeChat.peerName;
    actionSheet.confirm({
      title: `Bloquear a ${targetName}`,
      message: 'Ya no podrá enviarte mensajes ni verás sus publicaciones o alertas. Puedes desbloquearlo en Ajustes.',
      confirmLabel: 'Bloquear',
      cancelLabel: 'Cancelar',
      destructive: true,
      onConfirm: () => {
        void toggleBlock(student.uid, targetId)
          .then(() => {
            closeActiveChat();
            toast.success(`${targetName} fue bloqueado.`);
          })
          .catch(() => toast.error('No se pudo bloquear al usuario. Intenta de nuevo.'));
      },
    });
  };

  const togglePinSelected = () => {
    if (!selectedMessage) return;
    if (pinnedMessageId === selectedMessage.id) {
      setPinnedMessageId(null);
      toast.info('Mensaje desfijado');
    } else {
      setPinnedMessageId(selectedMessage.id);
      toast.success('Mensaje fijado al inicio del chat');
    }
    setActionMenuVisible(false);
  };

  const startEditSelected = () => {
    if (!selectedMessage) return;
    setEditingMessage(selectedMessage);
    setInputText(selectedMessage.text ?? '');
    setActionMenuVisible(false);
  };

  const deleteSelectedForMe = () => {
    if (!selectedMessage) return;
    const targetId = selectedMessage.id;
    setHiddenMessageIds((prev) => {
      if (prev.includes(targetId)) return prev;
      const next = [...prev, targetId];
      void services.store.set(`flashly.dm_hidden.${myUid}`, next);
      return next;
    });
    if (pinnedMessageId === targetId) setPinnedMessageId(null);
    setActionMenuVisible(false);
    toast.info('Mensaje eliminado para ti');
  };

  const deleteSelectedForEveryone = () => {
    if (!selectedMessage) return;
    const targetMessage = selectedMessage;
    const targetId = targetMessage.id;
    const mediaUrl = targetMessage.mediaUrl;
    const targetChat = activeChat;
    const senderUid = myUid;
    setMessages((prev) => prev.filter((m) => m.id !== targetId));
    setPendingMessages((prev) => prev.filter((m) => m.id !== targetId));
    setOlderMessages((prev) => prev.filter((m) => m.id !== targetId));
    if (targetChat) {
      const targetChatId = directChatId(senderUid, targetChat.peerId);
      void services.directMessages
        .deleteMessage(targetChatId, targetId)
        .then(() => {
          if (mediaUrl?.startsWith('https://')) {
            void services.photos.deleteByUrl?.(mediaUrl)?.catch(() => undefined);
          }
          toast.success('Mensaje eliminado para todos');
        })
        .catch(() => {
          if (isContextActive(targetChatId, senderUid)) {
            setMessages((prev) => (prev.some((m) => m.id === targetId) ? prev : [...prev, targetMessage]));
          }
          toast.error('No se pudo eliminar el mensaje en el servidor');
        });
    }
    if (pinnedMessageId === targetId) setPinnedMessageId(null);
    setActionMenuVisible(false);
  };

  const visibleMessages = useMemo(
    () => mergeDirectMessages(olderMessages, messages, pendingMessages, hiddenMessageIds),
    [olderMessages, messages, pendingMessages, hiddenMessageIds],
  );

  const unblockedPeople = useMemo(() => people.filter((p) => !blocked.includes(p.id)), [people, blocked]);
  const visibleConversations = useMemo(
    () => conversations.filter((conv) => !rejectedPeerIds.includes(conv.peerId) && !blocked.includes(conv.peerId)),
    [conversations, rejectedPeerIds, blocked],
  );
  const friendsConversations = useMemo(
    () => visibleConversations.filter((conv) => following.includes(conv.peerId)),
    [visibleConversations, following],
  );
  const requestsConversations = useMemo(
    () => visibleConversations.filter((conv) => !following.includes(conv.peerId)),
    [visibleConversations, following],
  );

  const isCurrentPeerFriend = Boolean(activeChat && following.includes(activeChat.peerId));
  const pinnedMessage = visibleMessages.find((m) => m.id === pinnedMessageId);

  return {
    myUid,
    activeChat,
    messages,
    visibleMessages,
    pinnedMessage,
    pinnedMessageId,
    setPinnedMessageId,
    hasMoreOlder,
    loadingOlder,
    inputText,
    setInputText,
    uploadingMedia,
    editingMessage,
    setEditingMessage,
    selectedMessage,
    setSelectedMessage,
    actionMenuVisible,
    setActionMenuVisible,
    unblockedPeople,
    friendsConversations,
    requestsConversations,
    isCurrentPeerFriend,
    resolvePeerAvatar,
    closeActiveChat,
    openChatWithPerson,
    selectConversation,
    retryFailedMessage,
    loadOlderMessages,
    sendText,
    sendMedia,
    sendVoiceNote,
    sendStamp,
    acceptRequest,
    rejectRequest,
    blockActivePeer,
    togglePinSelected,
    startEditSelected,
    deleteSelectedForMe,
    deleteSelectedForEveryone,
  };
};
