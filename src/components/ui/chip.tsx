import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useResponsive } from '@/application/use-responsive';
import { brand, radius, space, usePalette } from '@/constants/theme';

import { PressableScale } from './pressable-scale';
import { Txt } from './text';

/** Etiqueta informativa (grupo, "Tarde", estado de un evento) adaptable a texto ampliado. */
export const Chip = ({ label, color, textColor, icon, style }: { label: string; color?: string; textColor?: string; icon?: React.ReactNode; style?: StyleProp<ViewStyle> }) => {
  const c = usePalette();
  const { textMultiplier } = useResponsive();
  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: color ?? c.fill,
          minHeight: Math.round(24 * (1 + (textMultiplier - 1) * 0.4)),
        },
        style,
      ]}>
      {icon ? <View style={styles.iconSlot}>{icon}</View> : null}
      <Txt variant="caption" color={textColor ?? c.secondary} style={styles.chipText}>
        {label}
      </Txt>
    </View>
  );
};

type ChoiceChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  /** Variante para fondos oscuros (cámara). */
  onDark?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Opción seleccionable con un toque que envuelve y escala su altura sin recortar texto ni íconos. */
export const ChoiceChip = ({ label, selected, onPress, icon, disabled, onDark, style }: ChoiceChipProps) => {
  const c = usePalette();
  const { textMultiplier } = useResponsive();
  const idle = onDark ? 'rgba(255,255,255,0.16)' : c.fill;
  const idleText = onDark ? 'rgba(255,255,255,0.85)' : c.label;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      haptic="selection"
      scaleTo={0.94}
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: !!disabled }}
      style={[
        styles.choice,
        {
          minHeight: Math.round(36 * (1 + (textMultiplier - 1) * 0.45)),
          backgroundColor: selected ? (onDark ? brand.violet : c.tint) : idle,
          opacity: disabled ? 0.35 : 1,
        },
        style,
      ]}>
      {icon ? <View style={styles.iconSlot}>{icon}</View> : null}
      <Txt variant="subhead" color={selected ? (onDark ? '#FFFFFF' : c.onTint) : idleText} style={styles.choiceText}>
        {label}
      </Txt>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  chipText: { flexShrink: 1 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    maxWidth: '100%',
  },
  choiceText: { flexShrink: 1, textAlign: 'center' },
  iconSlot: { flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
});
