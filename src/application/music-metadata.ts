import { cleanMusicUrl, detectMusicPlatform } from '@/domain/personalization';

export type ResolvedMusicMetadata = {
  title?: string;
  artist?: string;
  cleanUrl: string;
};

const metadataCache = new Map<string, ResolvedMusicMetadata | null>();

const normalizeChannelArtist = (raw?: string): string | undefined => {
  if (!raw) return undefined;
  const cleaned = raw.replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim();
  return cleaned || undefined;
};

const splitOembedTitle = (rawTitle: string, rawAuthor?: string): { title: string; artist?: string } => {
  const title = rawTitle.trim();
  const sep = title.includes(' - ') ? ' - ' : title.includes(' — ') ? ' — ' : null;
  if (sep) {
    const idx = title.indexOf(sep);
    const left = title.slice(0, idx).trim();
    const right = title.slice(idx + sep.length).trim();
    if (left && right) {
      // YouTube suele formatear "Artista - Canción".
      return { title: right, artist: left };
    }
  }
  return { title, artist: normalizeChannelArtist(rawAuthor) };
};

const extractAppleTrackId = (url: string): string | null => {
  try {
    const parsed = new URL(url);
    const iParam = parsed.searchParams.get('i');
    if (iParam && /^\d+$/.test(iParam)) return iParam;
    const match = parsed.pathname.match(/\/(\d{6,})(?:\/|$)/);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
};

const fetchJsonWithTimeout = async <T>(endpoint: string, timeoutMs = 4500): Promise<T | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Busca nombre de canción y artista para enlaces de Spotify, YouTube Music, Apple Music, SoundCloud y más.
 * No lanza errores si la plataforma bloquea CORS o no tiene metadatos disponibles.
 */
export const lookupMusicMetadata = async (rawUrl: string): Promise<ResolvedMusicMetadata | null> => {
  const cleanUrl = cleanMusicUrl(rawUrl);
  if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) return null;
  if (metadataCache.has(cleanUrl)) return metadataCache.get(cleanUrl) ?? null;

  const platform = detectMusicPlatform(cleanUrl);
  let resolved: ResolvedMusicMetadata | null = null;

  if (platform.id === 'apple') {
    const trackId = extractAppleTrackId(cleanUrl);
    if (trackId) {
      const data = await fetchJsonWithTimeout<{
        results?: { trackName?: string; collectionName?: string; artistName?: string }[];
      }>(`https://itunes.apple.com/lookup?id=${encodeURIComponent(trackId)}`);
      const hit = data?.results?.[0];
      if (hit?.trackName || hit?.collectionName) {
        resolved = {
          title: hit.trackName ?? hit.collectionName,
          artist: hit.artistName,
          cleanUrl,
        };
      }
    }
  } else {
    const encoded = encodeURIComponent(cleanUrl);
    const oembedCandidates: string[] = [];
    if (platform.id === 'youtube' || platform.id === 'ytmusic') {
      const normalizedYt = cleanUrl.replace('://music.youtube.com/', '://www.youtube.com/');
      oembedCandidates.push(`https://noembed.com/embed?url=${encodeURIComponent(normalizedYt)}`);
      oembedCandidates.push(`https://www.youtube.com/oembed?url=${encodeURIComponent(normalizedYt)}&format=json`);
    } else {
      oembedCandidates.push(`https://noembed.com/embed?url=${encoded}`);
      if (platform.id === 'spotify') {
        oembedCandidates.push(`https://open.spotify.com/oembed?url=${encoded}`);
      } else if (platform.id === 'soundcloud') {
        oembedCandidates.push(`https://soundcloud.com/oembed?format=json&url=${encoded}`);
      }
    }

    for (const endpoint of oembedCandidates) {
      const data = await fetchJsonWithTimeout<{ title?: string; author_name?: string; error?: string }>(endpoint);
      if (data?.title && !data.error) {
        const split =
          platform.id === 'youtube' || platform.id === 'ytmusic' || platform.id === 'soundcloud'
            ? splitOembedTitle(data.title, data.author_name)
            : { title: data.title.trim(), artist: normalizeChannelArtist(data.author_name) };
        resolved = {
          title: split.title,
          artist: split.artist,
          cleanUrl,
        };
        break;
      }
    }
  }

  metadataCache.set(cleanUrl, resolved);
  return resolved;
};
