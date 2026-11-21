import { DomainError } from '@/domain/domain-error';
import type { PhotoCompressor, PhotoStorage, PickedImageAsset, ProfileUpdate } from '@/domain/ports';

export const AVATAR_WIDTH = 480;
const MAX_GIF_BYTES = 8 * 1024 * 1024;

export type ChangeAvatarDeps = {
  compressor: PhotoCompressor;
  photos: PhotoStorage;
  updateProfile: (data: ProfileUpdate) => Promise<void>;
};

const normalizeAsset = (source: string | PickedImageAsset): PickedImageAsset =>
  typeof source === 'string' ? { uri: source } : source;

const hasGifMagicBytes = (bytes: Uint8Array): boolean =>
  bytes.length >= 6 &&
  bytes[0] === 0x47 && // G
  bytes[1] === 0x49 && // I
  bytes[2] === 0x46 && // F
  bytes[3] === 0x38 && // 8
  (bytes[4] === 0x37 || bytes[4] === 0x39) && // 7 or 9
  bytes[5] === 0x61; // a

export const isGifAsset = (source: string | PickedImageAsset): boolean => {
  const asset = normalizeAsset(source);
  const mime = (asset.mimeType || asset.webFile?.type || '').toLowerCase();
  return (
    mime === 'image/gif' ||
    /^data:image\/gif/i.test(asset.uri) ||
    /\.gif(\?.*)?$/i.test(asset.uri) ||
    /\.gif$/i.test(asset.fileName ?? '')
  );
};

/** Detecta GIFs incluso cuando el selector web/móvil omite extensión y MIME type, leyendo la cabecera GIF87a/GIF89a. */
export const detectGifAsset = async (source: string | PickedImageAsset): Promise<boolean> => {
  const asset = normalizeAsset(source);
  if (isGifAsset(asset)) return true;

  try {
    if (asset.webFile && typeof asset.webFile.slice === 'function') {
      const header = await asset.webFile.slice(0, 6).arrayBuffer();
      return hasGifMagicBytes(new Uint8Array(header));
    }
    if (/^(blob:|data:)/i.test(asset.uri) && typeof fetch === 'function') {
      const res = await fetch(asset.uri);
      const blob = await res.blob();
      if (blob.type?.toLowerCase() === 'image/gif') return true;
      if (typeof blob.slice === 'function') {
        const header = await blob.slice(0, 6).arrayBuffer();
        return hasGifMagicBytes(new Uint8Array(header));
      }
    }
  } catch {
    return false;
  }
  return false;
};

/** Caso de uso "Cambiar foto de perfil": comprime imágenes fijas o conserva GIF animado (Pro Legend / Admin). */
export const createChangeAvatar = ({ compressor, photos, updateProfile }: ChangeAvatarDeps) =>
  async (
    uid: string,
    source: string | PickedImageAsset,
    options?: { allowAnimatedGif?: boolean; previousPhotoUrl?: string },
  ): Promise<string> => {
    const asset = normalizeAsset(source);
    const gif = await detectGifAsset(asset);
    if (gif && options?.allowAnimatedGif === false) {
      throw new DomainError(
        'Las fotos de perfil animadas (GIF) son exclusivas de Flashly Pro Legend y administradores.',
        'pro-required',
      );
    }
    const prepared = gif ? asset.uri : await compressor.compress(asset.uri, AVATAR_WIDTH);
    const photoUrl = await photos.upload(prepared, {
      folder: `flashly/avatars/${uid}`,
      name: `avatar-${Date.now()}`,
      ...(gif
        ? {
            fileName: asset.fileName && /\.gif$/i.test(asset.fileName) ? asset.fileName : 'avatar.gif',
            mimeType: 'image/gif',
            webFile: asset.webFile,
            maxBytes: MAX_GIF_BYTES,
          }
        : {}),
    });
    await updateProfile({ photoUrl });
    if (options?.previousPhotoUrl && options.previousPhotoUrl !== photoUrl) {
      await photos.deleteByUrl?.(options.previousPhotoUrl).catch(() => undefined);
    }
    return photoUrl;
  };
