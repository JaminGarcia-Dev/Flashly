import { router, usePathname } from 'expo-router';
import { Camera, Compass, MessageCircle, UserCheck, X } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/application/session-store';
import { useTour } from '@/application/tour-store';
import { useLang } from '@/application/use-lang';
import { Button, IconButton, Txt } from '@/components/ui';
import { elevation, radius, space, usePalette } from '@/constants/theme';

const STEP_ICONS = [Camera, MessageCircle, Compass, UserCheck] as const;
const TAB_ROUTES = {
  today: '/(tabs)/today',
  discover: '/(tabs)/discover',
  profile: '/(tabs)/profile',
} as const;

/**
 * Guía interactiva flotante dentro de la app tras iniciar sesión o crear cuenta.
 * Recorre Hoy, Descubrir y Perfil explicando funciones, y puede saltarse en cualquier paso.
 */
export const CampusTourOverlay = () => {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { t } = useLang();
  const student = useSession((s) => s.student);
  const uid = student?.verified ? student.uid : '';

  const visible = useTour((s) => s.visible);
  const step = useTour((s) => s.step);

  useEffect(() => {
    if (uid) void useTour.getState().hydrateForUser(uid);
  }, [uid]);

  const steps = t.tour.steps;
  const activeStep = steps[step] ?? steps[0];

  const normalizedPath = pathname.replace(/^\/\(tabs\)/, '');
  const expectedPath = activeStep ? `/${activeStep.tab}` : '';
  const matchesCurrentRoute =
    Boolean(activeStep) &&
    (normalizedPath === expectedPath || (activeStep.tab === 'today' && (normalizedPath === '/' || normalizedPath === '')));

  if (!uid || !visible || !activeStep || !matchesCurrentRoute) return null;

  const isFirst = step === 0;
  const isLast = step === steps.length - 1;
  const IconComp = STEP_ICONS[step] ?? Camera;

  const handleClose = () => {
    void useTour.getState().finish(uid);
    router.navigate(TAB_ROUTES.today);
  };

  const handlePrev = () => {
    const prevIdx = Math.max(0, step - 1);
    const prevStep = steps[prevIdx];
    useTour.getState().prev();
    if (prevStep && prevStep.tab !== activeStep.tab) {
      router.navigate(TAB_ROUTES[prevStep.tab]);
    }
  };

  const handleNext = () => {
    if (isLast) {
      handleClose();
      return;
    }
    const nextIdx = step + 1;
    const nextStep = steps[nextIdx];
    void useTour.getState().next(steps.length, uid);
    if (nextStep && nextStep.tab !== activeStep.tab) {
      router.navigate(TAB_ROUTES[nextStep.tab]);
    }
  };

  return (
    <View pointerEvents="box-none" style={[styles.container, { bottom: insets.bottom + 88 }]}>
      <Animated.View
        entering={FadeInUp.springify().damping(22)}
        exiting={FadeOutDown.duration(180)}
        style={[
          styles.card,
          elevation.floating,
          {
            backgroundColor: c.elevated,
            borderColor: c.accentBorder,
          },
        ]}>
        <View style={styles.topRow}>
          <View style={[styles.badge, { backgroundColor: c.accentFill }]}>
            <IconComp size={14} color={c.accentText} />
            <Txt variant="caption" color={c.accentText} style={{ fontWeight: '800' }}>
              {t.tour.stepOf(step + 1, steps.length)}
            </Txt>
          </View>
          <View style={styles.topActions}>
            <Pressable onPress={handleClose} hitSlop={10} accessibilityRole="button">
              <Txt variant="caption" color={c.secondary} style={{ fontWeight: '700' }}>
                {t.tour.skip}
              </Txt>
            </Pressable>
            <IconButton
              icon={<X size={16} color={c.secondary} />}
              label={t.tour.skip}
              variant="plain"
              size={28}
              onPress={handleClose}
            />
          </View>
        </View>

        <View style={styles.copy}>
          <Txt variant="title3" style={{ fontWeight: '800' }}>
            {activeStep.title}
          </Txt>
          <Txt variant="footnote" color={c.secondary}>
            {activeStep.body}
          </Txt>
        </View>

        <View style={styles.footer}>
          <View style={styles.dots}>
            {steps.map((item, idx) => (
              <View
                key={item.title}
                style={[
                  styles.dot,
                  {
                    backgroundColor: idx === step ? c.tint : c.separator,
                    width: idx === step ? 18 : 6,
                  },
                ]}
              />
            ))}
          </View>

          <View style={styles.buttons}>
            {!isFirst ? (
              <Button title={t.tour.prev} variant="tinted" compact onPress={handlePrev} />
            ) : null}
            <Button
              title={isLast ? t.tour.finish : t.tour.next}
              variant="primary"
              compact
              onPress={handleNext}
            />
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    zIndex: 30,
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1.5,
    padding: space.lg,
    gap: space.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  copy: {
    gap: 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
});
