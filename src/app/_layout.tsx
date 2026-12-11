import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { usePreferences } from '@/application/preferences-store';
import { useSession } from '@/application/session-store';
import { useLiveData } from '@/application/use-live-data';
import { useScreenSecurity } from '@/application/use-screen-security';
import { ActionSheetHost } from '@/components/action-sheet-host';
import { DemoBanner } from '@/components/demo-banner';
import { ToastHost } from '@/components/toast-host';
import { loadFontFamily, PRIMARY_FONT_ASSETS } from '@/constants/fonts';
import { useResolvedScheme } from '@/constants/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const MODAL = { presentation: 'modal', animation: 'slide_from_bottom' } as const;

/** Suscripciones en vivo de la sesión (feed, chat, eventos, personas), abiertas una sola vez para toda la app. */
const LiveData = ({ uid }: { uid: string }) => {
  useLiveData(uid);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as
        | { route?: string; peerId?: string; peerName?: string }
        | undefined;
      if (!data?.route) return;
      if (data.route === '/messages' && data.peerId) {
        router.push({
          pathname: '/messages',
          params: { peerId: data.peerId, peerName: data.peerName ?? 'Chat' },
        });
        return;
      }
      router.push(data.route as never);
    });
    return () => sub.remove();
  }, []);
  return null;
};

export default function RootLayout() {
  useScreenSecurity(true);
  const scheme = useResolvedScheme();
  const [fontsLoaded, fontError] = useFonts(PRIMARY_FONT_ASSETS);
  const hydrated = usePreferences((s) => s.hydrated);
  // Solo con correo verificado (o Modo Demo activo): Firestore no permite lecturas antes.
  const isDemo = useSession((s) => s.isDemo);
  const liveUid = useSession((s) => (s.student?.verified ? s.student.uid : null));
  // En Web las fuentes usan fallback del sistema y aplican en caliente sin bloquear #root en negro.
  const ready = (Platform.OS === 'web' || fontsLoaded || fontError !== null) && hydrated;

  // Tema, idioma y tamaño de texto se cargan antes de mostrar la app; solo se descarga la fuente elegida.
  useEffect(() => {
    usePreferences
      .getState()
      .hydrate()
      .then(() => {
        const chosen = usePreferences.getState().fontStyle;
        if (chosen !== 'inter') {
          void loadFontFamily(chosen, () => usePreferences.getState().bumpFontsReady());
        }
      })
      .catch(() => usePreferences.setState({ hydrated: true }));
  }, []);

  useEffect(() => useSession.getState().start(), []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider value={{ ...base, colors: { ...base.colors, background: scheme === 'dark' ? '#000000' : '#F2F2F7' } }}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        {liveUid ? <LiveData key={`${isDemo ? 'demo' : 'cloud'}-${liveUid}`} uid={liveUid} /> : null}
        <DemoBanner />
        <Stack screenOptions={{ headerShown: false, animation: 'ios_from_right' }}>
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="privacy-gate" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="login" options={{ animation: 'fade' }} />
          <Stack.Screen name="verify" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="capture" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="campus-chat" />
          <Stack.Screen name="messages" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="academic-support" />
          <Stack.Screen name="settings" options={MODAL} />
          <Stack.Screen name="feedback" options={MODAL} />
          <Stack.Screen name="find-friends" options={MODAL} />
          <Stack.Screen name="edit-profile" options={MODAL} />
          <Stack.Screen name="memberships" options={MODAL} />
          <Stack.Screen name="promotions" options={MODAL} />
          <Stack.Screen name="admin" options={MODAL} />
          <Stack.Screen name="event/[id]" options={MODAL} />
          <Stack.Screen name="place/[name]" options={MODAL} />
          <Stack.Screen name="user/[id]" options={MODAL} />
          <Stack.Screen name="terms" options={MODAL} />
        </Stack>
        <ActionSheetHost />
        <ToastHost />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
