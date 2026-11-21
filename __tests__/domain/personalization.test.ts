import { CHAT_TTL_MS, filterActiveChatMessages, type ChatMessage } from '@/domain/chat-message';
import {
  buildSocialUrl,
  cleanMusicUrl,
  detectMusicPlatform,
  encodeTextStoryUri,
  extractSpotifyUrl,
  FONT_STYLE_KEYS,
  FONT_STYLES,
  formatProfileSong,
  normalizeSocialHandle,
  parseProfileSong,
  parseTextStoryBg,
  resolveFontFaceForWeight,
} from '@/domain/personalization';

describe('personalization helpers & ephemeral chat', () => {
  it('codifica y decodifica historias de solo texto con color sólido', () => {
    const uri = encodeTextStoryUri('#7C5CFF');
    expect(uri).toBe('https://flashly.local/text?bg=%237C5CFF');
    expect(parseTextStoryBg(uri)).toBe('#7C5CFF');
    expect(parseTextStoryBg('https://example.com/photo.jpg')).toBeNull();
  });

  it('extrae enlaces válidos de Spotify y normaliza redes sociales', () => {
    expect(extractSpotifyUrl('Escucha esto https://open.spotify.com/track/123?si=abc')).toBe(
      'https://open.spotify.com/track/123?si=abc',
    );
    expect(extractSpotifyUrl('Canción - Artista')).toBeNull();

    expect(normalizeSocialHandle('@mi_usuario')).toBe('mi_usuario');
    expect(normalizeSocialHandle('https://instagram.com/mi_usuario/')).toBe('https://instagram.com/mi_usuario/');
    expect(buildSocialUrl('instagram', '@mi_usuario')).toBe('https://instagram.com/mi_usuario');
    expect(buildSocialUrl('instagram', 'https://instagram.com/mi_usuario/')).toBe('https://instagram.com/mi_usuario/');
    expect(buildSocialUrl('tiktok', 'mi_usuario')).toBe('https://www.tiktok.com/@mi_usuario');
    expect(buildSocialUrl('x', '@mi_usuario')).toBe('https://x.com/mi_usuario');
  });

  it('mantiene solo mensajes del Chat Global dentro de las últimas 24 horas', () => {
    const now = 1_700_000_000_000;
    const base: Omit<ChatMessage, 'id' | 'createdAt'> = {
      authorId: 'u1',
      authorName: 'Ana',
      text: 'Hola campus',
    };
    const recent: ChatMessage = { ...base, id: 'recent', createdAt: now - 1000 };
    const expired: ChatMessage = { ...base, id: 'expired', createdAt: now - CHAT_TTL_MS - 1 };

    const active = filterActiveChatMessages([expired, recent], now);
    expect(active.map((m) => m.id)).toEqual(['recent']);
  });

  it('expone 14 tipografías completas y resuelve cada peso correctamente', () => {
    expect(FONT_STYLE_KEYS).toHaveLength(14);
    for (const key of FONT_STYLE_KEYS) {
      const meta = FONT_STYLES[key];
      expect(meta.id).toBe(key);
      expect(meta.name.length).toBeGreaterThan(0);
      expect(meta.faces.regular.length).toBeGreaterThan(0);
      expect(meta.faces.medium.length).toBeGreaterThan(0);
      expect(meta.faces.semibold.length).toBeGreaterThan(0);
      expect(meta.faces.bold.length).toBeGreaterThan(0);
      expect(meta.faces.heavy.length).toBeGreaterThan(0);
    }

    const poppins = FONT_STYLES.poppins.faces;
    expect(resolveFontFaceForWeight(poppins, '400')).toBe('Poppins_400Regular');
    expect(resolveFontFaceForWeight(poppins, '500')).toBe('Poppins_500Medium');
    expect(resolveFontFaceForWeight(poppins, '600')).toBe('Poppins_600SemiBold');
    expect(resolveFontFaceForWeight(poppins, '700')).toBe('Poppins_700Bold');
    expect(resolveFontFaceForWeight(poppins, '900')).toBe('Poppins_800ExtraBold');
    expect(resolveFontFaceForWeight(poppins, undefined, 'semibold')).toBe('Poppins_600SemiBold');
  });

  it('admite Spotify, YouTube Music y Apple Music con nombre, artista y enlace directo', () => {
    expect(detectMusicPlatform('https://music.youtube.com/watch?v=abc123&si=xyz').name).toBe('YouTube Music');
    expect(detectMusicPlatform('https://music.apple.com/mx/album/dtmf/17870?i=17871').name).toBe('Apple Music');
    expect(detectMusicPlatform('https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=foo').name).toBe('Spotify');

    expect(cleanMusicUrl('https://music.youtube.com/watch?v=abc123&si=xyz&feature=share')).toBe(
      'https://music.youtube.com/watch?v=abc123',
    );
    expect(cleanMusicUrl('https://music.apple.com/mx/album/x/123?i=456&ls=1')).toBe(
      'https://music.apple.com/mx/album/x/123?i=456',
    );

    const encoded = formatProfileSong({
      title: 'Blinding Lights',
      artist: 'The Weeknd',
      url: 'https://music.youtube.com/watch?v=fHI8X4OXluQ&si=tracking',
    });
    const parsed = parseProfileSong(encoded);
    expect(parsed?.title).toBe('Blinding Lights');
    expect(parsed?.artist).toBe('The Weeknd');
    expect(parsed?.platformName).toBe('YouTube Music');
    expect(parsed?.url).toBe('https://music.youtube.com/watch?v=fHI8X4OXluQ');

    const longSaved = formatProfileSong({
      title: 'Un título extremadamente largo que debería acortarse automáticamente antes que el enlace',
      artist: 'Un artista con nombre larguísimo también incluido',
      url: 'https://music.apple.com/mx/album/song-slug/1234567890?i=9876543210',
    });
    expect(longSaved.length).toBeLessThanOrEqual(160);
    expect(longSaved).toContain('https://music.apple.com/mx/album/song-slug/1234567890?i=9876543210');
  });
});
