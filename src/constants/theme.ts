import { Platform, useColorScheme } from 'react-native';

import { usePreferences, type AccentPreset } from '@/application/preferences-store';
import { getAccessiblePaletteOverrides, isMotionSuppressed } from '@/domain/accessibility';
import { FONT_STYLES, resolveFontFaceForWeight, type FontFaces } from '@/domain/personalization';

/**
 * Identidad visual Flashly: Fusión Threads × Instagram × Google Pixel × iPhone HIG.
 * Diseñado para un público joven y exigente: fondo OLED puro, tipografía editorial,
 * acento Signal Volt / Hyper-Flash (cero clichés de IA) y superficies con curvatura continua.
 */
export const brand = {
  // Acento insignia: Signal Volt / Hyper-Flash (adrenalina, contraste absoluto, moderno)
  volt: '#D4FF00',
  flash: '#D4FF00',
  flashGlow: 'rgba(212, 255, 0, 0.45)',
  flashInk: '#000000',
  
  // Acentos complementarios de alta energía (Instagram & Google)
  coral: '#FF385C',
  azure: '#0066FF',
  mint: '#00E599',
  
  // Monocromáticos puros (Threads & Apple)
  pureBlack: '#000000',
  pureWhite: '#FFFFFF',
  obsidian: '#0A0A0C',
  charcoal: '#121215',
  elevatedDark: '#1A1A1E',
  
  // Compatibilidad hacia atrás
  violet: '#0066FF',
  magenta: '#FF385C',
  pink: '#FF385C',
  amber: '#D4FF00',
  solar: '#FF385C',
  tangerine: '#FF6B00',
  slate: '#121215',
} as const;

/** Gradiente de historias / captura activa (fusión Instagram Sunset + Volt). */
export const gradient = ['#FF385C', '#FF6B00', '#D4FF00'] as const;
export const gradientStory = ['#FF385C', '#833AB4', '#405DE6'] as const;
export const gradientSubtle = ['#1C1C20', '#121215'] as const;
export const gradientDark = ['#1A1A1E', '#0A0A0C'] as const;

/** Colores semánticos de sistema de iOS / Google Pixel. */
export const system = {
  red: '#FF3B30',
  orange: '#FF9500',
  yellow: '#FFCC00',
  green: '#34C759',
  teal: '#30B0C7',
  blue: '#007AFF',
  indigo: '#5856D6',
  purple: '#AF52DE',
  pink: '#FF2D55',
  gray: '#8E8E93',
} as const;

/** Modo Claro: Limpio, espacioso, tipográfico (Threads & Google Studio). */
const light = {
  background: '#FFFFFF',
  card: '#F6F7F9',
  elevated: '#FFFFFF',
  label: '#000000',
  secondary: '#666668',
  tertiary: '#9E9EA2',
  separator: 'rgba(0, 0, 0, 0.07)',
  fill: 'rgba(0, 0, 0, 0.04)',
  tintFill: 'rgba(0, 0, 0, 0.08)',
  bubble: '#F0F1F4',
  success: '#10B981',
  danger: '#EF4444',
  tint: '#000000',
  onTint: '#FFFFFF',
  accentText: '#15803D', // Verde bosque de alto contraste WCAG AA (> 5.5:1)
  accentFill: 'rgba(21, 128, 61, 0.10)',
  accentBorder: 'rgba(21, 128, 61, 0.25)',
  glassBackground: 'rgba(255, 255, 255, 0.82)',
  glassBorder: 'rgba(0, 0, 0, 0.08)',
  media: '#0A0A0C',
  scrim: 'rgba(0, 0, 0, 0.45)',
  scheme: 'light' as 'light' | 'dark',
};

/** Modo Oscuro: True OLED Black (Threads & iOS Pro). */
const dark: typeof light = {
  background: '#000000',
  card: '#121215',
  elevated: '#1A1A1E',
  label: '#FFFFFF',
  secondary: '#A1A1AA',
  tertiary: '#71717A',
  separator: 'rgba(255, 255, 255, 0.08)',
  fill: 'rgba(255, 255, 255, 0.07)',
  tintFill: 'rgba(212, 255, 0, 0.15)',
  bubble: '#18181D',
  success: '#34D399',
  danger: '#F87171',
  tint: '#D4FF00',
  onTint: '#000000',
  accentText: '#D4FF00', // Signal Volt neón vibrante sobre OLED
  accentFill: 'rgba(212, 255, 0, 0.14)',
  accentBorder: 'rgba(212, 255, 0, 0.32)',
  glassBackground: 'rgba(18, 18, 21, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  media: '#0A0A0C',
  scrim: 'rgba(0, 0, 0, 0.75)',
  scheme: 'dark',
};

export type Palette = typeof light;

export const ACCENTS: Record<
  AccentPreset,
  {
    name: string;
    swatch: string;
    light: { accentText: string; accentFill: string; accentBorder: string; tint: string };
    dark: { accentText: string; accentFill: string; accentBorder: string; tint: string; tintFill: string };
  }
> = {
  volt: {
    name: 'Signal Volt',
    swatch: '#D4FF00',
    light: { accentText: '#15803D', accentFill: 'rgba(21, 128, 61, 0.10)', accentBorder: 'rgba(21, 128, 61, 0.25)', tint: '#000000' },
    dark: { accentText: '#D4FF00', accentFill: 'rgba(212, 255, 0, 0.14)', accentBorder: 'rgba(212, 255, 0, 0.32)', tint: '#D4FF00', tintFill: 'rgba(212, 255, 0, 0.15)' },
  },
  cyan: {
    name: 'Electric Cyan',
    swatch: '#00F0FF',
    light: { accentText: '#0284C7', accentFill: 'rgba(2, 132, 199, 0.10)', accentBorder: 'rgba(2, 132, 199, 0.25)', tint: '#0284C7' },
    dark: { accentText: '#00F0FF', accentFill: 'rgba(0, 240, 255, 0.14)', accentBorder: 'rgba(0, 240, 255, 0.32)', tint: '#00F0FF', tintFill: 'rgba(0, 240, 255, 0.15)' },
  },
  magenta: {
    name: 'Neon Magenta',
    swatch: '#FF2A85',
    light: { accentText: '#BE185D', accentFill: 'rgba(190, 24, 93, 0.10)', accentBorder: 'rgba(190, 24, 93, 0.25)', tint: '#BE185D' },
    dark: { accentText: '#FF2A85', accentFill: 'rgba(255, 42, 133, 0.14)', accentBorder: 'rgba(255, 42, 133, 0.32)', tint: '#FF2A85', tintFill: 'rgba(255, 42, 133, 0.15)' },
  },
  emerald: {
    name: 'Mint Emerald',
    swatch: '#00E599',
    light: { accentText: '#047857', accentFill: 'rgba(4, 120, 87, 0.10)', accentBorder: 'rgba(4, 120, 87, 0.25)', tint: '#047857' },
    dark: { accentText: '#00E599', accentFill: 'rgba(0, 229, 153, 0.14)', accentBorder: 'rgba(0, 229, 153, 0.32)', tint: '#00E599', tintFill: 'rgba(0, 229, 153, 0.15)' },
  },
  orange: {
    name: 'Sunset Orange',
    swatch: '#FF6B00',
    light: { accentText: '#C2410C', accentFill: 'rgba(194, 65, 12, 0.10)', accentBorder: 'rgba(194, 65, 12, 0.25)', tint: '#C2410C' },
    dark: { accentText: '#FF6B00', accentFill: 'rgba(255, 107, 0, 0.14)', accentBorder: 'rgba(255, 107, 0, 0.32)', tint: '#FF6B00', tintFill: 'rgba(255, 107, 0, 0.15)' },
  },
  utsv: {
    name: 'Guinda UTSV',
    swatch: '#9F1239',
    light: { accentText: '#9F1239', accentFill: 'rgba(159, 18, 57, 0.10)', accentBorder: 'rgba(159, 18, 57, 0.28)', tint: '#9F1239' },
    dark: { accentText: '#FB7185', accentFill: 'rgba(251, 113, 133, 0.16)', accentBorder: 'rgba(251, 113, 133, 0.35)', tint: '#FB7185', tintFill: 'rgba(251, 113, 133, 0.16)' },
  },
  violet: {
    name: 'Ultra Violet',
    swatch: '#7C5CFF',
    light: { accentText: '#6D28D9', accentFill: 'rgba(109, 40, 217, 0.10)', accentBorder: 'rgba(109, 40, 217, 0.25)', tint: '#6D28D9' },
    dark: { accentText: '#A78BFA', accentFill: 'rgba(167, 139, 250, 0.16)', accentBorder: 'rgba(167, 139, 250, 0.35)', tint: '#A78BFA', tintFill: 'rgba(167, 139, 250, 0.16)' },
  },
  gold: {
    name: 'Amber Gold',
    swatch: '#F59E0B',
    light: { accentText: '#B45309', accentFill: 'rgba(180, 83, 9, 0.10)', accentBorder: 'rgba(180, 83, 9, 0.25)', tint: '#B45309' },
    dark: { accentText: '#FBBF24', accentFill: 'rgba(251, 191, 36, 0.16)', accentBorder: 'rgba(251, 191, 36, 0.35)', tint: '#FBBF24', tintFill: 'rgba(251, 191, 36, 0.16)' },
  },
  rose: {
    name: 'Rosa Chicle',
    swatch: '#FF8FB8',
    light: { accentText: '#BE185D', accentFill: 'rgba(219, 39, 119, 0.10)', accentBorder: 'rgba(219, 39, 119, 0.25)', tint: '#DB2777' },
    dark: { accentText: '#FF8FB8', accentFill: 'rgba(255, 143, 184, 0.16)', accentBorder: 'rgba(255, 143, 184, 0.35)', tint: '#FF8FB8', tintFill: 'rgba(255, 143, 184, 0.16)' },
  },
  sky: {
    name: 'Cielo',
    swatch: '#38BDF8',
    light: { accentText: '#0369A1', accentFill: 'rgba(3, 105, 161, 0.10)', accentBorder: 'rgba(3, 105, 161, 0.25)', tint: '#0369A1' },
    dark: { accentText: '#38BDF8', accentFill: 'rgba(56, 189, 248, 0.16)', accentBorder: 'rgba(56, 189, 248, 0.35)', tint: '#38BDF8', tintFill: 'rgba(56, 189, 248, 0.16)' },
  },
  lime: {
    name: 'Lima',
    swatch: '#84CC16',
    light: { accentText: '#4D7C0F', accentFill: 'rgba(77, 124, 15, 0.10)', accentBorder: 'rgba(77, 124, 15, 0.25)', tint: '#4D7C0F' },
    dark: { accentText: '#A3E635', accentFill: 'rgba(163, 230, 53, 0.16)', accentBorder: 'rgba(163, 230, 53, 0.35)', tint: '#A3E635', tintFill: 'rgba(163, 230, 53, 0.16)' },
  },
  indigo: {
    name: 'Índigo',
    swatch: '#6366F1',
    light: { accentText: '#4338CA', accentFill: 'rgba(67, 56, 202, 0.10)', accentBorder: 'rgba(67, 56, 202, 0.25)', tint: '#4338CA' },
    dark: { accentText: '#818CF8', accentFill: 'rgba(129, 140, 248, 0.16)', accentBorder: 'rgba(129, 140, 248, 0.35)', tint: '#818CF8', tintFill: 'rgba(129, 140, 248, 0.16)' },
  },
  teal: {
    name: 'Turquesa',
    swatch: '#14B8A6',
    light: { accentText: '#0F766E', accentFill: 'rgba(15, 118, 110, 0.10)', accentBorder: 'rgba(15, 118, 110, 0.25)', tint: '#0F766E' },
    dark: { accentText: '#2DD4BF', accentFill: 'rgba(45, 212, 191, 0.16)', accentBorder: 'rgba(45, 212, 191, 0.35)', tint: '#2DD4BF', tintFill: 'rgba(45, 212, 191, 0.16)' },
  },
  mono: {
    name: 'Monocromo',
    swatch: '#A1A1AA',
    light: { accentText: '#18181B', accentFill: 'rgba(24, 24, 27, 0.08)', accentBorder: 'rgba(24, 24, 27, 0.22)', tint: '#18181B' },
    dark: { accentText: '#F4F4F5', accentFill: 'rgba(244, 244, 245, 0.12)', accentBorder: 'rgba(244, 244, 245, 0.30)', tint: '#F4F4F5', tintFill: 'rgba(244, 244, 245, 0.12)' },
  },
};

/** Resuelve el esquema activo respetando la elección guardada del usuario en móvil y Web/PWA. */
export const useResolvedScheme = (): 'light' | 'dark' => {
  const systemScheme = useColorScheme();
  const preference = usePreferences((s) => s.theme);
  if (preference === 'light' || preference === 'dark') return preference;
  return systemScheme === 'dark' ? 'dark' : 'light';
};

export const usePalette = (): Palette => {
  const scheme = useResolvedScheme();
  const accent = usePreferences((s) => s.accent) || 'volt';
  const colorVisionMode = usePreferences((s) => s.colorVisionMode);
  const calmMode = usePreferences((s) => s.calmMode);
  const base = scheme === 'dark' ? dark : light;
  const custom = ACCENTS[accent] ? (scheme === 'dark' ? ACCENTS[accent].dark : ACCENTS[accent].light) : undefined;
  const accessible = getAccessiblePaletteOverrides(scheme, colorVisionMode, calmMode);
  return {
    ...base,
    ...custom,
    ...accessible,
  };
};

/** Devuelve true cuando debe evitarse cualquier animación de rebote o estímulo repetitivo. */
export const useReducedMotion = (): boolean =>
  usePreferences((s) => isMotionSuppressed(s.reduceMotion, s.calmMode));

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heavy: 'Inter_800ExtraBold',
} as const;

/** Escala tipográfica de iOS adaptada a Inter (Inter es más ancha que SF, por eso el tracking negativo). */
export const type = {
  display: { fontFamily: font.heavy, fontSize: 56, lineHeight: 62, letterSpacing: -2 },
  largeTitle: { fontFamily: font.bold, fontSize: 34, lineHeight: 41, letterSpacing: -0.9 },
  title1: { fontFamily: font.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.7 },
  title2: { fontFamily: font.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.45 },
  title3: { fontFamily: font.semibold, fontSize: 20, lineHeight: 25, letterSpacing: -0.35 },
  headline: { fontFamily: font.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3 },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 23, letterSpacing: -0.3 },
  callout: { fontFamily: font.regular, fontSize: 16, lineHeight: 21, letterSpacing: -0.2 },
  subhead: { fontFamily: font.regular, fontSize: 15, lineHeight: 20, letterSpacing: -0.15 },
  footnote: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, letterSpacing: -0.05 },
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0 },
} as const;

export type TypeVariant = keyof typeof type;

export const VARIANT_WEIGHT: Record<TypeVariant, keyof FontFaces> = {
  display: 'heavy',
  largeTitle: 'bold',
  title1: 'bold',
  title2: 'bold',
  title3: 'semibold',
  headline: 'semibold',
  body: 'regular',
  callout: 'regular',
  subhead: 'regular',
  footnote: 'regular',
  caption: 'medium',
};

export { resolveFontFaceForWeight };

/** Devuelve las caras tipográficas activas según la preferencia elegida por el usuario. */
export const useFontFaces = (): FontFaces => {
  const fontStyle = usePreferences((s) => s.fontStyle);
  usePreferences((s) => s.fontsReadyVersion);
  return (FONT_STYLES[fontStyle] ?? FONT_STYLES.inter).faces;
};

/** Factor del modo "Texto grande" de accesibilidad. */
export const LARGE_TEXT_SCALE = 1.18;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { xs: 6, sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

/** Movimiento: resortes fluidos inspirados en las charlas de diseño WWDC de Apple. */
export const motion = {
  spring: {
    snappy: { damping: 20, stiffness: 320, mass: 0.65 },
    gentle: { damping: 24, stiffness: 180, mass: 1 },
    bouncy: { damping: 14, stiffness: 220, mass: 0.75 },
    sheet: { damping: 26, stiffness: 240, mass: 0.9 },
  },
  duration: { fast: 150, base: 240, slow: 380 },
  stagger: 50,
} as const;

/** Sombras difusas multicapa (Apple ambient depth) y halo luminoso para flash (adaptable Web / Nativo). */
export const elevation = {
  card: Platform.select({
    web: { boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.04)' } as any,
    default: { shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  }),
  floating: Platform.select({
    web: { boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.14)' } as any,
    default: { shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  }),
  glow: Platform.select({
    web: { boxShadow: '0px 2px 22px rgba(212, 255, 0, 0.45)' } as any,
    default: { shadowColor: '#D4FF00', shadowOpacity: 0.45, shadowRadius: 22, shadowOffset: { width: 0, height: 2 }, elevation: 6 },
  }),
} as const;
