import type { CampusEvent } from './event';
import type { Moment } from './moment';

export type TextScalePreset = 'normal' | 'large' | 'xlarge';
export type ColorVisionMode = 'default' | 'high_contrast' | 'colorblind_safe';
export type AccessibilityPresetId = 'standard' | 'blind_reader' | 'low_vision' | 'colorblind' | 'calm_autism';

export type AccessibilitySettings = {
  textScale: TextScalePreset;
  colorVisionMode: ColorVisionMode;
  calmMode: boolean;
  reduceMotion: boolean;
  voiceReadAloud: boolean;
  screenReaderHints: boolean;
};

export const TEXT_SCALE_MULTIPLIER: Record<TextScalePreset, number> = {
  normal: 1,
  large: 1.18,
  xlarge: 1.36,
};

/** Devuelve el factor numérico efectivo combinando el preset y la preferencia heredada `largeText`. */
export const getTextScaleMultiplier = (textScale: TextScalePreset, largeText = false): number => {
  const effective: TextScalePreset = textScale !== 'normal' ? textScale : largeText ? 'large' : 'normal';
  return TEXT_SCALE_MULTIPLIER[effective] ?? 1;
};

/** Escala proporcionalmente el tamaño de un ícono para acompañar texto Grande / Extra grande. */
export const scaleIconSize = (baseSize: number, textScale: TextScalePreset, largeText = false): number => {
  const mult = getTextScaleMultiplier(textScale, largeText);
  return Math.round(baseSize * (1 + (mult - 1) * 0.55));
};

export const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilitySettings = {
  textScale: 'normal',
  colorVisionMode: 'default',
  calmMode: false,
  reduceMotion: false,
  voiceReadAloud: false,
  screenReaderHints: false,
};

export type AccessibilityPresetMeta = {
  id: AccessibilityPresetId;
  label: string;
  shortLabel: string;
  summary: string;
  settings: AccessibilitySettings;
};

/**
 * Perfiles sensoriales preconfigurados: permiten adaptar Flashly en un toque
 * (ordenados de mayor a menor complejidad de asistencia visual/cognitiva).
 */
export const ACCESSIBILITY_PRESETS: Record<AccessibilityPresetId, AccessibilityPresetMeta> = {
  blind_reader: {
    id: 'blind_reader',
    label: 'Ciegos / Lector de pantalla',
    shortLabel: 'Ciegos · Voz',
    summary: 'Activa lectura en voz alta, descripciones amplias y movimiento quieto.',
    settings: {
      textScale: 'large',
      colorVisionMode: 'high_contrast',
      calmMode: false,
      reduceMotion: true,
      voiceReadAloud: true,
      screenReaderHints: true,
    },
  },
  low_vision: {
    id: 'low_vision',
    label: 'Baja visión',
    shortLabel: 'Baja visión',
    summary: 'Texto extra grande (+36%), alto contraste WCAG AAA y botón Escuchar.',
    settings: {
      textScale: 'xlarge',
      colorVisionMode: 'high_contrast',
      calmMode: false,
      reduceMotion: true,
      voiceReadAloud: true,
      screenReaderHints: true,
    },
  },
  colorblind: {
    id: 'colorblind',
    label: 'Daltonismo (Okabe-Ito)',
    shortLabel: 'Daltonismo',
    summary: 'Cambia rojo/verde por azul y naranja seguros con bordes e íconos claros.',
    settings: {
      textScale: 'normal',
      colorVisionMode: 'colorblind_safe',
      calmMode: false,
      reduceMotion: false,
      voiceReadAloud: false,
      screenReaderHints: true,
    },
  },
  calm_autism: {
    id: 'calm_autism',
    label: 'Modo Calma (TEA / Sensorial)',
    shortLabel: 'Calma TEA',
    summary: 'Apaga rebotes y neones brillantes; colores suaves y lectura tranquila.',
    settings: {
      textScale: 'large',
      colorVisionMode: 'default',
      calmMode: true,
      reduceMotion: true,
      voiceReadAloud: false,
      screenReaderHints: false,
    },
  },
  standard: {
    id: 'standard',
    label: 'Estándar Flashly',
    shortLabel: 'Estándar',
    summary: 'Diseño original con tema, fuentes y animaciones completas.',
    settings: { ...DEFAULT_ACCESSIBILITY_SETTINGS },
  },
};

export const ACCESSIBILITY_PRESET_ORDER: readonly AccessibilityPresetId[] = [
  'blind_reader',
  'low_vision',
  'colorblind',
  'calm_autism',
  'standard',
];

/** Determina si la configuración actual coincide exactamente con un perfil predefinido. */
export const detectActiveAccessibilityPreset = (s: AccessibilitySettings): AccessibilityPresetId | null => {
  for (const id of ACCESSIBILITY_PRESET_ORDER) {
    const p = ACCESSIBILITY_PRESETS[id].settings;
    if (
      s.textScale === p.textScale &&
      s.colorVisionMode === p.colorVisionMode &&
      s.calmMode === p.calmMode &&
      s.reduceMotion === p.reduceMotion &&
      s.voiceReadAloud === p.voiceReadAloud &&
      s.screenReaderHints === p.screenReaderHints
    ) {
      return id;
    }
  }
  return null;
};

/** Calcula tamaños y espaciado legibles sin distorsionar encabezados largos. */
export const resolveAccessibleTypography = (
  base: { fontSize: number; lineHeight: number; letterSpacing: number },
  textScale: TextScalePreset,
  calmMode: boolean,
) => {
  const mult = TEXT_SCALE_MULTIPLIER[textScale] ?? 1;
  const calmLineBump = calmMode ? 1.08 : 1;
  return {
    fontSize: Math.round(base.fontSize * mult * 10) / 10,
    lineHeight: Math.round(base.lineHeight * mult * calmLineBump * 10) / 10,
    letterSpacing: calmMode || textScale === 'xlarge' ? Math.max(0, base.letterSpacing) : base.letterSpacing,
  };
};

export const isMotionSuppressed = (reduceMotion: boolean, calmMode: boolean): boolean =>
  reduceMotion || calmMode;

export type PaletteOverrides = Partial<{
  background: string;
  card: string;
  elevated: string;
  label: string;
  secondary: string;
  tertiary: string;
  separator: string;
  fill: string;
  tintFill: string;
  bubble: string;
  success: string;
  danger: string;
  tint: string;
  onTint: string;
  accentText: string;
  accentFill: string;
  accentBorder: string;
  glassBackground: string;
  glassBorder: string;
}>;

/** Overrides cromáticos seguros para Alto Contraste AAA, Daltonismo (Okabe-Ito) y Modo Calma TEA. */
export const getAccessiblePaletteOverrides = (
  scheme: 'light' | 'dark',
  colorVisionMode: ColorVisionMode,
  calmMode: boolean,
): PaletteOverrides | null => {
  if (colorVisionMode === 'high_contrast') {
    return scheme === 'dark'
      ? {
          background: '#000000',
          card: '#0D0D10',
          elevated: '#16161B',
          label: '#FFFFFF',
          secondary: '#E4E4E7',
          tertiary: '#D4D4D8',
          separator: 'rgba(255, 255, 255, 0.38)',
          fill: 'rgba(255, 255, 255, 0.14)',
          tintFill: 'rgba(255, 234, 0, 0.22)',
          bubble: '#1A1A22',
          success: '#4ADE80',
          danger: '#FF6B6B',
          tint: '#FFEA00',
          onTint: '#000000',
          accentText: '#FFEA00',
          accentFill: 'rgba(255, 234, 0, 0.20)',
          accentBorder: 'rgba(255, 234, 0, 0.72)',
          glassBackground: 'rgba(13, 13, 16, 0.96)',
          glassBorder: 'rgba(255, 255, 255, 0.44)',
        }
      : {
          background: '#FFFFFF',
          card: '#F4F4F5',
          elevated: '#FFFFFF',
          label: '#000000',
          secondary: '#1F2937',
          tertiary: '#374151',
          separator: 'rgba(0, 0, 0, 0.34)',
          fill: 'rgba(0, 0, 0, 0.08)',
          tintFill: 'rgba(0, 56, 168, 0.14)',
          bubble: '#E5E7EB',
          success: '#0B6B3A',
          danger: '#B91C1C',
          tint: '#0038A8',
          onTint: '#FFFFFF',
          accentText: '#0038A8',
          accentFill: 'rgba(0, 56, 168, 0.12)',
          accentBorder: 'rgba(0, 56, 168, 0.65)',
          glassBackground: 'rgba(255, 255, 255, 0.96)',
          glassBorder: 'rgba(0, 0, 0, 0.35)',
        };
  }

  if (colorVisionMode === 'colorblind_safe') {
    return scheme === 'dark'
      ? {
          success: '#56B4E9', // Azul cielo Okabe-Ito
          danger: '#E69F00', // Ámbar Okabe-Ito (evita confusión rojo-verde)
          tint: '#56B4E9',
          onTint: '#000000',
          tintFill: 'rgba(86, 180, 233, 0.20)',
          accentText: '#56B4E9',
          accentFill: 'rgba(86, 180, 233, 0.16)',
          accentBorder: 'rgba(86, 180, 233, 0.55)',
          separator: 'rgba(255, 255, 255, 0.16)',
        }
      : {
          success: '#0072B2', // Azul profundo Okabe-Ito
          danger: '#D55E00', // Bermellón Okabe-Ito
          tint: '#005A8D',
          onTint: '#FFFFFF',
          tintFill: 'rgba(0, 114, 178, 0.14)',
          accentText: '#005A8D',
          accentFill: 'rgba(0, 114, 178, 0.12)',
          accentBorder: 'rgba(0, 114, 178, 0.45)',
          separator: 'rgba(0, 0, 0, 0.14)',
        };
  }

  if (calmMode) {
    return scheme === 'dark'
      ? {
          background: '#121518',
          card: '#191D22',
          elevated: '#20252C',
          label: '#ECEFF4',
          secondary: '#B0B8C4',
          tertiary: '#7D8794',
          tint: '#88B4B0',
          onTint: '#0F1417',
          tintFill: 'rgba(136, 180, 176, 0.15)',
          accentText: '#9AC5C1',
          accentFill: 'rgba(136, 180, 176, 0.14)',
          accentBorder: 'rgba(136, 180, 176, 0.32)',
          success: '#6FB38E',
          danger: '#D97B7B',
        }
      : {
          background: '#F7F6F2',
          card: '#EFECE6',
          elevated: '#FBF9F5',
          label: '#22262A',
          secondary: '#525A63',
          tertiary: '#707982',
          tint: '#3D6B68',
          onTint: '#FFFFFF',
          tintFill: 'rgba(61, 107, 104, 0.12)',
          accentText: '#355E5B',
          accentFill: 'rgba(61, 107, 104, 0.11)',
          accentBorder: 'rgba(61, 107, 104, 0.28)',
          success: '#2F7D57',
          danger: '#B85050',
        };
  }

  return null;
};

/** Construye una descripción hablada/ARIA clara y completa para eventos y avisos escolares. */
export const buildAccessibleEventAnnouncement = (
  event: Pick<CampusEvent, 'kind' | 'title' | 'description' | 'location' | 'isPermanent'>,
  spanLabel: string,
  placeLabel?: string,
): string => {
  const prefix = event.kind === 'aviso' ? (event.isPermanent ? 'Aviso fijo escolar' : 'Aviso escolar') : 'Evento escolar';
  const parts = [
    `${prefix}: ${event.title}`,
    spanLabel ? `Horario: ${spanLabel}` : '',
    placeLabel || event.location ? `Lugar: ${placeLabel || event.location}` : '',
    event.description ? `Detalle: ${event.description}` : '',
  ].filter(Boolean);
  return `${parts.join('. ')}.`;
};

/** Construye resumen estructurado de un momento diario para lectores de pantalla y síntesis de voz. */
export const buildAccessibleMomentAnnouncement = (
  moment: Pick<Moment, 'authorName' | 'authorGroup' | 'caption' | 'location' | 'late'>,
  timeLabel: string,
): string => {
  const parts = [
    `Momento de ${moment.authorName}`,
    moment.authorGroup ? `grupo ${moment.authorGroup}` : '',
    timeLabel,
    moment.late ? 'publicado tarde' : '',
    moment.location ? `en ${moment.location}` : '',
    moment.caption ? `Descripción: ${moment.caption}` : 'Sin descripción escrita',
  ].filter(Boolean);
  return `${parts.join(', ')}.`;
};
