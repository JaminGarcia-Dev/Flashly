import { createChangeAvatar, detectGifAsset, isGifAsset } from '@/application/change-avatar';
import { DomainError } from '@/domain/domain-error';
import type { PhotoTarget } from '@/domain/ports';

const makeHeaderBlob = (header: string, type = ''): Blob => {
  const bytes = Uint8Array.from(header.split('').map((ch) => ch.charCodeAt(0)));
  return {
    type,
    size: bytes.length,
    slice: (start?: number, end?: number) => {
      const sliced = bytes.slice(start, end);
      return {
        arrayBuffer: async () => sliced.buffer.slice(sliced.byteOffset, sliced.byteOffset + sliced.byteLength),
      } as Blob;
    },
  } as unknown as Blob;
};

describe('avatar GIF animado para Pro Legend y Admin', () => {
  const makeDeps = () => {
    const compressor = { compress: jest.fn(async (uri: string, w: number) => `${uri}?w=${w}`) };
    const photos = {
      upload: jest.fn(async (_uri: string, t: PhotoTarget) => `https://cdn.test/${t.folder}/${t.name}.gif`),
      deleteByUrl: jest.fn(async () => undefined),
    };
    const updateProfile = jest.fn(async () => undefined);
    return { compressor, photos, updateProfile };
  };

  it('detecta GIFs por URI blob/file, MIME o nombre de archivo', () => {
    expect(isGifAsset('file://avatar.gif')).toBe(true);
    expect(isGifAsset({ uri: 'blob:https://flashly.app/1234', mimeType: 'image/gif' })).toBe(true);
    expect(isGifAsset({ uri: 'blob:https://flashly.app/1234', mimeType: '', webFile: { type: 'image/gif' } as Blob })).toBe(true);
    expect(isGifAsset({ uri: 'blob:https://flashly.app/1234', fileName: 'anim.GIF' })).toBe(true);
    expect(isGifAsset({ uri: 'file://photo.jpg', mimeType: 'image/jpeg' })).toBe(false);
  });

  it('detecta GIF89a por cabecera binaria cuando el selector omite MIME y extensión', async () => {
    const deps = makeDeps();
    const webFile = makeHeaderBlob('GIF89a...', '');
    const asset = { uri: 'blob:https://flashly.app/sin-extension', mimeType: '', fileName: 'archivo', webFile };

    expect(await detectGifAsset(asset)).toBe(true);
    await createChangeAvatar(deps)('u-pro', asset, { allowAnimatedGif: true });

    expect(deps.compressor.compress).not.toHaveBeenCalled();
    expect(deps.photos.upload).toHaveBeenCalledWith(
      'blob:https://flashly.app/sin-extension',
      expect.objectContaining({
        mimeType: 'image/gif',
        fileName: 'avatar.gif',
        webFile,
      }),
    );
  });

  it('conserva GIF animado sin comprimir para usuarios Pro Legend / Admin', async () => {
    const deps = makeDeps();
    const asset = { uri: 'blob:https://flashly.app/999', mimeType: 'image/gif', fileName: 'flash.gif' };
    const url = await createChangeAvatar(deps)('u-pro', asset, { allowAnimatedGif: true });

    expect(deps.compressor.compress).not.toHaveBeenCalled();
    expect(deps.photos.upload).toHaveBeenCalledWith(
      'blob:https://flashly.app/999',
      expect.objectContaining({
        folder: 'flashly/avatars/u-pro',
        mimeType: 'image/gif',
        fileName: 'flash.gif',
      }),
    );
    expect(deps.updateProfile).toHaveBeenCalledWith({ photoUrl: url });
  });

  it('rechaza GIF si el usuario no es Pro Legend ni administrador', async () => {
    const deps = makeDeps();
    await expect(
      createChangeAvatar(deps)('u-free', { uri: 'file://dance.gif', mimeType: 'image/gif' }, { allowAnimatedGif: false }),
    ).rejects.toThrow(DomainError);
    expect(deps.photos.upload).not.toHaveBeenCalled();
  });

  it('elimina la foto anterior cuando se reemplaza el avatar exitosamente', async () => {
    const deps = makeDeps();
    await createChangeAvatar(deps)('u-1', 'file://nueva.jpg', {
      allowAnimatedGif: false,
      previousPhotoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/flashly/avatars/u-1/old.jpg',
    });

    expect(deps.photos.deleteByUrl).toHaveBeenCalledWith(
      'https://res.cloudinary.com/demo/image/upload/v1/flashly/avatars/u-1/old.jpg',
    );
  });
});
