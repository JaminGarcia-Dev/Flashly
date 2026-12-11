import { router, useLocalSearchParams } from 'expo-router';
import { Bell, BellRing, CalendarDays, CalendarX, Clock, MapPin, Trash2, X } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { actionSheet } from '@/application/action-sheet-store';
import { useEventReminders } from '@/application/event-reminders-store';
import { useEvents } from '@/application/events-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useResponsive } from '@/application/use-responsive';
import { EventCover, usePlaceLabel } from '@/components/event-card';
import { useErrorText } from '@/components/localize-error';
import { formatEventSpan, longDate } from '@/components/time-format';
import { Button, Chip, EmptyState, IconButton, SheetHeader, SpeakButton, Txt } from '@/components/ui';
import { useReducedMotion, space, usePalette } from '@/constants/theme';
import { buildAccessibleEventAnnouncement } from '@/domain/accessibility';
import { eventStatus, formatEventAudienceLabel, type CampusEvent } from '@/domain/event';

const InfoRow = ({ icon, text }: { icon: React.ReactNode; text: string }) => (
  <View style={styles.info}>
    {icon}
    <Txt variant="callout" style={{ flex: 1 }}>
      {text}
    </Txt>
  </View>
);

const ReminderButton = ({ event }: { event: CampusEvent }) => {
  const c = usePalette();
  const { t } = useLang();
  const on = useEventReminders((s) => s.ids.includes(event.id));
  const toggle = async () => {
    const result = await useEventReminders.getState().toggle(event).catch(() => 'denied' as const);
    const message = { on: t.event.reminderOn, off: t.event.reminderOff, 'too-late': t.event.reminderTooLate, denied: t.event.reminderDenied }[result];
    if (result === 'on' || result === 'off') toast.success(message);
    else toast.error(message);
  };
  return (
    <Button
      title={on ? t.event.reminding : t.event.remind}
      variant={on ? 'tinted' : 'primary'}
      icon={on ? <BellRing size={20} color={c.tint} /> : <Bell size={20} color={c.onTint} />}
      onPress={toggle}
    />
  );
};

export default function EventDetail() {
  const c = usePalette();
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { shellStyle } = useResponsive();
  const errorText = useErrorText();
  const placeLabel = usePlaceLabel();
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = useEvents((s) => s.events.find((item) => item.id === id));
  const isAdmin = useSession((s) => s.student?.isAdmin === true);
  const now = useNow(30_000);

  if (!event) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background }}>
        <SheetHeader title={t.discover.events} onClose={() => router.back()} closeLabel={t.common.close} />
        <EmptyState bare icon={<CalendarX size={24} color="#FFFFFF" />} title={t.event.notFound} />
      </View>
    );
  }

  const status = eventStatus(event, now);
  const place = placeLabel(event.location);
  const audienceLabel = formatEventAudienceLabel(event);
  const spanLabel = formatEventSpan(t.time, event, now);
  const speechSummary = buildAccessibleEventAnnouncement(event, spanLabel, place);
  const confirmDelete = () =>
    actionSheet.confirm({
      title: t.event.deleteTitle,
      message: t.event.deleteBody,
      confirmLabel: t.event.deleteConfirm,
      destructive: true,
      onConfirm: () => {
        void useEvents
          .getState()
          .remove(event.id)
          .then(() => {
            toast.success(t.event.deleted);
            router.back();
          })
          .catch((error: unknown) => toast.error(errorText(error)));
      },
    });

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space.xxl }}>
        <View style={shellStyle(820)}>
          <EventCover imageUri={event.imageUrl} imageAspect={event.imageAspect} imageFit={event.imageFit} />
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.springify().damping(18)} style={styles.body}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
                {status === 'live' ? <Chip label={t.event.live} color={c.danger} textColor="#FFFFFF" /> : null}
                {status === 'soon' ? <Chip label={t.event.soon} color={c.tint} textColor={c.onTint} /> : null}
                {audienceLabel ? <Chip label={audienceLabel} color={c.tintFill} textColor={c.accentText} /> : null}
              </View>
              <SpeakButton id={`event-detail-${event.id}`} text={speechSummary} />
            </View>
            <Txt variant="title1" accessibilityRole="header">{event.title}</Txt>
            <View style={{ gap: space.md }}>
              <InfoRow icon={<CalendarDays size={20} color={c.tint} />} text={longDate(t.time, event.startsAt)} />
              <InfoRow icon={<Clock size={20} color={c.tint} />} text={formatEventSpan(t.time, event, now)} />
              {place ? <InfoRow icon={<MapPin size={20} color={c.tint} />} text={place} /> : null}
            </View>
            {event.description ? (
              <View style={{ gap: space.xs }}>
                <Txt variant="headline">{t.event.about}</Txt>
                <Txt variant="body" color={c.secondary}>
                  {event.description}
                </Txt>
              </View>
            ) : null}
            {status === 'live' || status === 'ended' ? (
              <Txt variant="footnote" color={c.secondary} center>
                {status === 'live' ? t.event.reminderTooLate : t.event.ended}
              </Txt>
            ) : (
              <ReminderButton event={event} />
            )}
            {isAdmin ? <Button title={t.event.deleteConfirm} variant="destructive" icon={<Trash2 size={18} color={c.danger} />} onPress={confirmDelete} /> : null}
          </Animated.View>
        </View>
      </ScrollView>
      <View style={[styles.close, { top: insets.top + space.sm }]}>
        <IconButton icon={<X size={20} color="#FFFFFF" />} label={t.common.close} variant="glass" onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: space.xl, gap: space.lg },
  info: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  close: { position: 'absolute', left: space.lg },
});
