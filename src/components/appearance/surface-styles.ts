import { StyleSheet, type ViewStyle } from 'react-native';

import type { Palette } from '@/constants/theme';
import {
  BUBBLE_GRADIENTS,
  type CardStyleId,
  type ChatBubbleStyleId,
  type ProfileCardStyleId,
} from '@/domain/personalization';

const PROFILE_CARD_PADDING = 16; // Equivalente a space.lg; evita importar theme en tiempo de ejecución.
const VOLT_CONTRAST_BUBBLE_BG = '#0066FF'; // Equivalente a brand.violet para mantener contraste blanco.

export type ChatBubbleTheme = {
  gradientColors?: readonly [string, string];
  bubbleStyle: ViewStyle;
  textColor: string;
  subtleTextColor: string;
};

/** Calcula el estilo de superficie de tarjetas (relleno, borde o cristal) según preferencias de apariencia. */
export const getCardSurfaceStyle = (
  cardStyle: CardStyleId,
  c: Palette,
  options?: { defaultBackground?: string; showDefaultBorder?: boolean },
): ViewStyle => {
  if (cardStyle === 'outline') {
    return { backgroundColor: 'transparent', borderColor: c.accentBorder, borderWidth: 1.5 };
  }
  if (cardStyle === 'glass') {
    return { backgroundColor: c.fill, borderColor: c.glassBorder, borderWidth: 1 };
  }
  const base: ViewStyle = { backgroundColor: options?.defaultBackground ?? c.card };
  if (options?.showDefaultBorder === false) {
    return base;
  }
  return { ...base, borderColor: c.separator, borderWidth: StyleSheet.hairlineWidth };
};

/** Calcula el acabado visual de la tarjeta pública o personal de perfil. */
export const getProfileCardFinishStyle = (
  cardStyle: ProfileCardStyleId | undefined,
  c: Palette,
  options?: { padded?: boolean },
): ViewStyle | undefined => {
  const paddingBox: ViewStyle | undefined = options?.padded
    ? { padding: PROFILE_CARD_PADDING, borderRadius: 20 }
    : undefined;
  if (cardStyle === 'volt') {
    return { ...paddingBox, borderWidth: 2, borderColor: c.accentBorder, backgroundColor: c.card };
  }
  if (cardStyle === 'glass') {
    return { ...paddingBox, backgroundColor: c.fill, borderWidth: 1, borderColor: c.glassBorder };
  }
  if (cardStyle === 'minimal') {
    return { borderWidth: 0 };
  }
  return undefined;
};

/** Calcula colores, bordes y degradado de burbujas propias de chat de forma consistente en toda la app. */
export const getChatBubbleTheme = (
  bubbleStyle: ChatBubbleStyleId,
  accentSwatch: string,
  c: Palette,
): ChatBubbleTheme => {
  const gradientColors = BUBBLE_GRADIENTS[bubbleStyle];
  if (gradientColors) {
    return {
      gradientColors,
      bubbleStyle: { backgroundColor: gradientColors[0] },
      textColor: '#FFFFFF',
      subtleTextColor: 'rgba(255,255,255,0.68)',
    };
  }
  if (bubbleStyle === 'neon') {
    return {
      bubbleStyle: { backgroundColor: c.accentFill, borderWidth: 1.5, borderColor: c.accentBorder },
      textColor: c.label,
      subtleTextColor: c.secondary,
    };
  }
  if (bubbleStyle === 'outline') {
    return {
      bubbleStyle: {
        backgroundColor: 'transparent',
        borderWidth: 1.5,
        borderColor: accentSwatch === '#D4FF00' ? c.accentText : accentSwatch,
      },
      textColor: c.label,
      subtleTextColor: c.secondary,
    };
  }
  if (bubbleStyle === 'minimal') {
    return {
      bubbleStyle: { backgroundColor: c.fill, borderWidth: 1, borderColor: c.separator },
      textColor: c.label,
      subtleTextColor: c.secondary,
    };
  }
  return {
    bubbleStyle: { backgroundColor: accentSwatch === '#D4FF00' ? VOLT_CONTRAST_BUBBLE_BG : accentSwatch },
    textColor: '#FFFFFF',
    subtleTextColor: 'rgba(255,255,255,0.68)',
  };
};
