import { Image } from 'expo-image';
import { router } from 'expo-router';
import { CalendarDays, ChevronRight, Megaphone, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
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
import { Chip, ChoiceChip, PressableScale, SectionHeader, SpeakButton, Txt } from '@/components/ui';
import { brand, radius, space, usePalette } from '@/constants/theme';
import { buildAccessibleEventAnnouncement } from '@/domain/accessibility';
import { UTSV_CAREER_IDS, UTSV_CAREERS, type UtsvCareer } from '@/domain/academic-support';
import { eventStatus, filterEventsByAudience, formatEventAudienceLabel, upcomingEvents } from '@/domain/event';
import { normalizeSemester, SEMESTER_VALUES } from '@/domain/student';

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
  const student = useSession((s) => s.student);
  const rawEvents = useEvents((s) => s.events);
  const allUpcoming = useMemo(() => upcomingEvents(rawEvents, now), [rawEvents, now]);
  const [audienceScope, setAudienceScope] = useState<'all' | 'mine' | 'custom'>('all');
  const [careerFilter, setCareerFilter] = useState<UtsvCareer | 'all'>('all');
  const [semesterFilter, setSemesterFilter] = useState<string | 'all'>('all');

  const events = useMemo(() => {
    if (variant === 'banner') {
      return filterEventsByAudience(allUpcoming, {
        career: student?.career,
        semester: student?.semester,
        includeGeneral: true,
      });
    }
    if (audienceScope === 'mine' && student) {
      return filterEventsByAudience(allUpcoming, {
        career: student.career,
        semester: student.semester,
        includeGeneral: true,
      });
    }
    return filterEventsByAudience(allUpcoming, {
      career: careerFilter,
      semester: semesterFilter,
      includeGeneral: careerFilter === 'all' && semesterFilter === 'all',
    });
  }, [allUpcoming, audienceScope, careerFilter, semesterFilter, student, variant]);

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
            const accentColor = isNotice ? brand.azure : status === 'live' ? c.danger : c.tint;
            const place = placeLabel(item.location);
            const span = formatEventSpan(t.time, item, now);
            const audienceLabel = formatEventAudienceLabel(item);
            const a11ySummary = buildAccessibleEventAnnouncement(item, span, place);
            return (
              <PressableScale
                key={item.id}
                onPress={() => router.push(`/event/${item.id}`)}
                scaleTo={0.98}
                accessibilityLabel={a11ySummary}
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
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <SpeakButton id={`notice-${item.id}`} text={a11ySummary} />
                    <ChevronRight size={16} color={c.secondary} />
                  </View>
                </View>

                <View style={styles.noticeMain}>
                  {item.imageUrl ? (
                    <Image source={{ uri: item.imageUrl }} style={styles.noticeThumb} contentFit="cover" transition={200} />
                  ) : null}
                  <View style={{ flex: 1, gap: 3 }}>
                    <Txt variant="headline" numberOfLines={2}>
                      {item.title}
                    </Txt>
                    {audienceLabel ? (
                      <Txt variant="caption" color={c.tint} style={{ fontWeight: '700' }} numberOfLines={1}>
                        {audienceLabel}
                      </Txt>
                    ) : null}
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

      {allUpcoming.length > 0 ? (
        <View style={{ gap: space.xs }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: horizontalPadding, gap: 6 }}>
            <ChoiceChip
              label="Todos"
              selected={audienceScope === 'all'}
              onPress={() => {
                setAudienceScope('all');
                setCareerFilter('all');
                setSemesterFilter('all');
              }}
            />
            {student?.career || normalizeSemester(student?.semester) ? (
              <ChoiceChip
                label="Para mí"
                selected={audienceScope === 'mine'}
                onPress={() => {
                  setAudienceScope('mine');
                  setCareerFilter('all');
                  setSemesterFilter('all');
                }}
              />
            ) : null}
            {UTSV_CAREER_IDS.map((id) => {
              const meta = UTSV_CAREERS[id];
              const selected = audienceScope === 'custom' && careerFilter === id;
              return (
                <ChoiceChip
                  key={id}
                  label={`${meta.badge} ${meta.shortName}`}
                  selected={selected}
                  onPress={() => {
                    if (selected && semesterFilter === 'all') {
                      setAudienceScope('all');
                      setCareerFilter('all');
                    } else {
                      setAudienceScope('custom');
                      setCareerFilter(selected ? 'all' : id);
                    }
                  }}
                />
              );
            })}
          </ScrollView>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: horizontalPadding, gap: 6 }}>
            <ChoiceChip
              label="Cualquier cuatri"
              selected={semesterFilter === 'all' && audienceScope !== 'mine'}
              onPress={() => {
                setSemesterFilter('all');
                if (careerFilter === 'all' && audienceScope === 'custom') setAudienceScope('all');
              }}
            />
            {SEMESTER_VALUES.map((sem) => {
              const selected = audienceScope === 'custom' && semesterFilter === sem;
              return (
                <ChoiceChip
                  key={sem}
                  label={sem}
                  selected={selected}
                  onPress={() => {
                    if (selected && careerFilter === 'all') {
                      setAudienceScope('all');
                      setSemesterFilter('all');
                    } else {
                      setAudienceScope('custom');
                      setSemesterFilter(selected ? 'all' : sem);
                    }
                  }}
                />
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {events.length === 0 ? (
        <View style={{ paddingHorizontal: horizontalPadding }}>
          <PressableScale
            disabled={!isAdmin}
            onPress={() => router.push('/admin')}
            style={[styles.emptyCarouselCard, surface]}>
            <CalendarDays size={22} color={c.tint} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="subhead" style={{ fontWeight: '700' }}>
                {allUpcoming.length > 0 ? 'Sin avisos para ese filtro' : 'Sin eventos ni avisos activos'}
              </Txt>
              <Txt variant="footnote" color={c.secondary}>
                {allUpcoming.length > 0
                  ? 'Prueba seleccionando "Todos" o elige otra carrera y cuatrimestre.'
                  : isAdmin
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
