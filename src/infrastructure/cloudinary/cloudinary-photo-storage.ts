import { Platform } from 'react-native';

import { DomainError } from '@/domain/domain-error';
import { parseCloudinaryMediaUrl } from '@/domain/media-cleanup';
import type { MediaKind, PhotoStorage, PhotoTarget } from '@/domain/ports';
import { sanitizeExternalUrl, validateAttachmentUpload } from '@/domain/url-security';

export type CloudinaryConfig = {
  cloudName: string;
  uploadPreset: string;
  deleteEndpoint?: string;
};
type CloudinaryResponse = { secure_url?: string; error?: { message?: string } };

const UPLOAD_TIMEOUT_MS = 60_000;
const DELETE_TIMEOUT_MS = 12_000;

const MEDIA_META: Record<MediaKind, { resource: string; mime: string; ext: string }> = {
  image: { resource: 'image', mime: 'image/jpeg', ext: 'jpg' },
  audio: { resource: 'video', mime: 'audio/mp4', ext: 'm4a' },
  video: { resource: 'video', mime: 'video/mp4', ext: 'mp4' },
  file: { resource: 'raw', mime: 'application/octet-stream', ext: 'bin' },
};

const MIME_EXT_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'application/pdf': 'pdf',
  'text/plain': 'txt',
};

const resolveUploadDescriptor = (
  target: PhotoTarget,
  kind: MediaKind,
  blobType?: string,
): { fileName: string; mime: string } => {
  const meta = MEDIA_META[kind];
  const fileExt = target.fileName?.split('.').pop()?.trim().toLowerCase();
  const mime = target.mimeType || (blobType && blobType.length > 0 ? blobType : meta.mime);
  const ext = fileExt && /^[a-z0-9]{1,8}$/.test(fileExt) ? fileExt : (MIME_EXT_MAP[mime.toLowerCase()] ?? meta.ext);
  return { fileName: `${target.name}.${ext}`, mime };
};

const fetchWithTimeout = async (
  httpFn: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
  timeoutErrorMessage: string,
  networkErrorMessage: string,
): Promise<Response> => {
  const hasAbort = typeof AbortController === 'function';
  const controller = hasAbort ? new AbortController() : null;
  let timedOut = false;
  const timer = controller
    ? setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs)
    : undefined;
  try {
    return await httpFn(url, controller ? { ...init, signal: controller.signal } : init);
  } catch (error) {
    const aborted = timedOut || (error as { name?: string })?.name === 'AbortError';
    if (aborted) throw new DomainError(timeoutErrorMessage, 'upload-timeout');
    throw new DomainError(networkErrorMessage, 'upload-network');
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
};

/**
 * API de terceros: sube fotos y archivos multimedia a Cloudinary con un "upload preset" sin firma.
 * Si se configura un endpoint seguro (`deleteEndpoint`), también solicita el borrado en servidor.
 * En tests se puede inyectar un http alternativo para no depender de la red.
 */
export class CloudinaryPhotoStorage implements PhotoStorage {
  constructor(
    private readonly config: CloudinaryConfig,
    private readonly http?: typeof fetch,
    private readonly getAuthToken?: () => Promise<string | null>,
  ) {}

  get endpoint(): string {
    return this.endpointFor('image');
  }

  private endpointFor(kind: MediaKind): string {
    return `https://api.cloudinary.com/v1_1/${this.config.cloudName}/${MEDIA_META[kind].resource}/upload`;
  }

  async upload(localUri: string, target: PhotoTarget): Promise<string> {
    return this.uploadMedia(localUri, target, 'image');
  }

  async uploadMedia(localUri: string, target: PhotoTarget, kind: MediaKind): Promise<string> {
    if (localUri.startsWith('https://')) {
      const safe = sanitizeExternalUrl(localUri);
      if (!safe) throw new DomainError('Dirección de archivo inválida.', 'upload-rejected');
      return safe;
    }
    validateAttachmentUpload({
      fileName: target.fileName,
      mimeType: target.mimeType,
      kind,
      maxBytesOverride: target.maxBytes,
    });
    if (this.http) return this.uploadWithFetch(localUri, target, kind);
    if (Platform.OS === 'web' || Boolean(target.webFile) || localUri.startsWith('data:') || localUri.startsWith('blob:')) {
      return this.uploadBrowserBlob(localUri, target, kind);
    }
    return this.uploadWithFileSystem(localUri, target, kind);
  }

  async deleteByUrl(url: string): Promise<void> {
    const parsed = parseCloudinaryMediaUrl(url);
    const endpoint = sanitizeExternalUrl(this.config.deleteEndpoint);
    if (!parsed || !endpoint) return;
    if (parsed.cloudName !== this.config.cloudName) return;

    const httpFn = this.http ?? fetch;
    const token = await this.getAuthToken?.().catch(() => null);
    await fetchWithTimeout(
      httpFn,
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          url,
          publicId: parsed.publicId,
          resourceType: parsed.resourceType,
        }),
      },
      DELETE_TIMEOUT_MS,
      'Tiempo agotado al eliminar el archivo anterior.',
      'No se pudo contactar al servicio de limpieza multimedia.',
    ).catch(() => undefined);
  }

  private async uploadBrowserBlob(localUri: string, target: PhotoTarget, kind: MediaKind): Promise<string> {
    let blob: Blob;
    if (target.webFile) {
      blob = target.webFile;
    } else {
      try {
        const sourceRes = await fetch(localUri);
        blob = await sourceRes.blob();
      } catch {
        throw new DomainError('No se pudo leer el archivo seleccionado en el navegador.', 'upload-network');
      }
    }

    validateAttachmentUpload({
      fileName: target.fileName,
      mimeType: target.mimeType || blob.type,
      sizeBytes: blob.size,
      kind,
      maxBytesOverride: target.maxBytes,
    });
    const descriptor = resolveUploadDescriptor(target, kind, blob.type);
    const form = new FormData();
    form.append('file', blob, descriptor.fileName);
    form.append('upload_preset', this.config.uploadPreset);
    form.append('folder', target.folder);

    const response = await fetchWithTimeout(
      fetch,
      this.endpointFor(kind),
      { method: 'POST', body: form },
      UPLOAD_TIMEOUT_MS,
      'Tiempo agotado al subir el archivo.',
      'Sin conexión. No se pudo subir el archivo.',
    );
    const body = (await response.json().catch(() => ({}))) as CloudinaryResponse;
    if (!response.ok) throw new DomainError(body.error?.message ?? 'Cloudinary rechazó el archivo.', 'upload-rejected');
    const safeUrl = sanitizeExternalUrl(body.secure_url);
    if (!safeUrl) throw new DomainError('Cloudinary no devolvió una dirección HTTPS válida.', 'upload-invalid');
    return safeUrl;
  }

  private uploadWithFileSystem(localUri: string, target: PhotoTarget, kind: MediaKind): Promise<string> {
    const descriptor = resolveUploadDescriptor(target, kind);
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', this.endpointFor(kind));
      xhr.timeout = UPLOAD_TIMEOUT_MS;
      xhr.onload = () => {
        let body: CloudinaryResponse;
        try { body = JSON.parse(xhr.responseText) as CloudinaryResponse; } catch { body = {}; }
        if (xhr.status >= 400)
          return reject(new DomainError(body.error?.message ?? 'Cloudinary rechazó el archivo.', 'upload-rejected'));
        if (!body.secure_url)
          return reject(new DomainError('Cloudinary no devolvió la dirección del archivo.', 'upload-invalid'));
        resolve(body.secure_url);
      };
      xhr.onerror = () => reject(new DomainError('Sin conexión al subir el archivo (XHR).', 'upload-network'));
      xhr.ontimeout = () => reject(new DomainError('Tiempo agotado al subir el archivo.', 'upload-timeout'));

      const form = new FormData();
      form.append('file', { uri: localUri, type: descriptor.mime, name: descriptor.fileName } as unknown as Blob);
      form.append('upload_preset', this.config.uploadPreset);
      form.append('folder', target.folder);
      xhr.send(form);
    });
  }

  private async uploadWithFetch(localUri: string, target: PhotoTarget, kind: MediaKind): Promise<string> {
    const descriptor = resolveUploadDescriptor(target, kind);
    const form = new FormData();
    form.append('file', { uri: localUri, type: descriptor.mime, name: descriptor.fileName } as unknown as Blob);
    form.append('upload_preset', this.config.uploadPreset);
    form.append('folder', target.folder);

    const response = await fetchWithTimeout(
      this.http!,
      this.endpointFor(kind),
      { method: 'POST', body: form },
      UPLOAD_TIMEOUT_MS,
      'Tiempo agotado al subir el archivo.',
      'Sin conexión. No se pudo subir el archivo.',
    );
    const body = (await response.json().catch(() => ({}))) as CloudinaryResponse;
    if (!response.ok) throw new DomainError(body.error?.message ?? 'Cloudinary rechazó el archivo.', 'upload-rejected');
    if (!body.secure_url) throw new DomainError('Cloudinary no devolvió la dirección del archivo.', 'upload-invalid');
    return body.secure_url;
  }
}
