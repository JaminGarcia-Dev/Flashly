import { router } from 'expo-router';
import { LogOut, Sparkles } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { PressableScale, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';

/** Barra fija discreta mientras corre el Modo Demo efímero para recordar que nada se guarda en la nube. */
export const DemoBanner = () => {
  const isDemo = useSession((s) => s.isDemo);
  const exitDemoMode = useSession((s) => s.exitDemoMode);
  const c = usePalette();
  const insets = useSafeAreaInsets();

  if (!isDemo) return null;

  const handleExit = async () => {
    await exitDemoMode();
    toast.info('Saliste del Modo Demo');
    router.replace('/login');
  };

  return (
    <View style={[styles.wrap, { paddingTop: Math.max(insets.top, 6), backgroundColor: c.tintFill, borderBottomColor: c.accentBorder }]}>
      <View style={styles.left}>
        <Sparkles size={14} color={c.accentText} />
        <Txt variant="caption" color={c.accentText} style={{ fontWeight: '700' }} numberOfLines={1}>
          MODO DEMO · Nada se guarda en la nube
        </Txt>
      </View>
      <PressableScale onPress={handleExit} haptic="light" style={[styles.exitBtn, { backgroundColor: c.card, borderColor: c.separator }]}>
        <LogOut size={12} color={c.label} />
        <Txt variant="caption" style={{ fontWeight: '700' }}>Salir</Txt>
      </PressableScale>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  exitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
