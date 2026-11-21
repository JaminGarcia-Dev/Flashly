import { router } from 'expo-router';
import React from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountGroup, AppearanceGroup, NotificationsGroup } from '@/components/profile/settings-groups';
import { SheetHeader } from '@/components/ui';
import { space, usePalette } from '@/constants/theme';

export default function SettingsScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { backgroundColor: c.background, paddingTop: Platform.OS === 'android' ? insets.top : 0 }]}>
      <SheetHeader
        title="Configuración"
        subtitle="Apariencia, vista previa y cuenta"
        onClose={() => router.back()}
        closeLabel="Cerrar"
      />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: space.xxxl + insets.bottom }]}
        showsVerticalScrollIndicator={false}>
        <AppearanceGroup />
        <NotificationsGroup />
        <AccountGroup />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: {
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
    gap: space.xl,
  },
});
