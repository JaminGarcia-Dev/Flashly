import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePreferences } from '@/application/preferences-store';
import { useResponsive } from '@/application/use-responsive';
import { brand, radius, space, usePalette } from '@/constants/theme';

import { PressableScale } from './pressable-scale';
import { Txt } from './text';

export type ButtonVariant = 'primary' | 'flash' | 'secondary' | 'tinted' | 'plain' | 'destructive';

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  loading?: boolean;
  /** Texto mientras carga (por ejemplo, "Subiendo…"). */
  loadingLabel?: string;
  disabled?: boolean;
  compact?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

export const Button = ({ title, onPress, variant = 'primary', icon, loading, loadingLabel, disabled, compact, accessibilityHint, style }: ButtonProps) => {
  const c = usePalette();
  const isDark = c.scheme === 'dark';
  const colorVision = usePreferences((s) => s.colorVisionMode);
  const calmMode = usePreferences((s) => s.calmMode);
  const { textMultiplier, isCompact } = useResponsive();
  const customAccessible = colorVision !== 'default' || calmMode;
  const highContrast = colorVision === 'high_contrast';

  const color = {
    primary: customAccessible ? c.onTint : isDark ? '#000000' : '#FFFFFF',
    flash: calmMode || highContrast ? c.onTint : '#000000',
    secondary: c.label,
    tinted: customAccessible ? c.accentText : isDark ? brand.volt : '#000000',
    plain: c.label,
    destructive: c.danger,
  }[variant];

  const background = {
    primary: customAccessible ? c.tint : isDark ? '#FFFFFF' : '#000000',
    flash: calmMode || highContrast ? c.tint : brand.volt,
    secondary: c.fill,
    tinted: c.tintFill,
    plain: 'transparent',
    destructive: c.fill,
  }[variant];

  const baseHeight = compact ? 42 : 52;
  const minHeight = Math.round(baseHeight * (1 + (textMultiplier - 1) * 0.42));
  const horizontalPad = compact ? (isCompact ? space.md : space.lg) : isCompact ? space.lg : space.xl;
  const inactive = disabled || loading;

  const content = (
    <View style={styles.row}>
      {loading ? (
        <View style={styles.iconSlot}>
          <ActivityIndicator color={color} />
        </View>
      ) : icon ? (
        <View style={styles.iconSlot}>{icon}</View>
      ) : null}
      {!loading || loadingLabel ? (
        <Txt variant="headline" color={color} style={styles.buttonText}>
          {loading ? loadingLabel : title}
        </Txt>
      ) : null}
    </View>
  );

  return (
    <PressableScale
      onPress={inactive ? undefined : onPress}
      disabled={inactive}
      haptic={variant === 'plain' ? false : variant === 'flash' ? 'heavy' : 'light'}
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={[{ opacity: disabled ? 0.38 : 1, minWidth: 0, maxWidth: '100%' }, style]}>
      <View
        style={[
          styles.button,
          {
            minHeight,
            paddingHorizontal: horizontalPad,
            paddingVertical: compact ? 8 : 11,
            backgroundColor: background,
          },
          variant === 'flash' && !calmMode && !highContrast && styles.flashButton,
          (variant === 'secondary' || variant === 'tinted' || highContrast) && {
            borderColor: highContrast ? c.accentBorder : c.separator,
            borderWidth: highContrast ? 1.5 : StyleSheet.hairlineWidth,
          },
        ]}>
        {content}
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  button: {
    width: '100%',
    maxWidth: '100%',
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  flashButton: {
    shadowColor: brand.volt,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  buttonText: {
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    maxWidth: '100%',
    minWidth: 0,
    flexShrink: 1,
  },
  iconSlot: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
