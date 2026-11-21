import { Image } from 'expo-image';
import { router } from 'expo-router';
import { CalendarDays, ChevronRight, Megaphone, Plus } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useEvents } from '@/application/events-store';
import { usePreferences } from '@/application/preferences-store';
import { useSession } from '@/application/session-store';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useResponsive } from '@/application/use-responsive';
import { getCardSurfaceStyle } from '@/components/appearance/surface-styles';
import { EventCard, usePlaceLabel } from '@/components/event-card';
import { formatEventSpan } from '@/components/time-format';
import { Chip, PressableScale, SectionHeader, Txt } from '@/components/ui';
import { brand, radius, space, usePalette } from '@/constants/theme';
import { eventStatus, upcomingEvents } from '@/domain/event';

type CampusNoticesProps = {
  /** 'banner' = estructura compacta de aviso para Los momentos de hoy; 'carousel' = apartado completo en Descubrir. */
  variant: 'banner' | 'carousel';
};

/** Apartado oficial de Eventos y Anuncios Escolares compartiendo la misma fuente en vivo. */
export const CampusNoticesSection = ({ variant }: CampusNoticesProps) => {
  const c = usePalette();
  const { t } = useLang();
  const now = useNow(30_000);
  const { horizontalPadding } = useResponsive();
  const placeLabel = usePlaceLabel();
  const cardStyle = usePreferences((s) => s.cardStyle);
  const surface = getCardSurfaceStyle(cardStyle, c);
  const isAdmin = useSession((s) => s.student?.isAdmin === true);
  const events = upcomingEvents(useEvents((s) => s.events), now);

  if (variant === 'banner') {
    if (events.length === 0) return null;
    return (
      <View style={styles.bannerBlock}>
        <View style={styles.bannerHeaderRow}>
          <View style={styles.bannerLabelRow}>
            <Megaphone size={15} color={c.accentText} />
            <Txt variant="caption" color={c.accentText} style={{ fontWeight: '800', letterSpacing: 0.6 }}>
              AVISOS Y EVENTOS ESCOLARES ({events.length})
            </Txt>
          </View>
          <PressableScale onPress={() => router.push('/(tabs)/discover')} haptic="light">
            <Txt variant="caption" color={c.secondary}>
              Ver todos
            </Txt>
          </PressableScale>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.bannerScroll}>
          {events.slice(0, 6).map((item) => {
            const status = eventStatus(item, now);
            const isNotice = item.kind === 'aviso';
            const accentColor = isNotice ? brand.azure : status === 'live' ? '#EF4444' : c.tint;
            const place = placeLabel(item.location);
            return (
              <PressableScale
                key={item.id}
                onPress={() => router.push(`/event/${item.id}`)}
                scaleTo={0.98}
                style={[
                  styles.noticeCard,
                  surface,
                  {
                    width: events.length === 1 ? '100%' : 292,
                    borderColor: c.accentBorder,
                    borderLeftColor: accentColor,
                  },
                ]}>
                <View style={styles.noticeTop}>
                  <Chip
                    label={isNotice ? (item.isPermanent ? 'AVISO FIJO' : 'AVISO ESCOLAR') : status === 'live' ? 'EN VIVO' : 'EVENTO'}
                    color={isNotice ? 'rgba(0, 102, 255, 0.14)' : c.accentFill}
                    textColor={isNotice ? '#3B82F6' : c.accentText}
                  />
                  <ChevronRight size={16} color={c.secondary} />
                </View>

                <View style={styles.noticeMain}>
                  {item.imageUrl ? (
                    <Image source={{ uri: item.imageUrl }} style={styles.noticeThumb} contentFit="cover" transition={200} />
                  ) : null}
                  <View style={{ flex: 1, gap: 3 }}>
                    <Txt variant="headline" numberOfLines={2}>
                      {item.title}
                    </Txt>
                    {item.description ? (
                      <Txt variant="footnote" color={c.secondary} numberOfLines={2}>
                        {item.description}
                      </Txt>
                    ) : null}
                    <Txt variant="caption" color={c.secondary} numberOfLines={1}>
                      {formatEventSpan(t.time, item, now)}
                      {place ? ` · ${place}` : ''}
                    </Txt>
                  </View>
                </View>
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ gap: space.md }}>
      <View style={{ paddingHorizontal: horizontalPadding }}>
        <SectionHeader
          title="Eventos y Anuncios UTSV"
          action={
            isAdmin ? (
              <PressableScale
                onPress={() => router.push('/admin')}
                style={[styles.adminAction, { backgroundColor: c.tintFill, borderColor: c.accentBorder }]}>
                <Plus size={14} color={c.accentText} />
                <Txt variant="caption" color={c.accentText} style={{ fontWeight: '700' }}>
                  Publicar
                </Txt>
              </PressableScale>
            ) : undefined
          }
        />
      </View>

      {events.length === 0 ? (
        <View style={{ paddingHorizontal: horizontalPadding }}>
          <PressableScale
            disabled={!isAdmin}
            onPress={() => router.push('/admin')}
            style={[styles.emptyCarouselCard, surface]}>
            <CalendarDays size={22} color={c.tint} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="subhead" style={{ fontWeight: '700' }}>
                Sin eventos ni avisos activos
              </Txt>
              <Txt variant="footnote" color={c.secondary}>
                {isAdmin
                  ? 'Toca aquí para publicar un anuncio escolar o evento con imagen y duración variable.'
                  : 'Cuando coordinación publique convocatorias o eventos del campus aparecerán aquí.'}
              </Txt>
            </View>
            {isAdmin ? <ChevronRight size={18} color={c.secondary} /> : null}
          </PressableScale>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: horizontalPadding, gap: space.md }}>
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              now={now}
              width={276}
              onPress={() => router.push(`/event/${event.id}`)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  bannerBlock: {
    gap: space.sm,
  },
  bannerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bannerScroll: {
    gap: space.md,
    paddingRight: 2,
  },
  noticeCard: {
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 4,
    gap: space.sm,
  },
  noticeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noticeMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  noticeThumb: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
  },
  adminAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  emptyCarouselCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
