import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ImagePlus, RotateCcw, SwitchCamera, X, Zap, ZapOff } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';

import type { PublishStep } from '@/application/publish-moment';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useFlashWindow } from '@/application/use-flash-window';
import { useLang } from '@/application/use-lang';
import { usePublishMoment } from '@/application/use-publishing';
import { useResponsive } from '@/application/use-responsive';
import { ReviewPanel } from '@/components/capture/review-panel';
import {
  WEB_FLASH_TIMING,
  type WebScreenFlashPhase,
  runWithWebFlash,
  setWebHardwareTorch,
} from '@/components/capture/web-flash';
import { useErrorText } from '@/components/localize-error';
import { mmss } from '@/components/time-format';
import { Button, IconButton, Txt } from '@/components/ui';
import { brand, radius, space } from '@/constants/theme';
import type { CampusPlace } from '@/domain/place';

type Facing = 'back' | 'front';
type Stage = 'first' | 'second' | 'review';

const other = (facing: Facing): Facing => (facing === 'back' ? 'front' : 'back');

/** Permiso de cámara: en nativo lleva a ajustes del teléfono; en web ofrece selector alternativo si el navegador bloqueó el stream. */
const PermissionGate = ({
  canAskAgain,
  onRequest,
  onWebPick,
}: {
  canAskAgain: boolean;
  onRequest: () => void;
  onWebPick?: () => void;
}) => {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const isWeb = Platform.OS === 'web';
  return (
    <View style={[styles.center, { paddingHorizontal: space.xxl }]}>
      <StatusBar style="light" />
      <View style={[styles.topBar, { top: insets.top + space.sm }]}>
        <IconButton icon={<X size={22} color="#FFFFFF" />} label={t.common.close} variant="glass" onPress={() => router.back()} />
      </View>
      <Txt variant="title2" color="#FFFFFF" center>
        {t.capture.needCameraTitle}
      </Txt>
      <Txt variant="subhead" color="rgba(255,255,255,0.6)" center style={{ marginVertical: space.lg }}>
        {isWeb && !canAskAgain
          ? 'Activa el permiso de cámara para este sitio en los ajustes de Safari o Chrome, o selecciona tus fotos desde la cámara del dispositivo.'
          : t.capture.needCameraBody}
      </Txt>
      {isWeb && onWebPick ? (
        <Button
          title="Tomar o elegir foto del teléfono"
          onPress={onWebPick}
          style={{ alignSelf: 'stretch', marginBottom: space.sm }}
        />
      ) : null}
      {!isWeb || canAskAgain ? (
        <Button
          title={canAskAgain ? t.capture.allowCamera : t.common.openSettings}
          variant={isWeb && onWebPick ? 'secondary' : 'primary'}
          onPress={canAskAgain ? onRequest : () => Linking.openSettings().catch(() => undefined)}
          style={{ alignSelf: 'stretch' }}
        />
      ) : null}
    </View>
  );
};

export default function Capture() {
  const insets = useSafeAreaInsets();
  const { isShort, mediaAspectRatio } = useResponsive();
  const kb = useAndroidKeyboardPadding(insets.bottom);
  const { t } = useLang();
  const errorText = useErrorText();
  const student = useSession((s) => s.student);
  const publishMoment = usePublishMoment();
  const { window, phase, remaining } = useFlashWindow();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [stage, setStage] = useState<Stage>('first');
  const [firstFacing, setFirstFacing] = useState<Facing>('back');
  const [flash, setFlash] = useState(false);
  const [photos, setPhotos] = useState<Partial<Record<Facing, string>>>({});
  const [swapped, setSwapped] = useState(false);
  const [caption, setCaption] = useState('');
  const [place, setPlace] = useState<CampusPlace | null>(null);
  const [step, setStep] = useState<PublishStep | null>(null);
  const [takingPhoto, setTakingPhoto] = useState(false);
  const [webScreenFlashPhase, setWebScreenFlashPhase] = useState<WebScreenFlashPhase>('off');
  const screenFlashOpacity = useSharedValue(0);
  const shutterOpacity = useSharedValue(0);
  const facing = stage === 'second' ? other(firstFacing) : firstFacing;
  const [webFallbackMode, setWebFallbackMode] = useState(false);

  useEffect(() => {
    if (webScreenFlashPhase === 'active') {
      screenFlashOpacity.value = withTiming(0.98, { duration: 45 });
    } else if (webScreenFlashPhase === 'fading') {
      screenFlashOpacity.value = withTiming(0, { duration: WEB_FLASH_TIMING.screenFlashFadeOutMs });
    } else {
      screenFlashOpacity.value = 0;
    }
  }, [screenFlashOpacity, webScreenFlashPhase]);

  useEffect(() => {
    return () => {
      if (Platform.OS === 'web') {
        void setWebHardwareTorch(false);
      }
    };
  }, []);

  const webFlashAnimatedStyle = useAnimatedStyle(() => ({
    opacity: screenFlashOpacity.value,
  }));

  const shutterAnimatedStyle = useAnimatedStyle(() => ({
    opacity: shutterOpacity.value,
  }));

  const triggerShutterPulse = () => {
    shutterOpacity.set(
      withSequence(
        withTiming(0.55, { duration: 45 }),
        withTiming(0, { duration: 135 }),
      ),
    );
  };

  const pickWebPhoto = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      const uri = res.assets?.[0]?.uri;
      if (res.canceled || !uri) return;
      if (stage === 'first') {
        setPhotos({ [firstFacing]: uri });
        setStage('second');
      } else {
        setPhotos((current) => ({ ...current, [facing]: uri }));
        setStage('review');
      }
    } catch {
      toast.error(t.capture.shotError);
    }
  };

  if (!permission) return <View style={styles.center} />;
  if (!permission.granted && !webFallbackMode) {
    return (
      <PermissionGate
        canAskAgain={permission.canAskAgain}
        onRequest={requestPermission}
        onWebPick={
          Platform.OS === 'web'
            ? () => {
                setWebFallbackMode(true);
                void pickWebPhoto();
              }
            : undefined
        }
      />
    );
  }

  const shoot = async () => {
    if (takingPhoto || stage === 'review') return;
    setTakingPhoto(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => undefined);
    try {
      const takeShot = () => camera.current?.takePictureAsync({ quality: 0.8 }) ?? Promise.resolve(undefined);
      const shot =
        Platform.OS === 'web'
          ? await runWithWebFlash({
              enabled: flash,
              facing,
              onScreenFlashPhase: setWebScreenFlashPhase,
              onCapturePulse: triggerShutterPulse,
              capture: takeShot,
            })
          : await takeShot();
      if (!shot?.uri) {
        toast.error(t.capture.shotError);
        return;
      }
      if (stage === 'first') {
        setPhotos({ [firstFacing]: shot.uri });
        setStage('second');
      } else {
        setPhotos((current) => ({ ...current, [facing]: shot.uri }));
        setStage('review');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      }
    } catch {
      toast.error(t.capture.shotError);
    } finally {
      setWebScreenFlashPhase('off');
      setTakingPhoto(false);
    }
  };

  const retake = () => {
    setPhotos({});
    setSwapped(false);
    setStage('first');
  };

  const publish = async () => {
    if (!student || !photos.back || !photos.front) return;
    setStep('compress');
    try {
      await publishMoment(
        { author: student, day: window.id, phase, backUri: photos.back, frontUri: photos.front, caption, location: place ?? undefined },
        setStep,
      );
      toast.success(t.capture.published);
      router.back();
    } catch (error) {
      setStep(null);
      toast.error(errorText(error));
    }
  };

  const reviewing = stage === 'review';
  const main = swapped ? photos.front : photos.back;
  const inset = swapped ? photos.back : photos.front;

  return (
    <View onLayout={kb.onLayout} style={styles.screen}>
      <KeyboardAvoidingView
        style={[styles.screen, reviewing ? { paddingBottom: kb.paddingBottom } : null]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      <View style={[styles.frame, { marginTop: insets.top + (isShort ? 52 : 60), aspectRatio: mediaAspectRatio }]}>
        {reviewing && main ? (
          <Animated.View entering={FadeIn.duration(280)} style={StyleSheet.absoluteFill}>
            <Image source={{ uri: main }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.inset}>
              <Pressable onPress={() => setSwapped((s) => !s)} style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={t.moment.swap}>
                {inset ? <Image source={{ uri: inset }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
              </Pressable>
            </Animated.View>
          </Animated.View>
        ) : permission.granted && !webFallbackMode ? (
          <>
            <CameraView key={Platform.OS === 'web' ? `cam-${facing}` : 'native'} ref={camera} style={StyleSheet.absoluteFill} facing={facing} mirror={facing === 'front'} flash={flash ? 'on' : 'off'} animateShutter />
            <Animated.View pointerEvents="none" style={[styles.shutterBlink, shutterAnimatedStyle]} />
            {stage === 'second' && photos[firstFacing] ? (
              <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.inset}>
                <Image source={{ uri: photos[firstFacing] }} style={StyleSheet.absoluteFill} contentFit="cover" />
              </Animated.View>
            ) : null}
            <Animated.View entering={FadeIn.duration(200)} style={styles.hint}>
              <Txt variant="headline" color="#FFFFFF" center>
                {stage === 'second' ? t.capture.secondShot : t.capture.firstStepLabel}
              </Txt>
            </Animated.View>
          </>
        ) : (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: space.xl }]}>
            {stage === 'second' && photos[firstFacing] ? (
              <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.inset}>
                <Image source={{ uri: photos[firstFacing] }} style={StyleSheet.absoluteFill} contentFit="cover" />
              </Animated.View>
            ) : null}
            <Txt variant="headline" color="#FFFFFF" center>
              {stage === 'second' ? t.capture.secondShot : t.capture.firstStepLabel}
            </Txt>
          </View>
        )}
      </View>

      <View style={[styles.topBar, { top: insets.top + space.sm }]}>
        <IconButton icon={<X size={22} color="#FFFFFF" />} label={t.common.close} variant="glass" onPress={() => router.back()} disabled={step !== null} />
        <View style={styles.stepperPill}>
          {[
            { num: '1', label: 'Entorno', active: stage === 'first', done: stage !== 'first' },
            { num: '2', label: 'Selfie', active: stage === 'second', done: stage === 'review' },
            { num: '3', label: 'Publicar', active: stage === 'review', done: false },
          ].map((item, idx) => (
            <View key={item.num} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              {idx > 0 ? <Txt variant="caption" color="rgba(255,255,255,0.45)">›</Txt> : null}
              <Txt
                variant="caption"
                color={item.active ? brand.flash : item.done ? '#34D399' : 'rgba(255,255,255,0.65)'}
                style={{ fontWeight: item.active ? '800' : '600' }}>
                {item.done ? '✓ ' : `${item.num}. `}{item.label}
              </Txt>
            </View>
          ))}
        </View>
        <IconButton
          icon={flash ? <Zap size={20} color={brand.flash} fill={brand.flash} /> : <ZapOff size={20} color="#FFFFFF" />}
          label={flash ? t.capture.flashOn : t.capture.flashOff}
          variant="glass"
          onPress={() => setFlash((value) => !value)}
          disabled={reviewing || takingPhoto}
        />
      </View>

      {phase !== 'waiting' && !reviewing ? (
        <View style={styles.timerSubRow} pointerEvents="none">
          <View style={[styles.pill, { backgroundColor: phase === 'open' ? brand.flash : 'rgba(255,255,255,0.18)' }]}>
            {phase === 'open' ? <Zap size={14} color={brand.flashInk} fill={brand.flashInk} /> : null}
            <Txt variant="caption" color={phase === 'open' ? brand.flashInk : '#FFFFFF'} style={{ fontVariant: ['tabular-nums'], fontWeight: '800' }}>
              {phase === 'open' ? mmss(remaining) : t.capture.late}
            </Txt>
          </View>
        </View>
      ) : null}

      <View style={[styles.bottom, { paddingBottom: insets.bottom + space.lg }]}>
        {reviewing ? (
          <ReviewPanel caption={caption} onCaption={setCaption} place={place} onPlace={setPlace} step={step} onRetake={retake} onPublish={publish} />
        ) : (
          <View style={styles.shutterRow}>
            {stage === 'second' ? (
              <IconButton
                icon={<RotateCcw size={20} color="#FFFFFF" />}
                label={t.capture.retakeFirst}
                variant="glass"
                size={52}
                disabled={takingPhoto}
                onPress={retake}
              />
            ) : (
              <View style={{ width: 52 }} />
            )}
            <Pressable
              onPress={permission.granted && !webFallbackMode ? shoot : pickWebPhoto}
              disabled={takingPhoto}
              accessibilityRole="button"
              accessibilityLabel={stage === 'second' ? t.capture.secondStepLabel : t.capture.shutter}
              style={({ pressed }) => [styles.shutter, { transform: [{ scale: pressed ? 0.92 : 1 }], opacity: takingPhoto ? 0.5 : 1 }]}>
              <View style={styles.shutterInner} />
            </Pressable>
            <IconButton
              icon={<SwitchCamera size={22} color="#FFFFFF" />}
              label={t.capture.flip}
              variant="glass"
              size={52}
              disabled={stage !== 'first' || takingPhoto}
              onPress={() => setFirstFacing(other)}
            />
          </View>
        )}
        <Txt variant="footnote" color={stage === 'second' ? brand.flash : 'rgba(255,255,255,0.7)'} center style={{ fontWeight: stage === 'second' ? '800' : '500' }}>
          {reviewing ? t.capture.hintReview : stage === 'second' ? '✓ Foto 1 guardada · Ahora toma tu 2ª foto para poder publicar' : t.capture.hintCapture}
        </Txt>
        {!reviewing && Platform.OS === 'web' ? (
          <Button
            title="¿Sin cámara? Elegir foto de tu galería"
            variant="plain"
            compact
            icon={<ImagePlus size={16} color="rgba(255,255,255,0.85)" />}
            onPress={() => {
              setWebFallbackMode(true);
              void pickWebPhoto();
            }}
          />
        ) : null}
      </View>
      </KeyboardAvoidingView>
      {webScreenFlashPhase !== 'off' ? (
        <Animated.View pointerEvents="none" style={[styles.webFlashOverlay, webFlashAnimatedStyle]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  center: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', padding: space.xl },
  frame: { marginHorizontal: space.md, aspectRatio: 4 / 5, borderRadius: radius.xl, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: '#14121F' },
  shutterBlink: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#FFFFFF' },
  inset: {
    position: 'absolute', top: space.md, left: space.md, width: '30%', aspectRatio: 3 / 4,
    borderRadius: radius.md, borderCurve: 'continuous', overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: '#000000',
  },
  hint: { position: 'absolute', bottom: space.lg, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.pill },
  topBar: { position: 'absolute', left: space.lg, right: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  stepperPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  timerSubRow: { position: 'absolute', top: 102, left: 0, right: 0, alignItems: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, height: 32, borderRadius: radius.pill },
  bottom: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: space.xl, gap: space.lg },
  shutterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg },
  shutter: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    borderColor: brand.flash,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: brand.flash,
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  shutterInner: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#FFFFFF' },
  webFlashOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#FFFFFF', zIndex: 999 },
});
