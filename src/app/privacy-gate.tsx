import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, Check, ExternalLink, Lock, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useResponsive } from '@/application/use-responsive';
import { Button, Card, FlashlyLogo, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import { canProceedPastPrivacyGate, PRIVACY_NOTICE_VERSION, PRIVACY_SIMPLE_POINTS } from '@/domain/privacy';

/**
 * Filtro obligatorio previo al ingreso en Flashly (Punto 7):
 * El usuario debe leer los puntos clave y activar explícitamente el selector de Aviso de Privacidad
 * para poder continuar (tanto cuenta real como Modo Demo). Sin aceptación queda bloqueado el acceso.
 */
export default function PrivacyGateScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, iconSize, shellStyle } = useResponsive();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const acceptPrivacyNotice = useSession((s) => s.acceptPrivacyNotice);
  const enterDemoMode = useSession((s) => s.enterDemoMode);

  const [accepted, setAccepted] = useState(false);
  const [warning, setWarning] = useState('');
  const [busy, setBusy] = useState(false);

  const toggleAccepted = (value: boolean) => {
    setAccepted(value);
    if (value && warning) setWarning('');
  };

  const handleDecline = () => {
    setAccepted(false);
    const msg =
      'Acceso bloqueado: debes aceptar el Aviso de Privacidad para ingresar a Flashly. No recolectamos ni vendemos datos sin tu permiso.';
    setWarning(msg);
    toast.error('Debes aceptar el Aviso de Privacidad para continuar.');
  };

  const handleContinue = async () => {
    const check = canProceedPastPrivacyGate(accepted);
    if (!check.allowed) {
      setWarning(check.error ?? 'Marca el selector de Privacidad para poder ingresar.');
      return;
    }

    setBusy(true);
    try {
      await acceptPrivacyNotice();
      if (next === 'demo') {
        enterDemoMode();
        router.replace('/(tabs)/today');
      } else {
        router.replace('/');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + space.xl,
          paddingBottom: insets.bottom + space.xxxl,
          paddingHorizontal: horizontalPadding,
        }}>
        <View style={[shellStyle(620), { gap: space.lg }]}>
          <View style={styles.brandRow}>
            <FlashlyLogo size={46} orientation="horizontal" />
            <View style={[styles.lockBadge, { backgroundColor: c.tintFill }]}>
              <Lock size={14} color={c.tint} />
              <Txt variant="caption" color={c.tint} style={{ fontWeight: '800' }}>
                PASO OBLIGATORIO
              </Txt>
            </View>
          </View>

          <View style={{ gap: space.xs }}>
            <Txt variant="largeTitle" accessibilityRole="header">
              Aviso de Privacidad y Uso Seguro
            </Txt>
            <Txt variant="body" color={c.secondary}>
              Para entrar a Flashly primero necesitamos tu confirmación. Léelo rápido en 10 segundos y activa el selector de abajo:
            </Txt>
          </View>

          <View style={styles.grid}>
            {PRIVACY_SIMPLE_POINTS.map((item) => (
              <Card key={item.id} style={[styles.pointCard, { borderColor: c.separator }]}>
                <Txt variant="title2">{item.emoji}</Txt>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Txt variant="headline" style={{ fontWeight: '800' }}>
                    {item.title}
                  </Txt>
                  <Txt variant="footnote" color={c.secondary}>
                    {item.body}
                  </Txt>
                </View>
              </Card>
            ))}
          </View>

          <Pressable
            onPress={() => router.push('/terms')}
            accessibilityRole="button"
            style={[styles.readFullRow, { backgroundColor: c.fill, borderColor: c.separator }]}>
            <ShieldCheck size={iconSize(18)} color={c.tint} />
            <Txt variant="subhead" color={c.tint} style={{ fontWeight: '700', flex: 1 }}>
              Leer Aviso de Privacidad completo y Normas (v{PRIVACY_NOTICE_VERSION})
            </Txt>
            <ExternalLink size={16} color={c.tint} />
          </Pressable>

          {/* Selector obligatorio grande a prueba de tontos */}
          <Pressable
            onPress={() => toggleAccepted(!accepted)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: accepted }}
            accessibilityLabel="Selector obligatorio: Acepto el Aviso de Privacidad y Normas de Flashly"
            style={[
              styles.selectorCard,
              {
                backgroundColor: accepted ? c.tintFill : c.card,
                borderColor: accepted ? c.tint : warning ? c.danger : c.separator,
              },
            ]}>
            <View
              style={[
                styles.checkSquare,
                {
                  borderColor: accepted ? c.tint : c.secondary,
                  backgroundColor: accepted ? c.tint : 'transparent',
                },
              ]}>
              {accepted ? <Check size={16} color={c.onTint} strokeWidth={3} /> : null}
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Txt variant="headline" style={{ fontWeight: '800' }}>
                {accepted ? 'Sí, acepto el Aviso de Privacidad' : 'Toca aquí para aceptar el Aviso de Privacidad'}
              </Txt>
              <Txt variant="caption" color={accepted ? c.tint : c.secondary} style={{ fontWeight: '600' }}>
                {accepted ? 'Consentimiento activado · Ya puedes ingresar' : 'Campo obligatorio para entrar a Flashly UTSV'}
              </Txt>
            </View>
            <Switch
              value={accepted}
              onValueChange={toggleAccepted}
              trackColor={{ false: c.separator, true: c.tint }}
              accessibilityLabel="Activar aceptación de privacidad"
            />
          </Pressable>

          {warning ? (
            <View style={[styles.warningBox, { borderColor: c.danger }]}>
              <ShieldAlert size={18} color={c.danger} />
              <Txt variant="subhead" color={c.danger} style={{ flex: 1, fontWeight: '700' }}>
                {warning}
              </Txt>
            </View>
          ) : null}

          <View style={{ gap: space.sm }}>
            <Button
              title={accepted ? 'Aceptar e ingresar a Flashly' : 'Marca el selector arriba para entrar'}
              onPress={() => void handleContinue()}
              loading={busy}
              variant={accepted ? 'primary' : 'secondary'}
              icon={<ArrowRight size={18} color={accepted ? c.onTint : c.secondary} />}
            />
            <Button
              title="No acepto (salir)"
              variant="plain"
              onPress={handleDecline}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  grid: {
    gap: space.sm,
  },
  pointCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
  },
  readFullRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  selectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
  },
  checkSquare: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
});
