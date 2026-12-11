import { router } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useResponsive } from '@/application/use-responsive';
import { Button, Card, Chip, IconButton, PixelCrown, PressableScale, Txt } from '@/components/ui';
import { brand, elevation, radius, space, usePalette } from '@/constants/theme';
import { isProLegend, MEMBERSHIP_PLANS, type MembershipTier } from '@/domain/membership';

export default function MembershipsScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, isDesktop, shellStyle } = useResponsive();
  const student = useSession((s) => s.student);
  const adminPro = isProLegend(student);
  const [selectedTier, setSelectedTier] = useState<MembershipTier>(adminPro ? 'pro' : 'plus');

  const handleSubscribe = (tier: MembershipTier) => {
    if (adminPro && tier === 'pro') {
      toast.success('Ya tienes Flashly Pro Legend activo por ser administrador.');
      return;
    }
    if (tier === 'free') {
      toast.info(adminPro ? 'Cuentas con el plan superior Flashly Pro Legend (Admin).' : 'Ya cuentas con Flashly Free activo.');
      return;
    }
    toast.info(`${MEMBERSHIP_PLANS[tier].name} estará disponible próximamente.`);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.xxl }}>
      <View style={[shellStyle(1060), { paddingHorizontal: horizontalPadding, gap: space.xl }]}>
        <View style={styles.headerRow}>
          <IconButton icon={<ChevronLeft size={24} color={c.label} />} label="Regresar" variant="plain" size={40} onPress={() => router.back()} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="title2">Membresías Flashly</Txt>
            <Txt variant="footnote" color={c.secondary}>
              Ventajas exclusivas para la comunidad UTSV
            </Txt>
          </View>
        </View>

        <Card style={[styles.heroCard, { backgroundColor: c.card, borderColor: c.accentBorder }]}>
          <PixelCrown size={32} />
          <Txt variant="title1" center style={{ fontWeight: '900' }}>
            Potencia tu Vida en el Campus
          </Txt>
          <Txt variant="subhead" color={c.secondary} center>
            Próximamente: avatares animados, insignias verificadas, protección de racha y beneficios universitarios para estudiantes.
          </Txt>
        </Card>

        {/* Selector de Planes (3 columnas lado a lado en PC) */}
        <View style={[styles.plansList, isDesktop && styles.plansDesktop]}>
          {(['free', 'plus', 'pro'] as MembershipTier[]).map((tierKey) => {
            const plan = MEMBERSHIP_PLANS[tierKey];
            const isSelected = selectedTier === tierKey;
            const isPro = tierKey === 'pro';

            return (
              <PressableScale
                key={tierKey}
                onPress={() => setSelectedTier(tierKey)}
                scaleTo={0.97}
                style={[
                  styles.planCard,
                  isDesktop && styles.planCardDesktop,
                  {
                    backgroundColor: isSelected ? (c.scheme === 'dark' ? '#18181D' : '#FFFFFF') : c.card,
                    borderColor: isSelected ? plan.accentColor : c.separator,
                    borderWidth: isSelected ? 2 : StyleSheet.hairlineWidth,
                  },
                  isSelected && elevation.floating,
                ]}>
                <View style={styles.planHeader}>
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                      <Txt variant="title3" style={{ fontWeight: '800' }}>
                        {plan.name}
                      </Txt>
                      {adminPro && isPro ? (
                        <Chip label="ACTIVO · ADMIN" color={brand.volt} textColor="#000000" />
                      ) : isPro ? (
                        <Chip label="POPULAR" color={brand.volt} textColor="#000000" />
                      ) : null}
                    </View>
                    <Txt variant="caption" color={c.secondary}>
                      {plan.tagline}
                    </Txt>
                  </View>
                  <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
                    <Txt variant="title2" style={{ fontWeight: '900', color: plan.accentColor }}>
                      {plan.priceMxn === 0 ? 'Gratis' : `$${plan.priceMxn}`}
                    </Txt>
                    {plan.priceMxn > 0 ? (
                      <Txt variant="caption" color={c.secondary}>
                        MXN / mes
                      </Txt>
                    ) : null}
                  </View>
                </View>

                <View style={[styles.divider, { backgroundColor: c.separator }]} />

                <View style={{ gap: 8, flex: 1 }}>
                  {plan.perks.map((perk, idx) => (
                    <View key={idx} style={styles.perkRow}>
                      <Check size={16} color={plan.accentColor} strokeWidth={3} />
                      <Txt variant="callout" style={{ flex: 1, minWidth: 0 }}>
                        {perk}
                      </Txt>
                    </View>
                  ))}
                </View>

                <Button
                  title={
                    adminPro && isPro
                      ? 'Plan activo (Administrador)'
                      : tierKey === 'free' && !adminPro
                        ? 'Plan actual'
                        : 'Próximamente'
                  }
                  variant={adminPro && isPro ? 'flash' : tierKey === 'free' ? 'secondary' : isSelected ? 'primary' : 'secondary'}
                  onPress={() => handleSubscribe(tierKey)}
                  style={{ marginTop: space.sm }}
                />
              </PressableScale>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  heroCard: {
    alignItems: 'center',
    gap: space.sm,
    padding: space.xl,
    borderWidth: 1,
  },
  plansList: {
    gap: space.lg,
  },
  plansDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  planCard: {
    padding: space.lg,
    borderRadius: radius.xl,
    gap: space.md,
  },
  planCardDesktop: {
    flex: 1,
    minWidth: 0,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: space.sm,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
});
