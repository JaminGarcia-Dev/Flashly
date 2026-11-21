import { router } from 'expo-router';
import { ArrowUpRight, GraduationCap, Tag } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePreferences } from '@/application/preferences-store';
import { useResponsive } from '@/application/use-responsive';
import { getCardSurfaceStyle } from '@/components/appearance/surface-styles';
import { ChatButton } from '@/components/chat-button';
import { PeopleSection } from '@/components/discover/people-section';
import { PlacesSection } from '@/components/discover/places-section';
import { CampusNoticesSection } from '@/components/events/campus-notices-section';
import { Chip, LargeHeader, PressableScale, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';

export default function Discover() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, scrollBottomPadding } = useResponsive();
  const cardStyle = usePreferences((s) => s.cardStyle);
  const heroSurface = getCardSurfaceStyle(cardStyle, c);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: scrollBottomPadding, gap: space.xl }}>
      <LargeHeader title="Descubrir UTSV" subtitle="Comunidad académica y vida estudiantil" right={<ChatButton />} />

      {/* Hero Card: Campus Chat En Vivo */}
      <View style={{ paddingHorizontal: horizontalPadding }}>
        <PressableScale
          onPress={() => router.push('/campus-chat')}
          scaleTo={0.97}
          style={[
            styles.liveChatHero,
            heroSurface,
          ]}>
          <View style={styles.liveChatTop}>
            <View style={styles.liveBadge}>
              <View style={[styles.liveDot, { backgroundColor: '#10B981' }]} />
              <Txt variant="caption" style={{ color: '#10B981', fontWeight: '800', letterSpacing: 0.5 }}>
                CHAT DE CAMPUS · EN VIVO
              </Txt>
            </View>
            <ArrowUpRight size={18} color={c.secondary} />
          </View>
          <Txt variant="title3" style={{ fontWeight: '800' }}>
            ¿Qué está pasando ahorita en la UTSV?
          </Txt>
          <Txt variant="footnote" color={c.secondary}>
            Conéctate con estudiantes de todas las carreras, comparte fotos, dudas y FlashStamps en tiempo real.
          </Txt>
        </PressableScale>
      </View>

      {/* Accesos compactos en 2 columnas: Apoyo Escolar y Convenios para dar prioridad a eventos y lugares */}
      <View style={[styles.quickRow, { paddingHorizontal: horizontalPadding }]}>
        <PressableScale
          onPress={() => router.push('/academic-support')}
          scaleTo={0.97}
          style={[styles.quickCard, heroSurface, cardStyle === 'outline' && { borderColor: c.accentBorder }]}>
          <View style={styles.quickCardTop}>
            <View style={[styles.quickIcon, { backgroundColor: c.accentFill }]}>
              <GraduationCap size={20} color={c.accentText} />
            </View>
            <Chip label="ACADÉMICO" color={c.accentFill} textColor={c.accentText} />
          </View>
          <Txt variant="headline" style={{ fontWeight: '800' }} numberOfLines={2}>
            Apoyo Escolar
          </Txt>
          <Txt variant="caption" color={c.secondary} numberOfLines={2}>
            Dudas de materias y proyectos por carrera.
          </Txt>
        </PressableScale>

        <PressableScale
          onPress={() => router.push('/promotions')}
          scaleTo={0.97}
          style={[styles.quickCard, heroSurface]}>
          <View style={styles.quickCardTop}>
            <View style={[styles.quickIcon, { backgroundColor: c.fill }]}>
              <Tag size={19} color={c.tint} />
            </View>
            <Chip label="QR" color={c.fill} textColor={c.label} />
          </View>
          <Txt variant="headline" style={{ fontWeight: '800' }} numberOfLines={2}>
            Convenios
          </Txt>
          <Txt variant="caption" color={c.secondary} numberOfLines={2}>
            Descuentos locales para estudiantes.
          </Txt>
        </PressableScale>
      </View>

      {/* Apartado específico de Eventos y Anuncios Escolares */}
      <CampusNoticesSection variant="carousel" />

      {/* Radar de Lugares Activos */}
      <PlacesSection />

      {/* Directorio de Compañeros de Carrera y Grupo */}
      <PeopleSection />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  liveChatHero: {
    padding: space.lg,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    gap: space.sm,
  },
  liveChatTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  quickRow: {
    flexDirection: 'row',
    gap: space.md,
  },
  quickCard: {
    flex: 1,
    padding: space.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    gap: space.xs,
  },
  quickCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
