import { router } from 'expo-router';
import { CalendarDays, ExternalLink, MapPin, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { actionSheet } from '@/application/action-sheet-store';
import { useEvents } from '@/application/events-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useResponsive } from '@/application/use-responsive';
import { EventForm } from '@/components/event-form/event-form';
import { useErrorText } from '@/components/localize-error';
import { formatEventSpan } from '@/components/time-format';
import { Card, Chip, ChoiceChip, IconButton, PressableScale, SearchField, Txt } from '@/components/ui';
import { brand, radius, space, usePalette } from '@/constants/theme';
import { UTSV_CAREER_IDS, UTSV_CAREERS, type UtsvCareer } from '@/domain/academic-support';
import { filterEventsByAudience, formatEventAudienceLabel, upcomingEvents, type CampusEvent } from '@/domain/event';
import { SEMESTER_VALUES } from '@/domain/student';

type EventFilter = 'all' | 'evento' | 'aviso' | 'permanent';

/** Gestión completa de Eventos con fecha y Avisos escolares (crear, filtrar, inspeccionar y eliminar). */
export const AdminEventsPanel = () => {
  const c = usePalette();
  const { t } = useLang();
  const errorText = useErrorText();
  const { isWide } = useResponsive();
  const now = useNow(30_000);
  const events = upcomingEvents(useEvents((s) => s.events), now);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<EventFilter>('all');
  const [careerFilter, setCareerFilter] = useState<UtsvCareer | 'all'>('all');
  const [semesterFilter, setSemesterFilter] = useState<string | 'all'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byAudience = filterEventsByAudience(events, {
      career: careerFilter,
      semester: semesterFilter,
      includeGeneral: careerFilter === 'all' && semesterFilter === 'all',
    });
    return byAudience.filter((e) => {
      if (filter === 'evento' && e.kind === 'aviso') return false;
      if (filter === 'aviso' && e.kind !== 'aviso') return false;
      if (filter === 'permanent' && !e.isPermanent) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        (e.location?.toLowerCase().includes(q) ?? false) ||
        (e.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [careerFilter, events, filter, query, semesterFilter]);

  const confirmDelete = (event: CampusEvent) =>
    actionSheet.confirm({
      title: t.event.deleteTitle,
      message: `Se eliminará "${event.title}" para toda la comunidad y no se puede deshacer.`,
      confirmLabel: t.event.deleteConfirm,
      destructive: true,
      onConfirm: () => {
        void useEvents
          .getState()
          .remove(event.id)
          .then(() => toast.success(t.event.deleted))
          .catch((error: unknown) => toast.error(errorText(error)));
      },
    });

  return (
    <View style={[styles.wrap, isWide && styles.wrapWide]}>
      <View style={[styles.formCol, isWide && styles.colLeft]}>
        <EventForm />
      </View>

      <View style={[styles.listCol, isWide && styles.colRight]}>
        <Card style={{ gap: space.md }}>
          <View style={styles.listHead}>
            <View style={{ flex: 1 }}>
              <Txt variant="title3" style={{ fontWeight: '800' }}>
                Eventos y Avisos activos ({filtered.length})
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                Visible en Descubrir y barra superior de Hoy
              </Txt>
            </View>
          </View>

          <SearchField value={query} onChange={setQuery} placeholder="Buscar evento, aviso o lugar..." clearLabel="Borrar búsqueda" />

          <View style={styles.chipsRow}>
            <ChoiceChip label="Todos" selected={filter === 'all'} onPress={() => setFilter('all')} />
            <ChoiceChip label="Eventos" selected={filter === 'evento'} onPress={() => setFilter('evento')} />
            <ChoiceChip label="Avisos" selected={filter === 'aviso'} onPress={() => setFilter('aviso')} />
            <ChoiceChip label="Fijos" selected={filter === 'permanent'} onPress={() => setFilter('permanent')} />
          </View>

          <View style={{ gap: 6 }}>
            <View style={styles.chipsRow}>
              <ChoiceChip label="Todas las carreras" selected={careerFilter === 'all'} onPress={() => setCareerFilter('all')} />
              {UTSV_CAREER_IDS.map((id) => {
                const meta = UTSV_CAREERS[id];
                return (
                  <ChoiceChip
                    key={id}
                    label={`${meta.badge} ${meta.shortName}`}
                    selected={careerFilter === id}
                    onPress={() => setCareerFilter(careerFilter === id ? 'all' : id)}
                  />
                );
              })}
            </View>
            <View style={styles.chipsRow}>
              <ChoiceChip label="Todos cuatris" selected={semesterFilter === 'all'} onPress={() => setSemesterFilter('all')} />
              {SEMESTER_VALUES.map((sem) => (
                <ChoiceChip
                  key={sem}
                  label={sem}
                  selected={semesterFilter === sem}
                  onPress={() => setSemesterFilter(semesterFilter === sem ? 'all' : sem)}
                />
              ))}
            </View>
          </View>

          {filtered.length === 0 ? (
            <View style={{ paddingVertical: space.xl, alignItems: 'center', gap: space.xs }}>
              <CalendarDays size={26} color={c.secondary} />
              <Txt variant="subhead" color={c.secondary}>
                {events.length === 0 ? t.admin.activeEmpty : 'Ningún evento coincide con tu filtro.'}
              </Txt>
            </View>
          ) : (
            <View style={{ gap: space.sm }}>
              {filtered.map((event) => {
                const isNotice = event.kind === 'aviso';
                const audienceLabel = formatEventAudienceLabel(event);
                return (
                  <View
                    key={event.id}
                    style={[
                      styles.itemCard,
                      {
                        backgroundColor: c.fill,
                        borderColor: c.separator,
                        borderLeftColor: isNotice ? brand.azure : c.tint,
                      },
                    ]}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.sm }}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <Chip
                            label={isNotice ? 'AVISO' : 'EVENTO'}
                            color={isNotice ? 'rgba(0,102,255,0.16)' : c.accentFill}
                            textColor={isNotice ? brand.azure : c.accentText}
                          />
                          {event.isPermanent ? <Chip label="PERMANENTE" color={c.card} textColor={c.secondary} /> : null}
                          {audienceLabel ? <Chip label={audienceLabel} color={c.tintFill} textColor={c.accentText} /> : null}
                        </View>
                        <Txt variant="headline" style={{ fontWeight: '700' }}>
                          {event.title}
                        </Txt>
                        {event.description ? (
                          <Txt variant="footnote" color={c.secondary} numberOfLines={2}>
                            {event.description}
                          </Txt>
                        ) : null}
                        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.md, marginTop: 2 }}>
                          <Txt variant="caption" color={c.secondary}>
                            {formatEventSpan(t.time, event, now)}
                          </Txt>
                          {event.location ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                              <MapPin size={12} color={c.secondary} />
                              <Txt variant="caption" color={c.secondary}>
                                {event.location}
                              </Txt>
                            </View>
                          ) : null}
                        </View>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                        <PressableScale
                          onPress={() => router.push(`/event/${event.id}`)}
                          accessibilityLabel={`Ver ficha de ${event.title}`}
                          style={[styles.iconBox, { backgroundColor: c.card }]}>
                          <ExternalLink size={16} color={c.tint} />
                        </PressableScale>
                        <IconButton
                          icon={<Trash2 size={17} color={c.danger} />}
                          label={`Borrar ${event.title}`}
                          variant="plain"
                          size={34}
                          onPress={() => confirmDelete(event)}
                        />
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </Card>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: space.lg, width: '100%', minWidth: 0 },
  wrapWide: { flexDirection: 'row', alignItems: 'flex-start' },
  formCol: { minWidth: 0, width: '100%' },
  listCol: { minWidth: 0, width: '100%' },
  colLeft: { flex: 1, minWidth: 0, maxWidth: 460 },
  colRight: { flex: 1.25, minWidth: 0 },
  listHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  itemCard: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 4,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
