/**
 * Presets de personalización de perfil, historias y chats para Flashly.
 */

import { sanitizeExternalUrl, sanitizeSocialProfileUrl } from './url-security';

export type AvatarFrameId = 'default' | 'volt' | 'utsv' | 'neon' | 'sunset' | 'minimal';
export type ProfileBannerId = 'none' | 'utsv' | 'volt' | 'ocean' | 'sunset' | 'midnight';
export type ChatBubbleStyleId = 'classic' | 'gradient' | 'neon' | 'minimal' | 'sunset' | 'ocean' | 'aurora' | 'outline';
export type BubbleShapeId = 'round' | 'soft' | 'square';
export type StoryRingId = 'accent' | 'rainbow' | 'mono';
export type CardStyleId = 'filled' | 'outline' | 'glass';

export type FontStyleId =
  | 'inter'
  | 'plus_jakarta'
  | 'poppins'
  | 'montserrat'
  | 'dm_sans'
  | 'outfit'
  | 'nunito'
  | 'manrope'
  | 'bricolage'
  | 'space_grotesk'
  | 'rubik'
  | 'playfair'
  | 'lora'
  | 'space_mono';

export type FontFaces = {
  regular: string;
  medium: string;
  semibold: string;
  bold: string;
  heavy: string;
};

export type FontStyleMeta = {
  id: FontStyleId;
  name: string;
  vibe: string;
  faces: FontFaces;
};

/** 14 tipografías populares de redes sociales y apps modernas, cada una con sus pesos mapeados. */
export const FONT_STYLES: Record<FontStyleId, FontStyleMeta> = {
  inter: {
    id: 'inter',
    name: 'Inter',
    vibe: 'Estándar Flashly · Threads',
    faces: {
      regular: 'Inter_400Regular',
      medium: 'Inter_500Medium',
      semibold: 'Inter_600SemiBold',
      bold: 'Inter_700Bold',
      heavy: 'Inter_800ExtraBold',
    },
  },
  plus_jakarta: {
    id: 'plus_jakarta',
    name: 'Plus Jakarta',
    vibe: 'Geométrica moderna',
    faces: {
      regular: 'PlusJakartaSans_400Regular',
      medium: 'PlusJakartaSans_500Medium',
      semibold: 'PlusJakartaSans_600SemiBold',
      bold: 'PlusJakartaSans_700Bold',
      heavy: 'PlusJakartaSans_800ExtraBold',
    },
  },
  poppins: {
    id: 'poppins',
    name: 'Poppins',
    vibe: 'Redondeada · TikTok & Reels',
    faces: {
      regular: 'Poppins_400Regular',
      medium: 'Poppins_500Medium',
      semibold: 'Poppins_600SemiBold',
      bold: 'Poppins_700Bold',
      heavy: 'Poppins_800ExtraBold',
    },
  },
  montserrat: {
    id: 'montserrat',
    name: 'Montserrat',
    vibe: 'Clásica · Instagram Stories',
    faces: {
      regular: 'Montserrat_400Regular',
      medium: 'Montserrat_500Medium',
      semibold: 'Montserrat_600SemiBold',
      bold: 'Montserrat_700Bold',
      heavy: 'Montserrat_800ExtraBold',
    },
  },
  dm_sans: {
    id: 'dm_sans',
    name: 'DM Sans',
    vibe: 'Minimalista ultra limpia',
    faces: {
      regular: 'DMSans_400Regular',
      medium: 'DMSans_500Medium',
      semibold: 'DMSans_600SemiBold',
      bold: 'DMSans_700Bold',
      heavy: 'DMSans_800ExtraBold',
    },
  },
  outfit: {
    id: 'outfit',
    name: 'Outfit',
    vibe: 'Estética tech actual',
    faces: {
      regular: 'Outfit_400Regular',
      medium: 'Outfit_500Medium',
      semibold: 'Outfit_600SemiBold',
      bold: 'Outfit_700Bold',
      heavy: 'Outfit_800ExtraBold',
    },
  },
  nunito: {
    id: 'nunito',
    name: 'Nunito',
    vibe: 'Suave y amigable',
    faces: {
      regular: 'Nunito_400Regular',
      medium: 'Nunito_500Medium',
      semibold: 'Nunito_600SemiBold',
      bold: 'Nunito_700Bold',
      heavy: 'Nunito_800ExtraBold',
    },
  },
  manrope: {
    id: 'manrope',
    name: 'Manrope',
    vibe: 'Nítida e institucional',
    faces: {
      regular: 'Manrope_400Regular',
      medium: 'Manrope_500Medium',
      semibold: 'Manrope_600SemiBold',
      bold: 'Manrope_700Bold',
      heavy: 'Manrope_800ExtraBold',
    },
  },
  bricolage: {
    id: 'bricolage',
    name: 'Bricolage',
    vibe: 'Editorial expresiva',
    faces: {
      regular: 'BricolageGrotesque_400Regular',
      medium: 'BricolageGrotesque_500Medium',
      semibold: 'BricolageGrotesque_600SemiBold',
      bold: 'BricolageGrotesque_700Bold',
      heavy: 'BricolageGrotesque_800ExtraBold',
    },
  },
  space_grotesk: {
    id: 'space_grotesk',
    name: 'Space Grotesk',
    vibe: 'Futurista · Ingeniería STEM',
    faces: {
      regular: 'SpaceGrotesk_400Regular',
      medium: 'SpaceGrotesk_500Medium',
      semibold: 'SpaceGrotesk_600SemiBold',
      bold: 'SpaceGrotesk_700Bold',
      heavy: 'SpaceGrotesk_700Bold',
    },
  },
  rubik: {
    id: 'rubik',
    name: 'Rubik',
    vibe: 'Urbana con carácter',
    faces: {
      regular: 'Rubik_400Regular',
      medium: 'Rubik_500Medium',
      semibold: 'Rubik_600SemiBold',
      bold: 'Rubik_700Bold',
      heavy: 'Rubik_800ExtraBold',
    },
  },
  playfair: {
    id: 'playfair',
    name: 'Playfair',
    vibe: 'Elegante serif · Editorial',
    faces: {
      regular: 'PlayfairDisplay_400Regular',
      medium: 'PlayfairDisplay_500Medium',
      semibold: 'PlayfairDisplay_600SemiBold',
      bold: 'PlayfairDisplay_700Bold',
      heavy: 'PlayfairDisplay_800ExtraBold',
    },
  },
  lora: {
    id: 'lora',
    name: 'Lora',
    vibe: 'Literaria y cálida',
    faces: {
      regular: 'Lora_400Regular',
      medium: 'Lora_500Medium',
      semibold: 'Lora_600SemiBold',
      bold: 'Lora_700Bold',
      heavy: 'Lora_700Bold',
    },
  },
  space_mono: {
    id: 'space_mono',
    name: 'Space Mono',
    vibe: 'Máquina de escribir · Dev',
    faces: {
      regular: 'SpaceMono_400Regular',
      medium: 'SpaceMono_400Regular',
      semibold: 'SpaceMono_700Bold',
      bold: 'SpaceMono_700Bold',
      heavy: 'SpaceMono_700Bold',
    },
  },
};

export const FONT_STYLE_KEYS = Object.keys(FONT_STYLES) as FontStyleId[];

/** Resuelve el archivo de fuente cargado correspondiente al `fontWeight` pedido. */
export const resolveFontFaceForWeight = (
  faces: FontFaces,
  weight: string | number | undefined,
  fallback: keyof FontFaces = 'regular',
): string => {
  switch (weight) {
    case '100':
    case '200':
    case '300':
    case '400':
    case 'normal':
    case 100:
    case 200:
    case 300:
    case 400:
      return faces.regular;
    case '500':
    case 500:
      return faces.medium;
    case '600':
    case 600:
      return faces.semibold;
    case '700':
    case 'bold':
    case 700:
      return faces.bold;
    case '800':
    case '900':
    case 800:
    case 900:
      return faces.heavy;
    default:
      return faces[fallback];
  }
};

export type AvatarFrameMeta = {
  id: AvatarFrameId;
  name: string;
  colors: readonly [string, string, ...string[]];
};

export const AVATAR_FRAMES: Record<AvatarFrameId, AvatarFrameMeta> = {
  default: { id: 'default', name: 'Flashly', colors: ['#7C5CFF', '#FF4F8B'] },
  volt: { id: 'volt', name: 'Volt Campus', colors: ['#D4FF00', '#10B981'] },
  utsv: { id: 'utsv', name: 'Orgullo UTSV', colors: ['#9F1239', '#F59E0B'] },
  neon: { id: 'neon', name: 'Cyber Neón', colors: ['#00F0FF', '#7C5CFF'] },
  sunset: { id: 'sunset', name: 'Atardecer', colors: ['#FF6B00', '#FF2A85'] },
  minimal: { id: 'minimal', name: 'Minimal', colors: ['#E4E4E7', '#71717A'] },
};

export type ProfileBannerMeta = {
  id: ProfileBannerId;
  name: string;
  colors: readonly [string, string, ...string[]];
};

export const PROFILE_BANNERS: Record<ProfileBannerId, ProfileBannerMeta> = {
  none: { id: 'none', name: 'Limpio', colors: ['transparent', 'transparent'] },
  utsv: { id: 'utsv', name: 'Guinda UTSV', colors: ['#881337', '#BE123C', '#F59E0B'] },
  volt: { id: 'volt', name: 'Volt Neón', colors: ['#14532D', '#10B981', '#D4FF00'] },
  ocean: { id: 'ocean', name: 'Océano', colors: ['#1E3A8A', '#0284C7', '#00F0FF'] },
  sunset: { id: 'sunset', name: 'Atardecer', colors: ['#7C2D12', '#EA580C', '#FF2A85'] },
  midnight: { id: 'midnight', name: 'Medianoche', colors: ['#09090B', '#312E81', '#7C5CFF'] },
};

export const MOOD_PRESETS: readonly string[] = [
  'En laboratorio',
  'En cafetería',
  'Estudiando',
  'Con música',
  'Disponible',
  'En proyecto',
];

export const SEMESTER_OPTIONS: readonly string[] = [
  '1°', '2°', '3°', '4°', '5°', '6°', '7°', '8°', '9°', '10°', '11°',
];

export type ChatBubbleStyleMeta = {
  id: ChatBubbleStyleId;
  name: string;
};

export const CHAT_BUBBLE_STYLES: Record<ChatBubbleStyleId, ChatBubbleStyleMeta> = {
  classic: { id: 'classic', name: 'Clásico' },
  gradient: { id: 'gradient', name: 'Degradado' },
  neon: { id: 'neon', name: 'Neón' },
  minimal: { id: 'minimal', name: 'Minimal' },
  sunset: { id: 'sunset', name: 'Atardecer' },
  ocean: { id: 'ocean', name: 'Océano' },
  aurora: { id: 'aurora', name: 'Aurora' },
  outline: { id: 'outline', name: 'Contorno' },
};

/** Degradados de las burbujas propias que llevan color fijo. */
export const BUBBLE_GRADIENTS: Partial<Record<ChatBubbleStyleId, readonly [string, string]>> = {
  gradient: ['#0066FF', '#FF385C'],
  sunset: ['#FF6B00', '#FF2A85'],
  ocean: ['#0284C7', '#00E5C8'],
  aurora: ['#7C5CFF', '#00E599'],
};

export const BUBBLE_SHAPES: Record<BubbleShapeId, { id: BubbleShapeId; name: string; radius: number; small: number }> = {
  round: { id: 'round', name: 'Redonda', radius: 22, small: 8 },
  soft: { id: 'soft', name: 'Suave', radius: 16, small: 6 },
  square: { id: 'square', name: 'Cuadrada', radius: 6, small: 3 },
};

export const STORY_RINGS: Record<StoryRingId, { id: StoryRingId; name: string }> = {
  accent: { id: 'accent', name: 'Mi acento' },
  rainbow: { id: 'rainbow', name: 'Arcoíris' },
  mono: { id: 'mono', name: 'Blanco' },
};

export const CARD_STYLES: Record<CardStyleId, { id: CardStyleId; name: string }> = {
  filled: { id: 'filled', name: 'Sólidas' },
  outline: { id: 'outline', name: 'Contorno' },
  glass: { id: 'glass', name: 'Cristal' },
};

export type ProfileCardStyleId = 'classic' | 'volt' | 'minimal' | 'glass';

export const PROFILE_CARD_STYLES: Record<ProfileCardStyleId, { id: ProfileCardStyleId; name: string }> = {
  classic: { id: 'classic', name: 'Clásica' },
  volt: { id: 'volt', name: 'Borde Neón' },
  minimal: { id: 'minimal', name: 'Minimal' },
  glass: { id: 'glass', name: 'Cristal' },
};

export const REACTION_PRESETS: readonly string[] = ['❤️', '🔥', '⚡', '😂', '👏', '🎓'];

export const INTEREST_OPTIONS: readonly string[] = [
  'Gaming',
  'Deportes',
  'Fotografía',
  'Robótica',
  'Música',
  'Diseño',
  'Programación',
  'Lectura',
  'Cocina',
  'Cine',
];

export type SocialLinks = {
  instagram?: string;
  tiktok?: string;
  x?: string;
};

const TEXT_STORY_PREFIX = 'https://flashly.local/text';

export const TEXT_STORY_COLORS: readonly { id: string; name: string; bg: string }[] = [
  { id: 'amber', name: 'Ámbar', bg: '#E3A40F' },
  { id: 'cobalt', name: 'Cobalto', bg: '#1D4ED8' },
  { id: 'violet', name: 'Violeta', bg: '#6D28D9' },
  { id: 'emerald', name: 'Esmeralda', bg: '#047857' },
  { id: 'rose', name: 'Carmín', bg: '#BE123C' },
  { id: 'charcoal', name: 'Carbón', bg: '#18181B' },
];

export const encodeTextStoryUri = (bgColor: string): string =>
  `${TEXT_STORY_PREFIX}?bg=${encodeURIComponent(bgColor)}`;

export const parseTextStoryBg = (mediaUri: string): string | null => {
  if (!mediaUri.startsWith(TEXT_STORY_PREFIX)) return null;
  const query = mediaUri.split('?')[1] ?? '';
  const match = query.match(/(?:^|&)bg=([^&]+)/);
  if (!match) return TEXT_STORY_COLORS[0].bg;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return TEXT_STORY_COLORS[0].bg;
  }
};

export const normalizeSocialHandle = (raw?: string): string => {
  if (!raw) return '';
  return raw.trim().replace(/^@+/, '');
};

export const buildSocialUrl = (network: keyof SocialLinks, raw: string): string | null =>
  sanitizeSocialProfileUrl(network, raw);

export type MusicPlatformId =
  | 'spotify'
  | 'ytmusic'
  | 'youtube'
  | 'apple'
  | 'soundcloud'
  | 'deezer'
  | 'tidal'
  | 'amazon'
  | 'other';

export type MusicPlatformMeta = {
  id: MusicPlatformId;
  name: string;
  color: string;
};

export const MUSIC_PLATFORMS: Record<MusicPlatformId, MusicPlatformMeta> = {
  spotify: { id: 'spotify', name: 'Spotify', color: '#1DB954' },
  ytmusic: { id: 'ytmusic', name: 'YouTube Music', color: '#FF0033' },
  youtube: { id: 'youtube', name: 'YouTube', color: '#FF0000' },
  apple: { id: 'apple', name: 'Apple Music', color: '#FA243C' },
  soundcloud: { id: 'soundcloud', name: 'SoundCloud', color: '#FF5500' },
  deezer: { id: 'deezer', name: 'Deezer', color: '#A238FF' },
  tidal: { id: 'tidal', name: 'Tidal', color: '#00D8FF' },
  amazon: { id: 'amazon', name: 'Amazon Music', color: '#00A8E1' },
  other: { id: 'other', name: 'Música', color: '#7C5CFF' },
};

const TRACKING_QUERY_PARAMS = new Set([
  'si',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'feature',
  'pp',
  'ls',
  'app',
  'fbclid',
  'gclid',
  'igsh',
]);

export const detectMusicPlatform = (url: string): MusicPlatformMeta => {
  const lower = url.toLowerCase();
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    host = lower;
  }
  if (host.includes('spotify.com') || host.includes('spotify.link')) return MUSIC_PLATFORMS.spotify;
  if (host === 'music.youtube.com') return MUSIC_PLATFORMS.ytmusic;
  if (host.includes('youtube.com') || host === 'youtu.be') return MUSIC_PLATFORMS.youtube;
  if (host.includes('music.apple.com') || host.includes('itunes.apple.com')) return MUSIC_PLATFORMS.apple;
  if (host.includes('soundcloud.com')) return MUSIC_PLATFORMS.soundcloud;
  if (host.includes('deezer.com') || host.includes('deezer.page.link')) return MUSIC_PLATFORMS.deezer;
  if (host.includes('tidal.com')) return MUSIC_PLATFORMS.tidal;
  if (host.includes('music.amazon.')) return MUSIC_PLATFORMS.amazon;
  return MUSIC_PLATFORMS.other;
};

/** Limpia parámetros de rastreo manteniendo los parámetros esenciales (?v=... o ?i=...). */
export const cleanMusicUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    for (const key of TRACKING_QUERY_PARAMS) {
      parsed.searchParams.delete(key);
    }
    return parsed.toString();
  } catch {
    return trimmed;
  }
};

export const extractMusicUrl = (text?: string): string | null => {
  if (!text) return null;
  const match = text.match(/https?:\/\/[^\s|]+/i);
  return match ? match[0] : null;
};

export const extractSpotifyUrl = (text?: string): string | null => {
  if (!text) return null;
  const match = text.match(/https?:\/\/open\.spotify\.com\/[^\s|]+/i);
  return match ? match[0] : null;
};

const extractAppleSlugTitle = (url: string): string | null => {
  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/\/(?:album|song)\/([^/]+)\//i);
    if (!match?.[1]) return null;
    const clean = decodeURIComponent(match[1]).replace(/[-_]+/g, ' ').trim();
    if (!clean || /^\d+$/.test(clean)) return null;
    return clean.replace(/\b\w/g, (ch) => ch.toUpperCase());
  } catch {
    return null;
  }
};

const splitTitleAndArtist = (text: string): { title: string; artist: string } => {
  const clean = text.trim();
  if (!clean) return { title: '', artist: '' };
  const sep = clean.includes(' — ') ? ' — ' : clean.includes(' - ') ? ' - ' : null;
  if (!sep) return { title: clean, artist: '' };
  const idx = clean.indexOf(sep);
  const left = clean.slice(0, idx).trim();
  const right = clean.slice(idx + sep.length).trim();
  return { title: left, artist: right };
};

export type ParsedProfileSong = {
  raw: string;
  title: string;
  artist: string;
  url: string | null;
  platform: MusicPlatformId | null;
  platformName: string | null;
  platformColor: string;
};

/** Serializa canción, artista y enlace directo dentro del límite de profileSong sin recortar la URL. */
export const formatProfileSong = (
  input: { title?: string; artist?: string; url?: string },
  maxLength = 160,
): string => {
  const cleanText = (v?: string) => (v ?? '').replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
  let title = cleanText(input.title);
  let artist = cleanText(input.artist);
  const rawUrl = (input.url ?? '').trim();
  const url = rawUrl ? cleanMusicUrl(rawUrl) : '';

  if (!url) {
    if (title && artist) return `${title} — ${artist}`.slice(0, maxLength);
    return (title || artist).slice(0, maxLength);
  }

  const build = (t: string, a: string) => [t, a, url].filter(Boolean).join(' | ');
  let result = build(title, artist);
  if (result.length <= maxLength) return result;

  // Prioriza conservar el enlace completo y acorta artista/título si exceden maxLength.
  const overflow = result.length - maxLength;
  if (artist.length > overflow + 4) {
    artist = `${artist.slice(0, artist.length - overflow - 1).trim()}…`;
    result = build(title, artist);
  }
  if (result.length > maxLength && title.length > 8) {
    const stillOver = result.length - maxLength;
    if (title.length > stillOver + 4) {
      title = `${title.slice(0, title.length - stillOver - 1).trim()}…`;
      result = build(title, artist);
    } else {
      result = build(title, '');
    }
  }
  if (result.length > maxLength) {
    return url.slice(0, maxLength);
  }
  return result;
};

/** Interpreta cualquier profileSong guardado (enlace directo, formato estructurado o texto libre). */
export const parseProfileSong = (raw?: string): ParsedProfileSong | null => {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  if (trimmed.includes(' | ')) {
    const parts = trimmed.split(' | ').map((p) => p.trim()).filter(Boolean);
    const rawUrlPart = parts.find((p) => /^https?:\/\//i.test(p)) ?? null;
    const urlPart = rawUrlPart ? sanitizeExternalUrl(rawUrlPart) : null;
    const textParts = parts.filter((p) => p !== rawUrlPart);
    const title = textParts[0] ?? (urlPart ? extractAppleSlugTitle(urlPart) ?? '' : '');
    const artist = textParts[1] ?? '';
    const platform = urlPart ? detectMusicPlatform(urlPart) : null;
    return {
      raw: trimmed,
      title,
      artist,
      url: urlPart,
      platform: platform?.id ?? null,
      platformName: platform?.name ?? null,
      platformColor: platform?.color ?? MUSIC_PLATFORMS.other.color,
    };
  }

  const url = extractMusicUrl(trimmed);
  if (url) {
    const platform = detectMusicPlatform(url);
    const remaining = trimmed.replace(url, '').trim();
    const { title, artist } = remaining ? splitTitleAndArtist(remaining) : { title: '', artist: '' };
    return {
      raw: trimmed,
      title: title || extractAppleSlugTitle(url) || '',
      artist,
      url,
      platform: platform.id,
      platformName: platform.name,
      platformColor: platform.color,
    };
  }

  const { title, artist } = splitTitleAndArtist(trimmed);
  return {
    raw: trimmed,
    title,
    artist,
    url: null,
    platform: null,
    platformName: null,
    platformColor: MUSIC_PLATFORMS.other.color,
  };
};

const NOTE_TTL_MS = 24 * 60 * 60 * 1000;

export const isProfileNoteActive = (note?: string, updatedAt?: number, now = Date.now()): boolean => {
  if (!note || !note.trim()) return false;
  if (!updatedAt) return true;
  return now - updatedAt < NOTE_TTL_MS;
};
