import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { radius, space } from '@/constants/theme';
import { getStampById, type FlashStamp } from '@/domain/flash-stamp';

import { PixelIcon, PressableScale, Txt } from '../ui';

type StampViewProps = {
  stamp?: FlashStamp;
  stampId?: string;
  size?: 'small' | 'medium' | 'large';
  onPress?: () => void;
  interactive?: boolean;
};

const SIZES = {
  small: { icon: 24, paddingVertical: 6, paddingHorizontal: 10, fontSize: 11, badgeRadius: radius.md },
  medium: { icon: 38, paddingVertical: 10, paddingHorizontal: 14, fontSize: 13, badgeRadius: radius.lg },
  large: { icon: 54, paddingVertical: 14, paddingHorizontal: 18, fontSize: 15, badgeRadius: radius.xl },
};

/**
 * FlashStamp: Sello / Calcomanía digital con estética universitaria y glifo Pixel Art.
 * Diseñado con aspecto físico flotante (estilo Sticker de WhatsApp / iMessage).
 */
export const StampView = ({ stamp: propStamp, stampId, size = 'medium', onPress, interactive = false }: StampViewProps) => {
  const stamp = propStamp ?? (stampId ? getStampById(stampId) : undefined);
  const cfg = SIZES[size];

  if (!stamp) {
    return null;
  }

  const content = (
    <Animated.View entering={ZoomIn.springify().damping(14)} style={[styles.stampContainer]}>
      <LinearGradient
        colors={[stamp.bgGradient[0], stamp.bgGradient[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.badge,
          {
            paddingVertical: cfg.paddingVertical,
            paddingHorizontal: cfg.paddingHorizontal,
            borderRadius: cfg.badgeRadius,
            shadowColor: stamp.badgeColor,
          },
        ]}>
        {/* Halo / Reflejo sutil superior */}
        <View style={styles.glossHighlight} />

        {/* Glifo Pixel Art Artesanal */}
        <View style={styles.iconWrapper}>
          <PixelIcon name={stamp.iconName} size={cfg.icon} />
        </View>

        {/* Lema universitario / Leyenda */}
        <View style={styles.captionWrapper}>
          <Txt
            variant="headline"
            style={[
              styles.captionText,
              {
                fontSize: cfg.fontSize,
                lineHeight: cfg.fontSize * 1.25,
              },
            ]}>
            {stamp.caption}
          </Txt>
          <Txt variant="caption" style={[styles.nameTag, { color: 'rgba(255,255,255,0.82)' }]}>
            {stamp.name}
          </Txt>
        </View>
      </LinearGradient>
    </Animated.View>
  );

  if (interactive || onPress) {
    return (
      <PressableScale onPress={onPress} haptic="medium" scaleTo={0.92}>
        {content}
      </PressableScale>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  stampContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
    overflow: 'hidden',
  },
  glossHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '42%',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    borderRadius: radius.md,
    padding: 6,
  },
  captionWrapper: {
    flexShrink: 1,
    justifyContent: 'center',
  },
  captionText: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: -0.2,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  nameTag: {
    fontWeight: '600',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
});
