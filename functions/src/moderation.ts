import { ImageAnnotatorClient } from '@google-cloud/vision';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

const vision = new ImageAnnotatorClient();
const BLOCKED = ['LIKELY', 'VERY_LIKELY'];
const REPORT_AUTO_TAKEDOWN_THRESHOLD = 3;

async function findUnsafeImage(urls: unknown[]): Promise<string | null> {
  for (const raw of urls) {
    if (!raw) continue;
    const url = String(raw);
    const [result] = await vision.safeSearchDetection(url);
    const s = result.safeSearchAnnotation;
    const flagged = !!s && [s.adult, s.violence, s.racy].some((level) => BLOCKED.includes(String(level)));
    if (flagged) return url;
  }
  return null;
}

/**
 * Moderación con Cloud Vision (SafeSearch): revisa Momentos al crearse y los retira si detecta
 * desnudez o violencia explícita (`LIKELY` / `VERY_LIKELY`).
 */
export const moderateMoment = onDocumentCreated('moments/{momentId}', async (event) => {
  const data = event.data?.data();
  if (!data) return;
  const flaggedUrl = await findUnsafeImage([data.backUrl, data.frontUrl]);
  if (!flaggedUrl) return;
  await event.data?.ref.delete();
  await getFirestore().collection('moderation').add({
    kind: 'moment',
    targetId: event.params.momentId,
    authorId: data.authorId ?? null,
    reason: 'safesearch',
    flaggedUrl,
    at: FieldValue.serverTimestamp(),
  });
  logger.warn('Momento eliminado automáticamente por SafeSearch', { momentId: event.params.momentId });
});

/** Moderación automática con Cloud Vision para Historias de 24h (`stories/{storyId}`). */
export const moderateStory = onDocumentCreated('stories/{storyId}', async (event) => {
  const data = event.data?.data();
  if (!data) return;
  const flaggedUrl = await findUnsafeImage([data.mediaUri]);
  if (!flaggedUrl) return;
  await event.data?.ref.delete();
  await getFirestore().collection('moderation').add({
    kind: 'story',
    targetId: event.params.storyId,
    authorId: data.authorId ?? null,
    reason: 'safesearch',
    flaggedUrl,
    at: FieldValue.serverTimestamp(),
  });
  logger.warn('Historia eliminada automáticamente por SafeSearch', { storyId: event.params.storyId });
});

/**
 * Baja automática por reportes verificados: si un administrador reporta o 3+ alumnos distintos
 * reportan el mismo momento, historia o mensaje, el documento se retira de inmediato.
 */
export const processReport = onDocumentCreated('reports/{reportId}', async (event) => {
  const data = event.data?.data();
  if (!data?.kind || !data?.targetId || !data?.reportedBy) return;

  const db = getFirestore();
  const collectionMap: Record<string, string> = {
    moment: 'moments',
    message: 'campusChat',
    story: 'stories',
  };
  const targetCollection = collectionMap[String(data.kind)];
  if (!targetCollection) return;

  const reporterSnap = await db.doc(`users/${String(data.reportedBy)}`).get();
  const reporterIsAdmin = reporterSnap.data()?.isAdmin === true;

  let shouldDelete = reporterIsAdmin;
  if (!shouldDelete) {
    const existing = await db
      .collection('reports')
      .where('kind', '==', String(data.kind))
      .where('targetId', '==', String(data.targetId))
      .get();
    const uniqueReporters = new Set(existing.docs.map((d) => String(d.data().reportedBy ?? '')));
    shouldDelete = uniqueReporters.size >= REPORT_AUTO_TAKEDOWN_THRESHOLD;
  }

  if (!shouldDelete) return;
  await db.doc(`${targetCollection}/${String(data.targetId)}`).delete().catch(() => undefined);
  await db.collection('moderation').add({
    kind: String(data.kind),
    targetId: String(data.targetId),
    authorId: data.authorId ?? null,
    reason: reporterIsAdmin ? 'admin_report' : 'community_threshold_3',
    at: FieldValue.serverTimestamp(),
  });
  logger.warn('Contenido retirado automáticamente tras reporte', { kind: data.kind, targetId: data.targetId });
});
