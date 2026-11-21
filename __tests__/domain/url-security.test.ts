import {
  MAX_UPLOAD_BYTES,
  buildSafeStudentExport,
  sanitizeExternalUrl,
  sanitizeSocialProfileUrl,
  validateAttachmentUpload,
} from '@/domain/url-security';

describe('url-security', () => {
  describe('sanitizeExternalUrl', () => {
    it('acepta URLs HTTPS limpias y normalizadas', () => {
      expect(sanitizeExternalUrl('  https://open.spotify.com/track/123?si=abc  ')).toBe(
        'https://open.spotify.com/track/123?si=abc',
      );
    });

    it('rechaza esquemas peligrosos o inseguros (javascript, data, http, file)', () => {
      expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
      expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
      expect(sanitizeExternalUrl('http://example.com')).toBeNull();
      expect(sanitizeExternalUrl('file:///etc/passwd')).toBeNull();
    });

    it('rechaza credenciales embebidas, caracteres de control y dominios fuera de allowlist', () => {
      expect(sanitizeExternalUrl('https://user:pass@instagram.com/utsv')).toBeNull();
      expect(sanitizeExternalUrl('https://instagram.com/utsv\nmalicious')).toBeNull();
      expect(sanitizeExternalUrl('https://evil.com/track/1', ['spotify.com'])).toBeNull();
      expect(sanitizeExternalUrl('https://open.spotify.com/track/1', ['spotify.com'])).toBe(
        'https://open.spotify.com/track/1',
      );
    });
  });

  describe('sanitizeSocialProfileUrl', () => {
    it('normaliza handles válidos y bloquea URLs de suplantación o esquemas inseguros', () => {
      expect(sanitizeSocialProfileUrl('instagram', '@flashly.utsv')).toBe('https://instagram.com/flashly.utsv');
      expect(sanitizeSocialProfileUrl('tiktok', 'utsv_oficial')).toBe('https://www.tiktok.com/@utsv_oficial');
      expect(sanitizeSocialProfileUrl('x', 'https://x.com/utsv')).toBe('https://x.com/utsv');
      expect(sanitizeSocialProfileUrl('instagram', 'https://evil-phishing.com/login')).toBeNull();
      expect(sanitizeSocialProfileUrl('x', 'javascript:alert(1)')).toBeNull();
    });
  });

  describe('validateAttachmentUpload', () => {
    it('permite archivos multimedia válidos dentro del límite', () => {
      expect(() =>
        validateAttachmentUpload({
          fileName: 'foto.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 2 * 1024 * 1024,
          kind: 'image',
        }),
      ).not.toThrow();
    });

    it('rechaza extensiones o MIME peligrosos y archivos sobre el límite permitido', () => {
      expect(() =>
        validateAttachmentUpload({ fileName: 'payload.html', mimeType: 'text/html', kind: 'file' }),
      ).toThrow(/seguridad/i);
      expect(() =>
        validateAttachmentUpload({ fileName: 'vector.svg', mimeType: 'image/svg+xml', kind: 'image' }),
      ).toThrow(/seguridad/i);
      expect(() =>
        validateAttachmentUpload({
          fileName: 'giant.png',
          mimeType: 'image/png',
          sizeBytes: MAX_UPLOAD_BYTES.image + 1,
          kind: 'image',
        }),
      ).toThrow(/límite/i);
    });
  });

  describe('buildSafeStudentExport', () => {
    it('omite el token push interno del dispositivo en la exportación JSON', () => {
      const exported = buildSafeStudentExport({
        uid: 'u1',
        email: 'a@alumnos.utsv.edu.mx',
        name: 'Ana',
        group: 'TI-5A',
        verified: true,
        expoPushToken: 'ExponentPushToken[secret-device-token]',
      });
      expect('expoPushToken' in exported.profile).toBe(false);
      expect(exported.profile.uid).toBe('u1');
      expect(exported.app).toBe('Flashly UTSV');
    });
  });
});
