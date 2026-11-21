import { Redirect } from 'expo-router';
import React, { useEffect } from 'react';
import { View } from 'react-native';

import { useSession } from '@/application/session-store';
import { usePalette } from '@/constants/theme';

/** Acceso directo `/demo` (ideal para códigos QR en exposiciones): inicia sesión temporal y entra a la app. */
export default function DemoEntry() {
  const c = usePalette();
  const enterDemoMode = useSession((s) => s.enterDemoMode);
  const isDemo = useSession((s) => s.isDemo);

  useEffect(() => {
    if (!isDemo) enterDemoMode();
  }, [enterDemoMode, isDemo]);

  if (!isDemo) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  return <Redirect href="/(tabs)/today" />;
}
