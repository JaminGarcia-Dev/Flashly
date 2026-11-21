import { Download, Share, Smartphone, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Button, Card, IconButton, Txt } from '@/components/ui';
import { space, usePalette } from '@/constants/theme';
import { services } from '@/infrastructure/container';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const DISMISS_KEY = 'flashly.pwa.bannerDismissed';

const isStandaloneWeb = (): boolean => {
  if (typeof window === 'undefined') return true;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia?.('(display-mode: standalone)').matches === true || nav.standalone === true;
};

const isIosSafari = (): boolean => {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua);
};

/**
 * Aviso ligero visible únicamente en navegador web cuando la app aún no está instalada como PWA.
 * En iPhone explica cómo agregarla desde Safari; en Android dispara el diálogo nativo de instalación.
 */
export const PwaInstallBanner = () => {
  const c = usePalette();
  const [dismissed, setDismissed] = useState(true);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosGuide, setIosGuide] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || isStandaloneWeb()) return;

    let active = true;
    void services.store.get<boolean>(DISMISS_KEY, false).then((wasDismissed) => {
      if (!active || wasDismissed) return;
      setDismissed(false);
      setIosGuide(isIosSafari());
    });

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      if (active) {
        setDeferredPrompt(event as BeforeInstallPromptEvent);
        setDismissed(false);
      }
    };

    const onInstalled = () => {
      if (active) {
        setDeferredPrompt(null);
        setDismissed(true);
      }
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      active = false;
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (Platform.OS !== 'web' || dismissed || (!deferredPrompt && !iosGuide)) return null;

  const dismiss = () => {
    setDismissed(true);
    void services.store.set(DISMISS_KEY, true);
  };

  const installAndroid = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt().catch(() => undefined);
    const choice = await deferredPrompt.userChoice.catch(() => ({ outcome: 'dismissed' as const }));
    if (choice.outcome === 'accepted') {
      setDismissed(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <Card style={[styles.card, { borderColor: c.accentText }]}>
      <View style={styles.row}>
        <View style={[styles.iconBox, { backgroundColor: c.accentFill }]}>
          {iosGuide ? <Share size={18} color={c.accentText} /> : <Smartphone size={18} color={c.accentText} />}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="headline">Instala Flashly en tu celular</Txt>
          <Txt variant="footnote" color={c.secondary}>
            {iosGuide
              ? 'En iPhone (Safari): toca Compartir (cuadro con flecha) y luego "Agregar a inicio" para usarla como app.'
              : 'Agrega Flashly a tu pantalla de inicio en un toque para abrirla en pantalla completa.'}
          </Txt>
        </View>
        <IconButton icon={<X size={16} color={c.secondary} />} label="Cerrar" variant="plain" size={30} onPress={dismiss} />
      </View>
      {!iosGuide && deferredPrompt ? (
        <Button
          title="Instalar Flashly PWA"
          variant="primary"
          compact
          icon={<Download size={15} color="#000000" />}
          onPress={() => void installAndroid()}
        />
      ) : null}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    gap: space.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
