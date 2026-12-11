import { Redirect } from 'expo-router';
import React, { useEffect } from 'react';
import { View } from 'react-native';

import { useSession } from '@/application/session-store';
import { usePalette } from '@/constants/theme';

/** Acceso directo `/demo` (ideal para códigos QR en exposiciones): exige Aviso de Privacidad antes de iniciar Modo Demo. */
export default function DemoEntry() {
  const c = usePalette();
  const ready = useSession((s) => s.ready);
  const privacyAccepted = useSession((s) => s.privacyAccepted);
  const enterDemoMode = useSession((s) => s.enterDemoMode);
  const isDemo = useSession((s) => s.isDemo);

  useEffect(() => {
    if (ready && privacyAccepted && !isDemo) enterDemoMode();
  }, [enterDemoMode, isDemo, privacyAccepted, ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  if (!privacyAccepted) return <Redirect href="/privacy-gate?next=demo" />;
  if (!isDemo) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  return <Redirect href="/(tabs)/today" />;
}
