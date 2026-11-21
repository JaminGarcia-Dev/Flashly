import {
  extractCampusChatMediaUrls,
  isAdminManagedAssetPath,
  isCampusChatAssetPath,
  isFirebaseStorageUrl,
  isUidOwnedAssetPath,
  parseCloudinaryMediaUrl,
  parseFirebaseStorageAsset,
} from '@/domain/media-cleanup';

describe('Limpieza y parsing de URLs multimedia', () => {
  it('extrae cloudName, resourceType y publicId de una foto en Cloudinary con versión', () => {
    expect(
      parseCloudinaryMediaUrl(
        'https://res.cloudinary.com/demo-cloud/image/upload/v1731690000/flashly/avatars/u1/avatar-123.jpg',
      ),
    ).toEqual({
      cloudName: 'demo-cloud',
      resourceType: 'image',
      publicId: 'flashly/avatars/u1/avatar-123',
    });
  });

  it('omite transformaciones previas y preserva la extensión cuando resourceType es raw', () => {
    expect(
      parseCloudinaryMediaUrl(
        'https://res.cloudinary.com/demo-cloud/image/upload/f_jpg,q_auto/v99/flashly/2026-11-15/u1/back.heic',
      ),
    ).toEqual({
      cloudName: 'demo-cloud',
      resourceType: 'image',
      publicId: 'flashly/2026-11-15/u1/back',
    });

    expect(
      parseCloudinaryMediaUrl('https://res.cloudinary.com/demo-cloud/raw/upload/v42/dm/u1/guia.pdf'),
    ).toEqual({
      cloudName: 'demo-cloud',
      resourceType: 'raw',
      publicId: 'dm/u1/guia.pdf',
    });
  });

  it('devuelve null para URLs externas o inválidas', () => {
    expect(parseCloudinaryMediaUrl('https://evil.example.com/a.jpg')).toBeNull();
    expect(parseCloudinaryMediaUrl('not-a-url')).toBeNull();
    expect(parseCloudinaryMediaUrl(undefined)).toBeNull();
  });

  it('detecta URLs pertenecientes a Firebase Storage', () => {
    expect(isFirebaseStorageUrl('https://firebasestorage.googleapis.com/v0/b/app/o/x.jpg')).toBe(true);
    expect(isFirebaseStorageUrl('https://res.cloudinary.com/demo/image/upload/v1/x.jpg')).toBe(false);
  });

  it('autoriza el borrado solo cuando el activo pertenece al propietario esperado (S1)', () => {
    expect(isUidOwnedAssetPath('flashly/avatars/u1/avatar.jpg', 'u1')).toBe(true);
    expect(isUidOwnedAssetPath('flashly/2026-11-20/u1/back', 'u1')).toBe(true);
    expect(isUidOwnedAssetPath('stories/u1/story-1', 'u1')).toBe(true);
    expect(isUidOwnedAssetPath('dm/u1/file-1', 'u1')).toBe(true);

    // Rechaza referencias de otro usuario o carpetas institucionales
    expect(isUidOwnedAssetPath('flashly/avatars/u2/avatar.jpg', 'u1')).toBe(false);
    expect(isUidOwnedAssetPath('flashly/2026-11-20/u2/back', 'u1')).toBe(false);
    expect(isUidOwnedAssetPath('stories/u10/story-1', 'u1')).toBe(false);
    expect(isUidOwnedAssetPath('flashly/events/event-1', 'u1')).toBe(false);

    // Carpetas administrativas aisladas
    expect(isAdminManagedAssetPath('flashly/events/event-1', 'events')).toBe(true);
    expect(isAdminManagedAssetPath('flashly/promotions/promo-1', 'promotions')).toBe(true);
    expect(isAdminManagedAssetPath('flashly/avatars/u1/avatar', 'events')).toBe(false);

    // Adjuntos DM segmentados por conversación (chatId/uid) y Chat Global
    expect(isUidOwnedAssetPath('dm/u1_u2/u1/archivo.pdf', 'u1')).toBe(true);
    expect(isUidOwnedAssetPath('dm/u1_u2/u1/archivo.pdf', 'u2')).toBe(false);
    expect(isCampusChatAssetPath('campus-chat/u1-1700.jpg')).toBe(true);
    expect(isCampusChatAssetPath('dm/u1/foto.jpg')).toBe(false);
  });

  it('extrae bucket y ruta de Firebase Storage y adjuntos efímeros del Chat Global', () => {
    expect(
      parseFirebaseStorageAsset(
        'https://firebasestorage.googleapis.com/v0/b/flashly-d0034.appspot.com/o/dm%2Fu1_u2%2Fu1%2Fdoc.pdf?alt=media&token=abc',
      ),
    ).toEqual({
      bucket: 'flashly-d0034.appspot.com',
      path: 'dm/u1_u2/u1/doc.pdf',
    });
    expect(parseFirebaseStorageAsset('https://res.cloudinary.com/demo/image/upload/v1/x.jpg')).toBeNull();

    expect(extractCampusChatMediaUrls('image:https://res.cloudinary.com/demo/image/upload/v1/campus-chat/a.jpg')).toEqual([
      'https://res.cloudinary.com/demo/image/upload/v1/campus-chat/a.jpg',
    ]);
    expect(extractCampusChatMediaUrls('audio:https://res.cloudinary.com/demo/video/upload/v1/campus-chat/v.m4a')).toEqual([
      'https://res.cloudinary.com/demo/video/upload/v1/campus-chat/v.m4a',
    ]);
    expect(extractCampusChatMediaUrls('stamp:flash-volt')).toEqual([]);
    expect(extractCampusChatMediaUrls('Hola campus')).toEqual([]);
  });
});
