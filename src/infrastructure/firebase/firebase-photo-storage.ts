import { deleteObject, getDownloadURL, ref, uploadBytes, type FirebaseStorage } from 'firebase/storage';

import { isFirebaseStorageUrl } from '@/domain/media-cleanup';
import type { MediaKind, PhotoStorage, PhotoTarget } from '@/domain/ports';

const toBlob = (uri: string): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(xhr.response as Blob);
    xhr.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    xhr.responseType = 'blob';
    xhr.open('GET', uri, true);
    xhr.send(null);
  });

const META: Record<MediaKind, { ext: string; mime: string }> = {
  image: { ext: 'jpg', mime: 'image/jpeg' },
  audio: { ext: 'm4a', mime: 'audio/mp4' },
  video: { ext: 'mp4', mime: 'video/mp4' },
  file: { ext: 'bin', mime: 'application/octet-stream' },
};

/** Alternativa a Cloudinary: Cloud Storage for Firebase (requiere el plan Blaze). */
export class FirebasePhotoStorage implements PhotoStorage {
  constructor(private readonly storage: FirebaseStorage) {}

  async upload(localUri: string, target: PhotoTarget): Promise<string> {
    return this.uploadMedia(localUri, target, 'image');
  }

  async uploadMedia(localUri: string, target: PhotoTarget, kind: MediaKind): Promise<string> {
    if (localUri.startsWith('https://')) return localUri;
    const meta = META[kind];
    const ext = target.fileName?.split('.').pop()?.trim().toLowerCase() || (target.mimeType === 'image/gif' ? 'gif' : meta.ext);
    const contentType = target.mimeType || meta.mime;
    const reference = ref(this.storage, `${target.folder}/${target.name}.${ext}`);
    const payload = target.webFile ?? (await toBlob(localUri));
    await uploadBytes(reference, payload, { contentType });
    return getDownloadURL(reference);
  }

  async deleteByUrl(url: string): Promise<void> {
    if (!isFirebaseStorageUrl(url)) return;
    try {
      await deleteObject(ref(this.storage, url));
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'storage/object-not-found') return;
    }
  }
}
