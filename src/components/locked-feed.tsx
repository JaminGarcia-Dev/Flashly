import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Camera, Lock } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useLang } from '@/application/use-lang';
import { useReducedMotion, gradient, radius, space, usePalette } from '@/constants/theme';

import { Button, Card, Txt } from './ui';

const PREVIEW = [require('@/assets/demo/back1.png'), require('@/assets/demo/back3.png')];

/** "Si no publicas, no ves": vista previa desenfocada del feed con la invitación a publicar. */
export const LockedFeed = ({ onPost }: { onPost?: () => void }) => {
  const c = usePalette();
  const reduceMotion = useReducedMotion();
  const { t } = useLang();
  return (
    <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(300)}>
      <View style={{ gap: space.md }}>
        {PREVIEW.map((src, i) => (
          <Card key={i} padded={false} style={styles.preview}>
            <Image source={src} blurRadius={45} style={StyleSheet.absoluteFill} contentFit="cover" />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: c.scheme === 'dark' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.18)' }]} />
          </Card>
        ))}
      </View>
      <View style={styles.overlay} pointerEvents="box-none">
        <Card style={styles.lockCard}>
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.lockIcon}>
            <Lock size={26} color="#FFFFFF" strokeWidth={2.2} />
          </LinearGradient>
          <Txt variant="title3" center>
            {t.today.lockedTitle}
          </Txt>
          <Txt variant="subhead" color={c.secondary} center>
            {t.today.lockedBody}
          </Txt>
          <View style={[styles.openHint, { backgroundColor: c.fill, borderColor: c.separator }]}>
            <Txt variant="caption" color={c.secondary} center>
              ¿No puedes publicar ahora?{' '}
              <Txt variant="caption" color={c.label} style={{ fontWeight: '700' }}>
                Apoyo Escolar UTSV, Historias 24h y Chat del Campus
              </Txt>{' '}
              siguen abiertos sin foto diaria.
            </Txt>
          </View>
          {onPost ? (
            <Button title={t.hero.takePhoto} variant="flash" icon={<Camera size={20} color="#000000" />} onPress={onPost} style={styles.cta} />
          ) : null}
        </Card>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  preview: { overflow: 'hidden', aspectRatio: 4 / 5 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', paddingTop: 90, paddingHorizontal: space.xl },
  lockCard: {
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xl,
    width: '100%',
    borderRadius: radius.xl,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 10 },
  },
  lockIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
    shadowColor: '#FF6A00',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  cta: { alignSelf: 'stretch', marginTop: space.sm },
  openHint: {
    alignSelf: 'stretch',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
