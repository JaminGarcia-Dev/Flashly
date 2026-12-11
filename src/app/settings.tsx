import { router } from 'expo-router';
import React from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useResponsive } from '@/application/use-responsive';
import { AccessibilityGroup } from '@/components/profile/accessibility-group';
import { AccountGroup, AppearanceGroup, NotificationsGroup } from '@/components/profile/settings-groups';
import { SheetHeader } from '@/components/ui';
import { space, usePalette } from '@/constants/theme';

export default function SettingsScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, shellStyle } = useResponsive();

  return (
    <View style={[styles.screen, { backgroundColor: c.background, paddingTop: Platform.OS === 'android' ? insets.top : 0 }]}>
      <SheetHeader
        title="Configuración"
        subtitle="Apariencia, vista previa y cuenta"
        onClose={() => router.back()}
        closeLabel="Cerrar"
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: space.xxxl + insets.bottom, paddingTop: space.sm }}
        showsVerticalScrollIndicator={false}>
        <View style={[shellStyle(860), { paddingHorizontal: horizontalPadding, gap: space.xl }]}>
          <AppearanceGroup />
          <AccessibilityGroup />
          <NotificationsGroup />
          <AccountGroup />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
