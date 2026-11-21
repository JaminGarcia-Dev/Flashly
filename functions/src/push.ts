import { getFirestore } from 'firebase-admin/firestore';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

type PushPayload = {
  to: string;
  title: string;
  body: string;
  sound: 'default';
  data?: Record<string, string>;
};

export type PushNotificationPrefs = {
  dms: boolean;
  campusChat: boolean;
  community: boolean;
  hidePreview: boolean;
};

type RecipientPushState = {
  token?: string;
  blocked: boolean;
  prefs: PushNotificationPrefs;
};

const isExpoToken = (token: unknown): token is string =>
  typeof token === 'string' && (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['));

const parsePushPrefs = (raw: unknown): PushNotificationPrefs => {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    dms: data.dms !== false,
    campusChat: data.campusChat !== false,
    community: data.community !== false,
    hidePreview: data.hidePreview === true,
  };
};

export const sendExpoPush = async (messages: PushPayload[]): Promise<void> => {
  if (messages.length === 0) return;
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(chunk),
    }).catch(() => undefined);
  }
};

/** Lee el token push priorizando el documento privado `users/{uid}/private/config` con respaldo legado. */
export const resolvePushToken = async (db: FirebaseFirestore.Firestore, uid: string): Promise<string | undefined> => {
  const privateSnap = await db.collection('users').doc(uid).collection('private').doc('config').get();
  const privateToken = privateSnap.data()?.expoPushToken;
  if (isExpoToken(privateToken)) return privateToken;
  const publicSnap = await db.collection('users').doc(uid).get();
  const publicToken = publicSnap.data()?.expoPushToken;
  return isExpoToken(publicToken) ? publicToken : undefined;
};

/** Resuelve token, preferencias privadas de notificación y estado de bloqueo respecto al actor. */
const resolveRecipientPushState = async (
  db: FirebaseFirestore.Firestore,
  uid: string,
  actorId?: string,
  fallbackPublicToken?: unknown,
): Promise<RecipientPushState> => {
  const privatePromise = db.collection('users').doc(uid).collection('private').doc('config').get();
  const blockPromise = actorId
    ? db.doc(`users/${uid}/blocks/${actorId}`).get()
    : Promise.resolve(null);
  const [privateSnap, blockSnap] = await Promise.all([privatePromise, blockPromise]);
  const privateData = privateSnap.data();
  const prefs = parsePushPrefs(privateData?.notificationPrefs);
  const blocked = Boolean(blockSnap?.exists);

  if (blocked) return { blocked: true, prefs };

  const privateToken = privateData?.expoPushToken;
  if (isExpoToken(privateToken)) return { token: privateToken, blocked: false, prefs };
  if (isExpoToken(fallbackPublicToken)) return { token: fallbackPublicToken, blocked: false, prefs };
  if (fallbackPublicToken === undefined) {
    const publicSnap = await db.collection('users').doc(uid).get();
    const publicToken = publicSnap.data()?.expoPushToken;
    if (isExpoToken(publicToken)) return { token: publicToken, blocked: false, prefs };
  }
  return { blocked: false, prefs };
};

const previewDm = (d: FirebaseFirestore.DocumentData): string => {
  switch (d.mediaType) {
    case 'image':
      return '📷 Foto';
    case 'audio':
      return '🎙️ Nota de voz';
    case 'document':
      return `📄 ${typeof d.fileName === 'string' ? d.fileName : 'Documento'}`;
    case 'video':
      return '🎬 Video';
    case 'stamp':
      return '⚡ Sello FlashStamp';
    default:
      return typeof d.text === 'string' ? d.text : 'Nuevo mensaje';
  }
};

/** Envía push al receptor cuando recibe un mensaje directo (respetando bloqueos y privacidad de vista previa). */
export const pushOnDirectMessage = onDocumentCreated('directChats/{chatId}/messages/{msgId}', async (event) => {
  const data = event.data?.data();
  if (!data) return;
  const senderId = String(data.senderId ?? '');
  const receiverId = String(data.receiverId ?? '');
  if (!senderId || !receiverId || senderId === receiverId) return;

  const db = getFirestore();
  const [recipientState, reverseBlockSnap, chatSnap] = await Promise.all([
    resolveRecipientPushState(db, receiverId, senderId),
    db.doc(`users/${senderId}/blocks/${receiverId}`).get(),
    db.collection('directChats').doc(event.params.chatId).get(),
  ]);
  if (recipientState.blocked || reverseBlockSnap.exists) return;
  if (!recipientState.prefs.dms || !recipientState.token) return;

  const participants = Array.isArray(chatSnap.data()?.participants) ? (chatSnap.data()?.participants as string[]) : [];
  if (!participants.includes(senderId) || !participants.includes(receiverId)) return;

  const peerMap = (chatSnap.data()?.peerMap as Record<string, { name?: string }> | undefined) ?? {};
  const senderName = peerMap[senderId]?.name ?? 'Compañero UTSV';
  await sendExpoPush([
    {
      to: recipientState.token,
      title: `✉️ ${senderName}`,
      body: recipientState.prefs.hidePreview ? 'Nuevo mensaje privado' : previewDm(data),
      sound: 'default',
      data: { route: '/messages', peerId: senderId, peerName: senderName },
    },
  ]);
});

/** Envía push al campus cuando alguien escribe en el Chat Global, respetando canal, vista previa y bloqueos. */
export const pushOnCampusChat = onDocumentCreated('campusChat/{msgId}', async (event) => {
  const data = event.data?.data();
  if (!data) return;
  const authorId = String(data.authorId ?? '');
  const authorName = String(data.authorName ?? 'Estudiante');
  const rawText = String(data.text ?? '');
  const body = rawText.startsWith('stamp:')
    ? '⚡ Envió un sello FlashStamp'
    : rawText.startsWith('image:')
      ? '📷 Envió una foto'
      : rawText.startsWith('audio:')
        ? '🎙️ Envió una nota de voz'
        : rawText;

  const db = getFirestore();
  const usersSnap = await db.collection('users').limit(400).get();
  const payloads: PushPayload[] = [];
  await Promise.all(
    usersSnap.docs.map(async (userDoc) => {
      if (userDoc.id === authorId) return;
      const recipient = await resolveRecipientPushState(db, userDoc.id, authorId || undefined, userDoc.data().expoPushToken ?? null);
      if (recipient.blocked || !recipient.prefs.campusChat || !recipient.token) return;
      payloads.push({
        to: recipient.token,
        title: `💬 Chat Global · ${authorName}`,
        body: recipient.prefs.hidePreview ? 'Nuevo mensaje en el campus' : body,
        sound: 'default',
        data: { route: '/campus-chat' },
      });
    }),
  );
  await sendExpoPush(payloads);
});

/** Envía push para interacciones de historias/momentos, apoyo escolar por carrera y anuncios respetando preferencias y bloqueos. */
export const pushOnAppNotification = onDocumentCreated('notifications/{notifId}', async (event) => {
  const data = event.data?.data();
  if (!data) return;
  const kind = String(data.kind ?? '');
  const actorId = String(data.actorId ?? '');
  const recipientId = typeof data.recipientId === 'string' ? data.recipientId : undefined;
  const career = typeof data.career === 'string' ? data.career : undefined;
  const title = String(data.title ?? 'Flashly');
  const body = String(data.body ?? '');
  const route = typeof data.targetRoute === 'string' ? data.targetRoute : '/notifications';

  const db = getFirestore();
  if (kind === 'announcement') {
    const actorSnap = await db.collection('users').doc(actorId).get();
    if (actorSnap.data()?.isAdmin !== true) return;
  }

  if (recipientId) {
    if (recipientId === actorId) return;
    const recipient = await resolveRecipientPushState(db, recipientId, actorId || undefined);
    if (recipient.blocked || !recipient.prefs.community || !recipient.token) return;
    await sendExpoPush([
      {
        to: recipient.token,
        title,
        body: recipient.prefs.hidePreview ? 'Tienes una nueva actividad en Flashly' : body,
        sound: 'default',
        data: { route },
      },
    ]);
    return;
  }

  const usersSnap = await db.collection('users').limit(400).get();
  const payloads: PushPayload[] = [];
  await Promise.all(
    usersSnap.docs.map(async (userDoc) => {
      if (userDoc.id === actorId) return;
      const userData = userDoc.data();
      if (kind === 'academic_post' && career && userData.career && userData.career !== career) return;
      const recipient = await resolveRecipientPushState(db, userDoc.id, actorId || undefined, userData.expoPushToken ?? null);
      if (recipient.blocked || !recipient.prefs.community || !recipient.token) return;
      payloads.push({
        to: recipient.token,
        title,
        body: recipient.prefs.hidePreview ? 'Tienes una nueva actividad en Flashly' : body,
        sound: 'default',
        data: { route },
      });
    }),
  );
  await sendExpoPush(payloads);
});
