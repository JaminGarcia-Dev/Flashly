import { BadgeCheck } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

const VERIFIED_COLOR = '#1D9BF0';

type VerifiedBadgeProps = {
  size?: number;
  color?: string;
};

/** Insignia de cuenta verificada para administradores del campus. */
export const VerifiedBadge = ({ size = 16, color = VERIFIED_COLOR }: VerifiedBadgeProps) => (
  <View
    accessibilityLabel="Administrador verificado"
    accessibilityRole="image"
    style={styles.wrap}>
    <BadgeCheck size={size} color="#FFFFFF" fill={color} strokeWidth={2.2} />
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
