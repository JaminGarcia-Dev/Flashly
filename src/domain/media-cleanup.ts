export type ParsedCloudinaryAsset = {
  cloudName: string;
  resourceType: 'image' | 'video' | 'raw';
  publicId: string;
};

const CLOUDINARY_HOST_RE = /^res\.cloudinary\.com$/i;
const VERSION_SEGMENT_RE = /^v\d+$/;
const FILE_EXT_RE = /\.[^./]+$/;

/**
 * Extrae `cloudName`, `resourceType` y `publicId` de una URL pública de Cloudinary.
 * Para recursos `image` y `video` omite la extensión; para `raw` conserva la extensión exacta.
 */
export const parseCloudinaryMediaUrl = (rawUrl?: string | null): ParsedCloudinaryAsset | null => {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || !CLOUDINARY_HOST_RE.test(parsed.hostname)) return null;

  const segments = parsed.pathname.split('/').filter(Boolean);
  // Formato esperado: /<cloud_name>/<resource_type>/upload/[transformaciones...]/[v1234/]<public_id>
  if (segments.length < 4) return null;
  const [cloudName, rawResourceType, deliveryType, ...rest] = segments;
  if (deliveryType !== 'upload') return null;
  if (rawResourceType !== 'image' && rawResourceType !== 'video' && rawResourceType !== 'raw') return null;

  let assetSegments = rest;
  const versionIdx = rest.findIndex((seg) => VERSION_SEGMENT_RE.test(seg));
  if (versionIdx >= 0) {
    assetSegments = rest.slice(versionIdx + 1);
  } else {
    // Si no hay segmento de versión, saltamos posibles transformaciones al inicio (ej. "f_jpg,q_auto")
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

export type ParsedFirebaseStorageAsset = {
  bucket: string;
  path: string;
};

/** Indica si una URL corresponde a Firebase Cloud Storage. */
export const isFirebaseStorageUrl = (rawUrl?: string | null): boolean =>
  typeof rawUrl === 'string' &&
  (rawUrl.startsWith('https://firebasestorage.googleapis.com/') ||
    rawUrl.startsWith('https://storage.googleapis.com/'));

/** Extrae `bucket` y `path` de una URL de descarga de Firebase Storage para validar origen antes de borrar. */
export const parseFirebaseStorageAsset = (rawUrl?: string | null): ParsedFirebaseStorageAsset | null => {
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

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Verifica si un `publicId` o ruta de archivo pertenece a las carpetas del propietario indicado. */
export const isUidOwnedAssetPath = (assetPath: string, uid: string): boolean => {
  if (!uid || !assetPath) return false;
  const escapedUid = escapeRegExp(uid);
  return (
    assetPath.startsWith(`flashly/avatars/${uid}/`) ||
    assetPath.startsWith(`stories/${uid}/`) ||
    assetPath.startsWith(`dm/${uid}/`) ||
    new RegExp(`^dm/[^/]+/${escapedUid}/`).test(assetPath) ||
    new RegExp(`^flashly/[0-9]{4}-[0-9]{2}-[0-9]{2}/${escapedUid}/`).test(assetPath)
  );
};

/** Verifica si una ruta corresponde a una portada administrativa de eventos o promociones. */
export const isAdminManagedAssetPath = (assetPath: string, folder: 'events' | 'promotions'): boolean =>
  Boolean(assetPath && assetPath.startsWith(`flashly/${folder}/`));

/** Verifica si una ruta corresponde a adjuntos efímeros del Chat Global del campus. */
export const isCampusChatAssetPath = (assetPath: string): boolean =>
  Boolean(assetPath && assetPath.startsWith('campus-chat/'));

/** Extrae URLs HTTPS adjuntas (`image:...` o `audio:...`) desde un mensaje de Chat Global. */
export const extractCampusChatMediaUrls = (rawText?: string | null): string[] => {
  if (typeof rawText !== 'string') return [];
  const trimmed = rawText.trim();
  if (trimmed.startsWith('image:https://')) return [trimmed.slice('image:'.length).trim()];
  if (trimmed.startsWith('audio:https://')) return [trimmed.slice('audio:'.length).trim()];
  return [];
};
