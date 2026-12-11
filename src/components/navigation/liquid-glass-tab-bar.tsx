import { BlurView } from 'expo-blur';
import { Compass, Flame, Sparkles, User } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { LayoutChangeEvent, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { usePreferences } from '@/application/preferences-store';
import { useResponsive } from '@/application/use-responsive';
import { playHaptic, Txt } from '@/components/ui';
import { useReducedMotion, elevation, motion, usePalette } from '@/constants/theme';

export type LiquidGlassTabBarProps = {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  descriptors?: Record<string, any>;
  navigation: any;
};

export const LiquidGlassTabBar = ({ state, descriptors: _descriptors, navigation }: LiquidGlassTabBarProps) => {
  const c = usePalette();
  const reduceMotion = useReducedMotion();
  const screenReaderHints = usePreferences((s) => s.screenReaderHints);
  const { width, tabBarBottom, tabBarHeight, tabBarInsetX, iconSize, textMultiplier } = useResponsive();
  const isDark = c.scheme === 'dark';

  const tabWidth = useSharedValue(0);
  const indicatorX = useSharedValue(6);

  useEffect(() => {
    const w = tabWidth.get();
    if (w > 0) {
      indicatorX.set(reduceMotion ? 6 + state.index * w : withSpring(6 + state.index * w, motion.spring.snappy));
    }
  }, [indicatorX, reduceMotion, state.index, tabWidth]);

  const onContainerLayout = (e: LayoutChangeEvent) => {
    const totalWidth = e.nativeEvent.layout.width;
    const usableWidth = totalWidth - 12; // Resta 6px de padding a cada lado
    const singleWidth = usableWidth / state.routes.length;
    tabWidth.set(singleWidth);
    indicatorX.set(6 + state.index * singleWidth);
  };

  const indicatorStyle = useAnimatedStyle(() => ({
    width: tabWidth.value > 0 ? tabWidth.value : '30%',
    transform: [{ translateX: indicatorX.value }],
  }));

  const glyphSize = iconSize(20);
  const getIcon = (routeName: string, isFocused: boolean) => {
    const iconColor = isFocused ? (isDark ? '#000000' : '#FFFFFF') : c.secondary;

    switch (routeName) {
      case 'today':
        return isFocused ? (
          <Flame size={glyphSize} color={iconColor} fill={iconColor} />
        ) : (
          <Flame size={glyphSize} color={iconColor} />
        );
      case 'discover':
        return <Compass size={glyphSize} color={iconColor} />;
      case 'profile':
        return isFocused ? (
          <User size={glyphSize} color={iconColor} fill={iconColor} />
        ) : (
          <User size={glyphSize} color={iconColor} />
        );
      default:
        return <Sparkles size={glyphSize} color={iconColor} />;
    }
  };

  const getLabel = (routeName: string) => {
    switch (routeName) {
      case 'today':
        return 'Hoy';
      case 'discover':
        return 'Descubrir';
      case 'profile':
        return 'Perfil';
      default:
        return routeName;
    }
  };

  const indicatorHeight = Math.max(46, tabBarHeight - 14);
  const labelFontSize = textMultiplier >= 1.3 ? 12.5 : textMultiplier > 1.05 ? 11.8 : 11;

  return (
    <View style={[styles.wrapper, { bottom: tabBarBottom, left: tabBarInsetX, right: tabBarInsetX }]} pointerEvents="box-none">
      <View
        style={[
          styles.container,
          {
            height: tabBarHeight,
            maxWidth: width >= 560 ? 460 : '100%',
            borderRadius: tabBarHeight / 2,
            backgroundColor: isDark ? 'rgba(20, 20, 24, 0.92)' : 'rgba(255, 255, 255, 0.94)',
            borderColor: c.glassBorder,
          },
          Platform.OS === 'android' && { elevation: 12 },
          c.scheme === 'light' && elevation.floating,
        ]}
        onLayout={onContainerLayout}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={85} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        ) : null}

        {/* Indicador deslizante blindado con left: 0 absoluto */}
        <Animated.View
          style={[
            styles.sliderIndicator,
            {
              height: indicatorHeight,
              borderRadius: indicatorHeight / 2,
              backgroundColor: isDark ? c.accentText : '#000000',
            },
            indicatorStyle,
          ]}
        />

        {state.routes.map((route: { key: string; name: string }, index: number) => {
          const isFocused = state.index === index;

          const onPress = () => {
            playHaptic('selection');
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityLabel={`Pestaña ${getLabel(route.name)}`}
              accessibilityHint={screenReaderHints ? `Abre la sección ${getLabel(route.name)}` : undefined}
              accessibilityState={{ selected: isFocused }}
              style={styles.tabButton}>
              {getIcon(route.name, isFocused)}
              <Txt
                variant="caption"
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  {
                    fontSize: labelFontSize,
                    lineHeight: Math.round(labelFontSize * 1.25),
                    color: isFocused
                      ? isDark
                        ? '#000000'
                        : '#FFFFFF'
                      : c.secondary,
                    fontWeight: isFocused ? '800' : '600',
                  },
                ]}>
                {getLabel(route.name)}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 100,
  },
  container: {
    flexDirection: 'row',
    width: '100%',
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  sliderIndicator: {
    position: 'absolute',
    left: 0,
    top: 7,
    height: 50,
    borderRadius: 25,
    zIndex: 1,
  },
  tabButton: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 4,
    zIndex: 5,
  },
  tabLabel: {
    fontSize: 11,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
});
