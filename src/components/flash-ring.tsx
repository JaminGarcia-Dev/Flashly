import React, { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';

import { usePreferences } from '@/application/preferences-store';
import { brand, gradient, usePalette } from '@/constants/theme';
import type { WindowPhase } from '@/domain/flash-window';

/** Elemento protagonista de la app: el anillo que anuncia y cuenta la ventana del flash. */
export function FlashRing({ phase, progress = 1, size = 236, stroke = 16, children }: {
  phase: WindowPhase;
  progress?: number;
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
}) {
  const c = usePalette();
  const calmMode = usePreferences((s) => s.calmMode);
  const reduceMotion = usePreferences((s) => s.reduceMotion || s.calmMode);
  const [spin] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (phase !== 'waiting' || reduceMotion) {
      spin.setValue(0);
      return;
    }
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [phase, reduceMotion, spin]);

  useEffect(() => {
    if (phase !== 'open' || reduceMotion) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [phase, pulse, reduceMotion]);

  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const arc = phase === 'waiting' ? 0.72 : phase === 'open' ? Math.max(0.002, progress) : 1;
  const ringAccent = calmMode ? c.tint : brand.flash;
  const strokeColor = phase === 'open' ? ringAccent : phase === 'closed' ? c.tertiary : calmMode ? c.accentText : 'url(#flashGradient)';
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.06] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.42] });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {phase === 'open' && !calmMode ? (
        <Animated.View
          style={{
            position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: ringAccent,
            opacity: reduceMotion ? 0.22 : glowOpacity, transform: [{ scale: reduceMotion ? 1 : glowScale }],
          }}
        />
      ) : null}
      <Animated.View style={{ position: 'absolute', transform: [{ rotate: phase === 'waiting' ? rotate : '0deg' }] }}>
        <Svg width={size} height={size}>
          <Defs>
            <SvgGradient id="flashGradient" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={gradient[0]} />
              <Stop offset="0.5" stopColor={gradient[1]} />
              <Stop offset="1" stopColor={gradient[2]} />
            </SvgGradient>
          </Defs>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.fill} strokeWidth={stroke} fill="none" />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={strokeColor}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={circumference * (1 - arc)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
      </Animated.View>
      {children}
    </View>
  );
}
