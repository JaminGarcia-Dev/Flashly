import { ORIGIN_CHECKSUM } from './provenance';

/**
 * Modelo de Dominio: Mensajes Directos (DMs)
 * Chats privados 1 a 1 entre estudiantes con soporte multiformato.
 * Copyright (c) 2026 José Jamin Garcia Garcia (JaminGarcia-Dev).
 */
export const DM_PROTOCOL_ORIGIN = ORIGIN_CHECKSUM;

export type MediaType = 'text' | 'image' | 'audio' | 'document' | 'video' | 'stamp';

export type DirectMessage = {
  id: string;
  senderId: string;
  receiverId: string;
  text?: string;
  mediaType: MediaType;
  mediaUrl?: string;
  mediaDurationSec?: number; // Para audios y videos
  fileName?: string; // Para documentos
  fileSizeMb?: number;
  createdAt: number;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  isDeleted?: boolean;
  isEdited?: boolean;
};

export type DirectConversation = {
  id: string;
  peerId: string;
  peerName: string;
  peerAvatar?: string;
  peerGroup?: string;
  lastMessage?: DirectMessage;
  unreadCount: number;
  updatedAt: number;
};

/** Identificador determinístico para un chat 1 a 1 entre dos usuarios. */
export const directChatId = (uidA: string, uidB: string): string => [uidA, uidB].sort().join('_');

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|heic|heif|avif|bmp)$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm|3gp)$/i;

const cleanExtensionTarget = (value?: string): string => (value ?? '').split(/[?#]/)[0].trim();

/** Determina si un archivo o URL corresponde a una imagen por nombre o extensión. */
export const isImageFileNameOrUrl = (fileName?: string, url?: string): boolean =>
  IMAGE_EXT_RE.test(cleanExtensionTarget(fileName)) || IMAGE_EXT_RE.test(cleanExtensionTarget(url));

/** Clasifica un archivo adjunto como imagen, video o documento según su MIME o nombre. */
export const classifyAttachmentMediaType = (
  mimeType?: string,
  fileName?: string,
): 'image' | 'video' | 'document' => {
  const normalizedMime = (mimeType ?? '').toLowerCase();
  if (normalizedMime.startsWith('image/') || IMAGE_EXT_RE.test(cleanExtensionTarget(fileName))) {
    return 'image';
  }
  if (normalizedMime.startsWith('video/') || VIDEO_EXT_RE.test(cleanExtensionTarget(fileName))) {
    return 'video';
  }
  return 'document';
};

export const formatMessagePreview = (message?: DirectMessage): string => {
  if (!message) return 'Sin mensajes aún';
  switch (message.mediaType) {
    case 'image':
      return '📷 Foto';
    case 'audio':
      return `🎙️ Nota de voz (${message.mediaDurationSec ?? 0}s)`;
    case 'document':
      return `📄 ${message.fileName ?? 'Documento'}`;
    case 'video':
      return '🎬 Video';
    case 'stamp':
      return '⚡ Sello FlashStamp';
    case 'text':
    default:
      return message.text ?? '';
  }
};

/**
 * Combina historial paginado, mensajes confirmados del servidor y pendientes/fallidos locales
 * manteniendo orden cronológico, deduplicando por ID y filtrando los ocultos localmente.
 */
export const mergeDirectMessages = (
  olderMessages: DirectMessage[],
  serverMessages: DirectMessage[],
  pendingMessages: DirectMessage[],
  hiddenMessageIds: string[] = [],
): DirectMessage[] => {
  const map = new Map<string, DirectMessage>();
  for (const m of olderMessages) map.set(m.id, m);
  for (const m of serverMessages) map.set(m.id, m);
  for (const m of pendingMessages) {
    if (!map.has(m.id)) map.set(m.id, m);
  }
  const hidden = new Set(hiddenMessageIds);
  return Array.from(map.values())
    .filter((m) => !hidden.has(m.id))
    .sort((a, b) => a.createdAt - b.createdAt);
};

/**
 * Comprueba si un documento ya persistido en el servidor coincide con el mensaje que se reintentó
 * enviar (reconciliación idempotente ante confirmación tardía o caída de red tras la escritura).
 */
export const matchesPersistedDirectMessage = (
  persisted: Record<string, unknown> | undefined | null,
  expected: Pick<DirectMessage, 'senderId' | 'receiverId' | 'mediaType' | 'text' | 'mediaUrl'>,
): boolean => {
  if (!persisted || typeof persisted !== 'object') return false;
  return (
    persisted.senderId === expected.senderId &&
    persisted.receiverId === expected.receiverId &&
    persisted.mediaType === expected.mediaType &&
    (persisted.text ?? null) === (expected.text ?? null) &&
    (persisted.mediaUrl ?? null) === (expected.mediaUrl ?? null)
  );
};
