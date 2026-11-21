import { createHash } from 'node:crypto';
import { getStorage } from 'firebase-admin/storage';
import { logger } from 'firebase-functions';

export type ParsedCloudinaryAsset = {
  cloudName: string;
  resourceType: 'image' | 'video' | 'raw';
  publicId: string;
};

export type ParsedFirebaseStorageAsset = {
  bucket: string;
  path: string;
};

export type MediaDestroyScope =
  | { ownerUid: string }
  | { adminFolder: 'events' | 'promotions' }
  | { campusChat: true };

export type MediaDestroyResult = {
  deleted: string[];
  notFound: string[];
  skipped: string[];
  failed: Array<{ url: string; reason: string }>;
};

type CloudinaryDestroyOutcome = 'deleted' | 'not_found' | 'missing_credentials' | 'wrong_cloud' | 'failed';

const CLOUDINARY_HOST_RE = /^res\.cloudinary\.com$/i;
const VERSION_SEGMENT_RE = /^v\d+$/;
const FILE_EXT_RE = /\.[^./]+$/;

/** Parsea una URL de entrega de Cloudinary a cloudName, resourceType y publicId exactos. */
export const parseCloudinaryAsset = (rawUrl: unknown): ParsedCloudinaryAsset | null => {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || !CLOUDINARY_HOST_RE.test(parsed.hostname)) return null;

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length < 4) return null;
  const [cloudName, rawResourceType, deliveryType, ...rest] = segments;
  if (deliveryType !== 'upload') return null;
  if (rawResourceType !== 'image' && rawResourceType !== 'video' && rawResourceType !== 'raw') return null;

  let assetSegments = rest;
  const versionIdx = rest.findIndex((seg) => VERSION_SEGMENT_RE.test(seg));
  if (versionIdx >= 0) {
    assetSegments = rest.slice(versionIdx + 1);
  } else {
    while (assetSegments.length > 1 && assetSegments[0].includes(',')) {
      assetSegments = assetSegments.slice(1);
    }
  }
  if (assetSegments.length === 0) return null;

  const joined = assetSegments.join('/');
  const publicId = rawResourceType === 'raw' ? joined : joined.replace(FILE_EXT_RE, '');
  if (!publicId) return null;
  return { cloudName, resourceType: rawResourceType, publicId };
};

/** Extrae `bucket` y `path` de una URL de Firebase Storage para validar que coincida con el bucket del proyecto. */
export const parseFirebaseStorageAsset = (rawUrl: unknown): ParsedFirebaseStorageAsset | null => {
  if (typeof rawUrl !== 'string' || !rawUrl.startsWith('https://firebasestorage.googleapis.com/')) return null;
  try {
    const url = new URL(rawUrl.trim());
    const match = url.pathname.match(/^\/v0\/b\/([^/]+)\/o\/(.+)$/);
    if (!match) return null;
    const bucket = decodeURIComponent(match[1]);
    const path = decodeURIComponent(match[2]);
    if (!bucket || !path) return null;
    return { bucket, path };
  } catch {
    return null;
  }
};

/** Extrae URLs HTTPS adjuntas (`image:...` o `audio:...`) desde un mensaje de Chat Global. */
export const extractCampusChatMediaUrls = (rawText: unknown): string[] => {
  if (typeof rawText !== 'string') return [];
  const trimmed = rawText.trim();
  if (trimmed.startsWith('image:https://')) return [trimmed.slice('image:'.length).trim()];
  if (trimmed.startsWith('audio:https://')) return [trimmed.slice('audio:'.length).trim()];
  return [];
};

const destroyCloudinaryAsset = async (asset: ParsedCloudinaryAsset): Promise<CloudinaryDestroyOutcome> => {
  const configuredCloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!apiKey || !apiSecret) {
    logger.warn('Credenciales de Cloudinary no configuradas para borrado remoto', { publicId: asset.publicId });
    return 'missing_credentials';
  }
  if (configuredCloud && configuredCloud !== asset.cloudName) {
    logger.warn('Borrado en Cloudinary omitido: cloudName no coincide', {
      expected: configuredCloud,
      received: asset.cloudName,
    });
    return 'wrong_cloud';
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash('sha1')
    .update(`invalidate=true&public_id=${asset.publicId}&timestamp=${timestamp}${apiSecret}`)
    .digest('hex');

  const form = new URLSearchParams({
    public_id: asset.publicId,
    timestamp: String(timestamp),
    invalidate: 'true',
    api_key: apiKey,
    signature,
  });

  const endpoint = `https://api.cloudinary.com/v1_1/${asset.cloudName}/${asset.resourceType}/destroy`;
  try {
    const res = await fetch(endpoint, { method: 'POST', body: form });
    if (!res.ok) {
      logger.warn('Cloudinary rechazó el borrado del recurso', { publicId: asset.publicId, status: res.status });
      return 'failed';
    }
    const payload = (await res.json().catch(() => ({}))) as { result?: string };
    if (payload.result === 'ok') return 'deleted';
    if (payload.result === 'not found') return 'not_found';
    logger.warn('Respuesta inesperada de Cloudinary al destruir recurso', {
      publicId: asset.publicId,
      result: payload.result ?? null,
    });
    return 'failed';
  } catch (error) {
    logger.warn('Error de red al destruir recurso en Cloudinary', {
      publicId: asset.publicId,
      error: error instanceof Error ? error.message : String(error),
    });
    return 'failed';
  }
};

const escapeRe = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Verifica que el `publicId` o ruta de Storage pertenezca a las carpetas del usuario propietario. */
export const isUidOwnedCloudinaryPublicId = (publicId: string, uid: string): boolean => {
  if (!uid || !publicId) return false;
  const escapedUid = escapeRe(uid);
  return (
    publicId.startsWith(`flashly/avatars/${uid}/`) ||
    publicId.startsWith(`stories/${uid}/`) ||
    publicId.startsWith(`dm/${uid}/`) ||
    new RegExp(`^dm/[^/]+/${escapedUid}/`).test(publicId) ||
    new RegExp(`^flashly/[0-9]{4}-[0-9]{2}-[0-9]{2}/${escapedUid}/`).test(publicId)
  );
};

/** Verifica que la ruta corresponda a una portada administrativa de eventos o promociones. */
export const isAdminManagedAssetPath = (assetPath: string, folder: 'events' | 'promotions'): boolean =>
  Boolean(assetPath && assetPath.startsWith(`flashly/${folder}/`));

/** Verifica que la ruta corresponda a multimedia efímera del Chat Global del campus. */
export const isCampusChatAssetPath = (assetPath: string): boolean =>
  Boolean(assetPath && assetPath.startsWith('campus-chat/'));

const isAllowedByScope = (assetPath: string, scope: MediaDestroyScope): boolean => {
  if ('ownerUid' in scope) return Boolean(scope.ownerUid) && isUidOwnedCloudinaryPublicId(assetPath, scope.ownerUid);
  if ('adminFolder' in scope) return isAdminManagedAssetPath(assetPath, scope.adminFolder);
  if ('campusChat' in scope && scope.campusChat) return isCampusChatAssetPath(assetPath);
  return false;
};

/**
 * Elimina uno o más archivos remotos (Cloudinary o Firebase Storage) exigiendo un alcance obligatorio
 * y devolviendo el resultado confirmado por activo (deleted / notFound / skipped / failed).
 */
export const destroyRemoteMediaUrls = async (
  urls: unknown[],
  scope: MediaDestroyScope,
): Promise<MediaDestroyResult> => {
  const result: MediaDestroyResult = { deleted: [], notFound: [], skipped: [], failed: [] };
  const unique = Array.from(new Set(urls.filter((u): u is string => typeof u === 'string' && u.startsWith('https://'))));
  if (unique.length === 0) return result;

  await Promise.all(
    unique.map(async (url) => {
      const cloudinary = parseCloudinaryAsset(url);
      if (cloudinary) {
        if (!isAllowedByScope(cloudinary.publicId, scope)) {
          logger.warn('Borrado multimedia omitido: fuera del alcance autorizado', {
            publicId: cloudinary.publicId,
            scope,
          });
          result.skipped.push(url);
          return;
        }
        const outcome = await destroyCloudinaryAsset(cloudinary);
        if (outcome === 'deleted') result.deleted.push(url);
        else if (outcome === 'not_found') result.notFound.push(url);
        else if (outcome === 'wrong_cloud') result.skipped.push(url);
        else result.failed.push({ url, reason: outcome });
        return;
      }

      const storageAsset = parseFirebaseStorageAsset(url);
      if (storageAsset) {
        if (!isAllowedByScope(storageAsset.path, scope)) {
          logger.warn('Borrado en Storage omitido: fuera del alcance autorizado', {
            storagePath: storageAsset.path,
            scope,
          });
          result.skipped.push(url);
          return;
        }
        try {
          const bucket = getStorage().bucket();
          if (bucket.name && storageAsset.bucket !== bucket.name) {
            logger.warn('Borrado en Storage omitido: el bucket de origen no coincide con el proyecto', {
              expectedBucket: bucket.name,
              receivedBucket: storageAsset.bucket,
            });
            result.skipped.push(url);
            return;
          }
          await bucket.file(storageAsset.path).delete({ ignoreNotFound: true });
          result.deleted.push(url);
        } catch (error) {
          logger.warn('Error al eliminar objeto en Firebase Storage', {
            storagePath: storageAsset.path,
            error: error instanceof Error ? error.message : String(error),
          });
          result.failed.push({ url, reason: 'storage_delete_failed' });
        }
        return;
      }

      result.skipped.push(url);
    }),
  );

  return result;
};
