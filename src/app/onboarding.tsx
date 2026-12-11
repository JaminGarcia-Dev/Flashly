import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Camera, Compass, GraduationCap, MessageCircle, Play, Sparkles } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/application/session-store';
import { useLang } from '@/application/use-lang';
import { Button, Card, FlashlyLogo, Txt } from '@/components/ui';
import { motion, radius, space, usePalette } from '@/constants/theme';

const IMAGES = [require('@/assets/onboarding/one.png'), require('@/assets/onboarding/two.png'), require('@/assets/onboarding/three.png')];

export default function Onboarding() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { width } = useWindowDimensions();
  const finishOnboarding = useSession((s) => s.finishOnboarding);
  const privacyAccepted = useSession((s) => s.privacyAccepted);
  const enterDemoMode = useSession((s) => s.enterDemoMode);
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList>(null);
  const slides = t.onboarding.slides.map((slide, i) => ({ ...slide, image: IMAGES[i] }));
  const last = index === slides.length - 1;

  useEffect(() => {
    if (demo === '1') {
      if (!privacyAccepted) {
        router.replace('/privacy-gate?next=demo');
      } else {
        enterDemoMode();
        router.replace('/(tabs)/today');
      }
    }
  }, [demo, enterDemoMode, privacyAccepted]);

  const startDemo = () => {
    if (!privacyAccepted) {
      router.replace('/privacy-gate?next=demo');
      return;
    }
    enterDemoMode();
    router.replace('/(tabs)/today');
  };

  const done = async () => {
    await finishOnboarding();
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  };

  const next = () => {
    list.current?.scrollToIndex({ index: index + 1 });
    setIndex(index + 1);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top, paddingBottom: insets.bottom + space.lg }}>
      <View style={styles.top}>
        {!last ? (
          <Pressable onPress={done} hitSlop={12} accessibilityRole="button">
            <Txt variant="callout" color={c.tint}>
              {t.onboarding.skip}
            </Txt>
          </Pressable>
        ) : null}
      </View>
      <FlatList
        ref={list}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.title}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={{ width, paddingHorizontal: space.xxl, alignItems: 'center' }}>
            {item.image ? (
              <Image source={item.image} style={{ width: width - 40, height: width - 40, maxHeight: 380, maxWidth: 380 }} contentFit="contain" />
            ) : (
              <View style={[styles.showcaseBox, { width: Math.min(width - 48, 360), height: Math.min(width - 48, 360) }]}>
                <FlashlyLogo size={54} orientation="horizontal" />
                <View style={styles.showcaseGrid}>
                  <Card style={styles.showcaseTile}>
                    <Camera size={22} color={c.accentText} />
                    <Txt variant="caption" style={{ fontWeight: '700' }}>Cámara dual</Txt>
                  </Card>
                  <Card style={styles.showcaseTile}>
                    <MessageCircle size={22} color={c.accentText} />
                    <Txt variant="caption" style={{ fontWeight: '700' }}>Chat y DMs</Txt>
                  </Card>
                  <Card style={styles.showcaseTile}>
                    <GraduationCap size={22} color={c.accentText} />
                    <Txt variant="caption" style={{ fontWeight: '700' }}>Apoyo Escolar</Txt>
                  </Card>
                  <Card style={styles.showcaseTile}>
                    <Compass size={22} color={c.accentText} />
                    <Txt variant="caption" style={{ fontWeight: '700' }}>Lugares y Estilo</Txt>
                  </Card>
                </View>
                <View style={[styles.showcaseBadge, { backgroundColor: c.accentFill }]}>
                  <Sparkles size={14} color={c.accentText} />
                  <Txt variant="caption" color={c.accentText} style={{ fontWeight: '700' }}>
                    Comunidad universitaria real
                  </Txt>
                </View>
              </View>
            )}
            <Txt variant="title1" center style={{ marginTop: space.xl, maxWidth: 560 }}>
              {item.title}
            </Txt>
            <Txt variant="body" color={c.secondary} center style={{ marginTop: space.md, maxWidth: 560 }}>
              {item.body}
            </Txt>
          </View>
        )}
      />
      <View style={styles.dots}>
        {slides.map((slide, i) => (
          <Animated.View
            key={slide.title}
            layout={LinearTransition.springify().damping(motion.spring.snappy.damping)}
            style={[styles.dot, { backgroundColor: i === index ? c.tint : c.tertiary, width: i === index ? 24 : 8 }]}
          />
        ))}
      </View>
      <View style={{ paddingHorizontal: space.xl, gap: space.sm, width: '100%', maxWidth: 540, alignSelf: 'center' }}>
        <Button
          title={last ? t.onboarding.start : t.onboarding.next}
          onPress={last ? done : next}
        />
        <Button
          title="Probar Modo Demo (sin cuenta)"
          variant="tinted"
          icon={<Play size={16} color={c.tint} />}
          onPress={startDemo}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { height: 44, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: space.xl },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginVertical: space.xl },
  dot: { height: 8, borderRadius: 4 },
  showcaseBox: { justifyContent: 'center', alignItems: 'center', gap: space.lg },
  showcaseGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm, width: '100%' },
  showcaseTile: { width: '47%', alignItems: 'center', gap: space.xs, paddingVertical: space.md, borderRadius: radius.lg },
  showcaseBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill },
});
