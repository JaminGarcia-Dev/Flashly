import { Redirect, useLocalSearchParams } from 'expo-router';
import React, { useEffect } from 'react';
import { View } from 'react-native';

import { useSession } from '@/application/session-store';
import { usePalette } from '@/constants/theme';

/**
 * Decide a qué pantalla entra el usuario según su sesión.
 * Siempre exige haber aceptado el Aviso de Privacidad vigente antes de pasar.
 */
export default function Gate() {
  const c = usePalette();
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const ready = useSession((s) => s.ready);
  const onboarded = useSession((s) => s.onboarded);
  const privacyAccepted = useSession((s) => s.privacyAccepted);
  const isDemo = useSession((s) => s.isDemo);
  const enterDemoMode = useSession((s) => s.enterDemoMode);
  const student = useSession((s) => s.student);

  useEffect(() => {
    if (demo === '1' && ready && privacyAccepted && !isDemo) {
      enterDemoMode();
    }
  }, [demo, enterDemoMode, isDemo, privacyAccepted, ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: c.background }} />;

  if (!privacyAccepted) {
    return <Redirect href={demo === '1' ? '/privacy-gate?next=demo' : '/privacy-gate'} />;
  }

  if (demo === '1') {
    if (!isDemo) return <View style={{ flex: 1, backgroundColor: c.background }} />;
    return <Redirect href="/(tabs)/today" />;
  }

  if (!onboarded) return <Redirect href="/onboarding" />;
  if (!student) return <Redirect href="/login" />;
  if (!student.verified) return <Redirect href="/verify" />;
  return <Redirect href="/today" />;
}
