import type { MediaKind, PhotoStorage, PhotoTarget } from '@/domain/ports';

/** En modo demostración el archivo se queda en el teléfono: la "URL" es la ruta local. */
export class LocalPhotoStorage implements PhotoStorage {
  readonly deletedUrls: string[] = [];

  async upload(localUri: string): Promise<string> {
    return localUri;
  }

  async uploadMedia(localUri: string, _target: PhotoTarget, _kind: MediaKind): Promise<string> {
    return localUri;
  }

  async deleteByUrl(url: string): Promise<void> {
    if (url) this.deletedUrls.push(url);
  }
}
