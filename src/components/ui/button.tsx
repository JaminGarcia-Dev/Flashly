import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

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
  style?: StyleProp<ViewStyle>;
};

export const Button = ({ title, onPress, variant = 'primary', icon, loading, loadingLabel, disabled, compact, style }: ButtonProps) => {
  const c = usePalette();
  const isDark = c.scheme === 'dark';

  const color = {
    primary: isDark ? '#000000' : '#FFFFFF',
    flash: '#000000',
    secondary: c.label,
    tinted: isDark ? brand.volt : '#000000',
    plain: c.label,
    destructive: c.danger,
  }[variant];

  const background = {
    primary: isDark ? '#FFFFFF' : '#000000',
    flash: brand.volt,
    secondary: c.fill,
    tinted: c.tintFill,
    plain: 'transparent',
    destructive: c.fill,
  }[variant];

  const height = compact ? 42 : 52;
  const inactive = disabled || loading;

  const content = (
    <View style={styles.row}>
      {loading ? <ActivityIndicator color={color} /> : icon}
      {!loading || loadingLabel ? (
        <Txt variant="headline" color={color} numberOfLines={1} style={styles.buttonText}>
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
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={[{ opacity: disabled ? 0.38 : 1 }, style]}>
      <View
        style={[
          styles.button,
          { height, backgroundColor: background },
          variant === 'flash' && styles.flashButton,
          (variant === 'secondary' || variant === 'tinted') && { borderColor: c.separator, borderWidth: StyleSheet.hairlineWidth },
        ]}>
        {content}
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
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
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
