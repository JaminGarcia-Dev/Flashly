import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onDocumentDeleted, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';

import {
  destroyRemoteMediaUrls,
  extractCampusChatMediaUrls,
  isUidOwnedCloudinaryPublicId,
  parseCloudinaryAsset,
  type MediaDestroyResult,
} from './media-cleanup';
import { TIME_ZONE } from './window';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const MAX_SUBCOLLECTION_BATCHES = 10;
const MAX_PURGE_BATCHES = 5;

const mergeMetrics = (
  totals: { mediaDeleted: number; mediaNotFound: number; mediaSkipped: number; mediaFailed: number },
  res: MediaDestroyResult,
) => {
  totals.mediaDeleted += res.deleted.length;
  totals.mediaNotFound += res.notFound.length;
  totals.mediaSkipped += res.skipped.length;
  totals.mediaFailed += res.failed.length;
};

async function deleteCollectionDocs(
  ref: FirebaseFirestore.CollectionReference<FirebaseFirestore.DocumentData>,
): Promise<void> {
  const db = getFirestore();
  for (let round = 0; round < MAX_SUBCOLLECTION_BATCHES; round += 1) {
    const snap = await ref.limit(100).get();
    if (snap.empty) return;
    const batch = db.batch();
    snap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();
    if (snap.size < 100) return;
  }
}

/** Al borrar un momento (manualmente, por expiración o moderación), destruye sus fotos verificando propietario. */
export const cleanupMomentMedia = onDocumentDeleted('moments/{momentId}', async (event) => {
  const data = event.data?.data();
  const ownerUid = typeof data?.authorId === 'string' ? data.authorId : '';
  if (!data || !ownerUid) return;
  const result = await destroyRemoteMediaUrls([data.backUrl, data.frontUrl], { ownerUid });
  if (result.failed.length > 0) {
    logger.warn('Limpieza incompleta de momento', { momentId: event.params.momentId, failed: result.failed });
  }
});

/** Al borrar una historia, destruye su imagen/archivo verificando propietario. */
export const cleanupStoryMedia = onDocumentDeleted('stories/{storyId}', async (event) => {
  const data = event.data?.data();
  const ownerUid = typeof data?.authorId === 'string' ? data.authorId : '';
  if (!data || !ownerUid) return;
  const result = await destroyRemoteMediaUrls([data.mediaUri], { ownerUid });
  if (result.failed.length > 0) {
    logger.warn('Limpieza incompleta de historia', { storyId: event.params.storyId, failed: result.failed });
  }
});

/** Al borrar un evento o promoción con imagen, limpia solo portadas dentro de su carpeta institucional. */
export const cleanupEventMedia = onDocumentDeleted('events/{eventId}', async (event) => {
  const data = event.data?.data();
  if (!data?.imageUrl) return;
  const result = await destroyRemoteMediaUrls([data.imageUrl], { adminFolder: 'events' });
  if (result.failed.length > 0) {
    logger.warn('Limpieza incompleta de portada de evento', { eventId: event.params.eventId, failed: result.failed });
  }
});

export const cleanupPromotionMedia = onDocumentDeleted('promotions/{promoId}', async (event) => {
  const data = event.data?.data();
  if (!data?.imageUrl) return;
  const result = await destroyRemoteMediaUrls([data.imageUrl], { adminFolder: 'promotions' });
  if (result.failed.length > 0) {
    logger.warn('Limpieza incompleta de portada de promoción', { promoId: event.params.promoId, failed: result.failed });
  }
});

/** Al eliminar un mensaje directo para todos, borra adjunto solo si pertenece al emisor del mensaje. */
export const cleanupDirectMessageMedia = onDocumentDeleted('directChats/{chatId}/messages/{msgId}', async (event) => {
  const data = event.data?.data();
  const ownerUid = typeof data?.senderId === 'string' ? data.senderId : '';
  if (!data?.mediaUrl || !ownerUid) return;
  const result = await destroyRemoteMediaUrls([data.mediaUrl], { ownerUid });
  if (result.failed.length > 0) {
    logger.warn('Limpieza incompleta de adjunto DM', { msgId: event.params.msgId, failed: result.failed });
  }
});

/** Si el usuario cambia o quita su foto de perfil, borra inmediatamente solo la foto anterior propia. */
export const cleanupReplacedAvatar = onDocumentUpdated('users/{uid}', async (event) => {
  const beforeUrl = event.data?.before.data()?.photoUrl;
  const afterUrl = event.data?.after.data()?.photoUrl;
  const uid = event.params.uid;
  if (typeof beforeUrl === 'string' && beforeUrl && beforeUrl !== afterUrl && uid) {
    const result = await destroyRemoteMediaUrls([beforeUrl], { ownerUid: uid });
    if (result.failed.length > 0) {
      logger.warn('No se confirmó el borrado del avatar anterior', { uid, failed: result.failed });
    }
  }
});

/** Al eliminar una cuenta de usuario, borra su foto de perfil y pagina la baja de sus publicaciones activas. */
export const cleanupDeletedUserData = onDocumentDeleted('users/{uid}', async (event) => {
  const uid = event.params.uid;
  const data = event.data?.data();
  const mediaMetrics = { mediaDeleted: 0, mediaNotFound: 0, mediaSkipped: 0, mediaFailed: 0 };
  if (data?.photoUrl && uid) {
    mergeMetrics(mediaMetrics, await destroyRemoteMediaUrls([data.photoUrl], { ownerUid: uid }));
  }

  const db = getFirestore();
  let deletedDocs = 0;
  for (const collectionName of ['moments', 'stories'] as const) {
    for (let round = 0; round < MAX_PURGE_BATCHES; round += 1) {
      const snap = await db.collection(collectionName).where('authorId', '==', uid).limit(100).get();
      if (snap.empty) break;
      await Promise.allSettled(snap.docs.map((d) => d.ref.delete()));
      deletedDocs += snap.size;
      if (snap.size < 100) break;
    }
  }

  logger.info('Limpieza por baja de usuario completada', { uid, deletedDocs, ...mediaMetrics });
});

/**
 * Purga horaria (cada 60 minutos): elimina en lotes paginados momentos, historias y mensajes del campus
 * con más de 24 horas de antigüedad, limpiando comentarios y adjuntos confirmados en proveedores.
 */
export const purgeExpiredContent24h = onSchedule({ schedule: 'every 60 minutes', timeZone: TIME_ZONE }, async () => {
  const db = getFirestore();
  const nowTs = Timestamp.now();
  const cutoff24h = Timestamp.fromMillis(Date.now() - TWENTY_FOUR_HOURS_MS);
  const mediaMetrics = { mediaDeleted: 0, mediaNotFound: 0, mediaSkipped: 0, mediaFailed: 0 };
  let deletedCount = 0;

  for (let round = 0; round < MAX_PURGE_BATCHES; round += 1) {
    const expiredMoments = await db.collection('moments').where('expiresAt', '<=', nowTs).limit(100).get();
    if (expiredMoments.empty) break;
    for (const momentDoc of expiredMoments.docs) {
      const d = momentDoc.data();
      const ownerUid = typeof d.authorId === 'string' ? d.authorId : '';
      await deleteCollectionDocs(momentDoc.ref.collection('comments')).catch(() => undefined);
      if (ownerUid) {
        mergeMetrics(mediaMetrics, await destroyRemoteMediaUrls([d.backUrl, d.frontUrl], { ownerUid }));
      }
      await momentDoc.ref.delete().catch(() => undefined);
      deletedCount += 1;
    }
    if (expiredMoments.size < 100) break;
  }

  for (let round = 0; round < MAX_PURGE_BATCHES; round += 1) {
    const expiredStories = await db.collection('stories').where('expiresAt', '<=', nowTs).limit(100).get();
    if (expiredStories.empty) break;
    for (const storyDoc of expiredStories.docs) {
      const d = storyDoc.data();
      const ownerUid = typeof d.authorId === 'string' ? d.authorId : '';
      await deleteCollectionDocs(storyDoc.ref.collection('comments')).catch(() => undefined);
      if (ownerUid) {
        mergeMetrics(mediaMetrics, await destroyRemoteMediaUrls([d.mediaUri], { ownerUid }));
      }
      await storyDoc.ref.delete().catch(() => undefined);
      deletedCount += 1;
    }
    if (expiredStories.size < 100) break;
  }

  for (let round = 0; round < MAX_PURGE_BATCHES; round += 1) {
    const expiredCampusMessages = await db.collection('campusChat').where('createdAt', '<=', cutoff24h).limit(150).get();
    if (expiredCampusMessages.empty) break;
    const campusUrls = expiredCampusMessages.docs.flatMap((docSnap) => extractCampusChatMediaUrls(docSnap.data().text));
    if (campusUrls.length > 0) {
      mergeMetrics(mediaMetrics, await destroyRemoteMediaUrls(campusUrls, { campusChat: true }));
    }
    const batch = db.batch();
    expiredCampusMessages.docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();
    deletedCount += expiredCampusMessages.size;
    if (expiredCampusMessages.size < 150) break;
  }

  logger.info('Purga automática de 24h completada', { deletedCount, ...mediaMetrics });
});

/**
 * Endpoint HTTP autenticado con token de Firebase Auth para borrar de inmediato fotos reemplazadas o
 * eliminadas desde la app (`EXPO_PUBLIC_MEDIA_DELETE_URL`), devolviendo confirmación real del proveedor.
 */
export const deleteMediaHttp = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  const authHeader = req.headers.authorization ?? '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!idToken) {
    res.status(401).json({ ok: false, error: 'Missing bearer token' });
    return;
  }

  let uid = '';
  try {
    const decoded = await getAuth().verifyIdToken(idToken);
    uid = decoded.uid;
  } catch {
    res.status(401).json({ ok: false, error: 'Invalid auth token' });
    return;
  }

  const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
  const parsed = parseCloudinaryAsset(rawUrl);
  if (!parsed || !isUidOwnedCloudinaryPublicId(parsed.publicId, uid)) {
    res.status(403).json({ ok: false, error: 'Asset not owned by user or unsupported URL' });
    return;
  }

  const result = await destroyRemoteMediaUrls([rawUrl], { ownerUid: uid });
  if (result.failed.length > 0) {
    const missingCreds = result.failed.some((item) => item.reason === 'missing_credentials');
    res.status(missingCreds ? 503 : 502).json({
      ok: false,
      error: missingCreds ? 'Media cleanup credentials not configured' : 'Provider failed to confirm deletion',
      failed: result.failed,
    });
    return;
  }
  if (result.deleted.length === 0 && result.notFound.length === 0) {
    res.status(403).json({ ok: false, error: 'Asset skipped outside allowed scope', skipped: result.skipped });
    return;
  }

  res.status(200).json({
    ok: true,
    deleted: parsed.publicId,
    status: result.deleted.length > 0 ? 'deleted' : 'not_found',
  });
});
