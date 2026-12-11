import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePreferences } from '@/application/preferences-store';
import { getCardSurfaceStyle } from '@/components/appearance/surface-styles';
import { elevation, radius, space, usePalette } from '@/constants/theme';

export type CardVariant = 'default' | 'elevated' | 'glass' | 'subtle';

type CardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  variant?: CardVariant;
};

/**
 * Superficie háptica Apple con esquinas continuas (squircle),
 * micro-borde de luz rasante y profundidad en modo oscuro y claro.
 */
export const Card = ({ children, style, padded = true, variant = 'default' }: CardProps) => {
  const c = usePalette();
  const isDark = c.scheme === 'dark';
  const prefCardStyle = usePreferences((s) => s.cardStyle);
  const colorVision = usePreferences((s) => s.colorVisionMode);
  const calmMode = usePreferences((s) => s.calmMode);
  const highContrast = colorVision === 'high_contrast';

  const defaultBg = variant === 'elevated' ? c.elevated : variant === 'subtle' ? c.fill : c.card;
  const effectiveStyle = calmMode && prefCardStyle === 'glass' ? 'filled' : prefCardStyle;
  const cardStyle = getCardSurfaceStyle(effectiveStyle, c, { defaultBackground: defaultBg });

  return (
    <View
      style={[
        styles.card,
        cardStyle,
        highContrast && { borderColor: c.separator, borderWidth: 1.5 },
        !isDark && !calmMode && elevation.card,
        padded && styles.padded,
        style,
      ]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  padded: { padding: space.lg },
});
