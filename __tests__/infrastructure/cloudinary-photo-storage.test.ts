import { DomainError } from '@/domain/domain-error';
import { CloudinaryPhotoStorage } from '@/infrastructure/cloudinary/cloudinary-photo-storage';

class FakeFormData {
  readonly parts: [string, unknown][] = [];
  append(key: string, value: unknown) {
    this.parts.push([key, value]);
  }
}

const reply = (ok: boolean, body: unknown) => ({ ok, json: async () => body }) as unknown as Response;
const config = { cloudName: 'demo-cloud', uploadPreset: 'flashly_unsigned' };
const target = { folder: 'flashly/2026-10-13/u1', name: 'back' as const };

beforeAll(() => {
  (globalThis as unknown as { FormData: unknown }).FormData = FakeFormData;
});

describe('API de terceros: Cloudinary', () => {
  it('envía el preset y la carpeta y devuelve la URL segura', async () => {
    const http = jest.fn<Promise<Response>, [string, RequestInit]>(async () => reply(true, { secure_url: 'https://res.cloudinary.com/x/back.jpg' }));
    const storage = new CloudinaryPhotoStorage(config, http as unknown as typeof fetch);

    await expect(storage.upload('file://back.jpg', target)).resolves.toBe('https://res.cloudinary.com/x/back.jpg');

    const [endpoint, init] = http.mock.calls[0];
    const fields = Object.fromEntries((init.body as unknown as FakeFormData).parts);
    expect(endpoint).toBe('https://api.cloudinary.com/v1_1/demo-cloud/image/upload');
    expect(init.method).toBe('POST');
    expect(fields.upload_preset).toBe('flashly_unsigned');
    expect(fields.folder).toBe('flashly/2026-10-13/u1');
    expect(fields.file).toEqual({ uri: 'file://back.jpg', type: 'image/jpeg', name: 'back.jpg' });
  });

  it('traduce un error de red a un mensaje claro', async () => {
    const http = jest.fn(async () => {
      throw new TypeError('Network request failed');
    });
    const storage = new CloudinaryPhotoStorage(config, http as unknown as typeof fetch);
    await expect(storage.upload('file://back.jpg', target)).rejects.toThrow('Sin conexión');
  });

  it('muestra el motivo cuando Cloudinary rechaza la foto', async () => {
    const http = jest.fn(async () => reply(false, { error: { message: 'Upload preset not found' } }));
    const storage = new CloudinaryPhotoStorage(config, http as unknown as typeof fetch);
    await expect(storage.upload('file://back.jpg', target)).rejects.toThrow('Upload preset not found');
  });

  it('falla si la respuesta no trae la URL', async () => {
    const http = jest.fn(async () => reply(true, {}));
    const storage = new CloudinaryPhotoStorage(config, http as unknown as typeof fetch);
    await expect(storage.upload('file://back.jpg', target)).rejects.toBeInstanceOf(DomainError);
  });

  it('usa el endpoint de video y extensión mp4 cuando kind es video', async () => {
    const http = jest.fn<Promise<Response>, [string, RequestInit]>(async () => reply(true, { secure_url: 'https://res.cloudinary.com/x/clip.mp4' }));
    const storage = new CloudinaryPhotoStorage(config, http as unknown as typeof fetch);

    await expect(storage.uploadMedia('file://clip.mp4', { folder: 'dm/u1', name: '123' }, 'video')).resolves.toBe(
      'https://res.cloudinary.com/x/clip.mp4',
    );

    const [endpoint, init] = http.mock.calls[0];
    const fields = Object.fromEntries((init.body as unknown as FakeFormData).parts);
    expect(endpoint).toBe('https://api.cloudinary.com/v1_1/demo-cloud/video/upload');
    expect(fields.file).toEqual({ uri: 'file://clip.mp4', type: 'video/mp4', name: '123.mp4' });
  });

  it('conserva la extensión y tipo MIME originales cuando se adjuntan en target', async () => {
    const http = jest.fn<Promise<Response>, [string, RequestInit]>(async () =>
      reply(true, { secure_url: 'https://res.cloudinary.com/x/guia.pdf' }),
    );
    const storage = new CloudinaryPhotoStorage(config, http as unknown as typeof fetch);

    await expect(
      storage.uploadMedia(
        'file://guia.pdf',
        { folder: 'dm/u1', name: 'doc1', fileName: 'guia.pdf', mimeType: 'application/pdf' },
        'file',
      ),
    ).resolves.toBe('https://res.cloudinary.com/x/guia.pdf');

    const [endpoint, init] = http.mock.calls[0];
    const fields = Object.fromEntries((init.body as unknown as FakeFormData).parts);
    expect(endpoint).toBe('https://api.cloudinary.com/v1_1/demo-cloud/raw/upload');
    expect(fields.file).toEqual({ uri: 'file://guia.pdf', type: 'application/pdf', name: 'doc1.pdf' });
  });

  it('traduce una petición abortada por tiempo límite a error upload-timeout', async () => {
    const http = jest.fn(async () => {
      const err = new Error('Aborted');
      err.name = 'AbortError';
      throw err;
    });
    const storage = new CloudinaryPhotoStorage(config, http as unknown as typeof fetch);
    await expect(storage.upload('file://back.jpg', target)).rejects.toThrow('Tiempo agotado');
  });

  it('envía deleteByUrl al endpoint configurado con token Bearer cuando coincide el cloudName', async () => {
    const http = jest.fn(async () => reply(true, { ok: true }));
    const storage = new CloudinaryPhotoStorage(
      { ...config, deleteEndpoint: 'https://cleanup.flashly.workers.dev/delete-media' },
      http as unknown as typeof fetch,
      async () => 'firebase-jwt-123',
    );

    await storage.deleteByUrl('https://res.cloudinary.com/demo-cloud/image/upload/v123/flashly/avatars/u1/old.jpg');

    expect(http).toHaveBeenCalledTimes(1);
    const [endpoint, init] = http.mock.calls[0] as unknown as [string, RequestInit];
    expect(endpoint).toBe('https://cleanup.flashly.workers.dev/delete-media');
    expect(init.headers).toEqual(
      expect.objectContaining({
        'Content-Type': 'application/json',
        Authorization: 'Bearer firebase-jwt-123',
      }),
    );
    expect(JSON.parse(String(init.body))).toEqual({
      url: 'https://res.cloudinary.com/demo-cloud/image/upload/v123/flashly/avatars/u1/old.jpg',
      publicId: 'flashly/avatars/u1/old',
      resourceType: 'image',
    });
  });
});
