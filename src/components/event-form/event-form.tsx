import { Megaphone, Send } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { PublishStep } from '@/application/publish-moment';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { usePublishEvent } from '@/application/use-publishing';
import { useCoverSelection } from '@/components/use-cover-selection';
import { space, usePalette } from '@/constants/theme';
import { EVENT_DURATIONS, EVENT_LIMITS, type EventKind } from '@/domain/event';
import { UTSV_CAREER_IDS, UTSV_CAREERS, type UtsvCareer } from '@/domain/academic-support';
import { SEMESTER_VALUES } from '@/domain/student';
import { defaultStart } from '@/domain/event-schedule';
import { CAMPUS_PLACES, type CampusPlace } from '@/domain/place';

import { EventCard } from '../event-card';
import { useErrorText } from '../localize-error';
import { PLACE_VISUALS } from '../place-visuals';
import { durationLabel } from '../time-format';
import { Button, Card, ChoiceChip, Field, Txt } from '../ui';
import { CoverPicker } from './cover-picker';
import { SchedulePicker } from './schedule-picker';

const Label = ({ children }: { children: string }) => {
  const c = usePalette();
  return (
    <Txt variant="footnote" color={c.secondary} style={styles.label}>
      {children}
    </Txt>
  );
};

/** Formulario de evento o aviso escolar: portada opcional, fecha de inicio y duración variable o permanente. */
export const EventForm = () => {
  const c = usePalette();
  const { t } = useLang();
  const errorText = useErrorText();
  const uid = useSession((s) => s.student?.uid ?? '');
  const authorName = useSession((s) => s.student?.name);
  const publishEvent = usePublishEvent();
  const now = useNow(60_000);
  const [kind, setKind] = useState<EventKind>('evento');
  const cover = useCoverSelection();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState(() => defaultStart(Date.now()));
  const [duration, setDuration] = useState<number>(120);
  const [isPermanent, setIsPermanent] = useState(false);
  const [place, setPlace] = useState<CampusPlace | 'other' | null>(null);
  const [otherPlace, setOtherPlace] = useState('');
  const [targetCareer, setTargetCareer] = useState<UtsvCareer | undefined>(undefined);
  const [targetSemester, setTargetSemester] = useState<string | undefined>(undefined);
  const [step, setStep] = useState<PublishStep | null>(null);
  const location = place === 'other' ? otherPlace.trim() : (place ?? '');
  const effectiveStartsAt = startsAt <= now ? defaultStart(now) : startsAt;

  const handleSelectKind = (nextKind: EventKind) => {
    setKind(nextKind);
    if (nextKind === 'aviso' && duration < 1440 && !isPermanent) {
      setDuration(4320); // 3 días por defecto para avisos escolares
    }
  };

  const reset = () => {
    setKind('evento');
    cover.resetCover();
    setTitle('');
    setDescription('');
    setIsPermanent(false);
    setDuration(120);
    setPlace(null);
    setOtherPlace('');
    setTargetCareer(undefined);
    setTargetSemester(undefined);
    setStartsAt(defaultStart(Date.now()));
  };

  const publish = async () => {
    setStep('save');
    try {
      await publishEvent(
        {
          draft: {
            title,
            description,
            location,
            kind,
            isPermanent,
            startsAt: kind === 'aviso' ? Math.min(effectiveStartsAt, now) : effectiveStartsAt,
            durationMinutes: duration,
            ...(targetCareer ? { targetCareer } : {}),
            ...(targetSemester ? { targetSemester } : {}),
          },
          coverUri: cover.uri,
          imageAspect: cover.imageAspect,
          imageFit: cover.imageFit,
          createdBy: uid,
          createdByName: authorName,
        },
        setStep,
      );
      toast.success(kind === 'aviso' ? 'Aviso escolar publicado en Descubrir y Hoy' : t.admin.published);
      reset();
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setStep(null);
    }
  };

  const previewStartsAt = kind === 'aviso' ? now : effectiveStartsAt;
  const previewEndsAt = isPermanent ? previewStartsAt + 3650 * 86_400_000 : previewStartsAt + duration * 60_000;

  return (
    <Card style={styles.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Megaphone size={20} color={c.tint} />
        <Txt variant="title3">{kind === 'aviso' ? 'Nuevo aviso escolar' : t.admin.newEvent}</Txt>
      </View>

      <View style={styles.wrap}>
        <ChoiceChip label="Evento con fecha" selected={kind === 'evento'} onPress={() => handleSelectKind('evento')} />
        <ChoiceChip label="Aviso escolar" selected={kind === 'aviso'} onPress={() => handleSelectKind('aviso')} />
      </View>

      <Txt variant="caption" color={c.secondary}>
        {kind === 'aviso'
          ? 'Los avisos aparecen desde hoy en Descubrir y en la barra de avisos de Los momentos de hoy.'
          : 'Los eventos con fecha futura también se muestran como anuncio previo hasta que terminen.'}
      </Txt>

      <CoverPicker
        uri={cover.uri}
        naturalAspect={cover.naturalAspect}
        aspectPreset={cover.aspectPreset}
        fitMode={cover.fitMode}
        onChangeAspect={cover.setAspectPreset}
        onChangeFit={cover.setFitMode}
        onMeasureAspect={(ratio) => {
          if (!cover.naturalAspect) cover.setNaturalAspect(ratio);
        }}
        onPick={cover.pickCover}
        onRemove={cover.resetCover}
      />
      <Field label={t.admin.title} value={title} onChangeText={setTitle} placeholder={kind === 'aviso' ? 'Ej. Inscripciones abiertas o Suspensión de clases' : t.admin.titlePlaceholder} maxLength={EVENT_LIMITS.title} />
      <Field
        label={`${t.admin.description} · ${t.common.optional}`}
        value={description}
        onChangeText={setDescription}
        placeholder={t.admin.descriptionPlaceholder}
        maxLength={EVENT_LIMITS.description}
        multiline
      />

      {kind === 'evento' ? (
        <View>
          <Label>{t.admin.when}</Label>
          <SchedulePicker startsAt={effectiveStartsAt} now={now} onChange={setStartsAt} />
        </View>
      ) : null}

      <View>
        <Label>{`${t.admin.duration} (o permanente)`}</Label>
        <View style={styles.wrap}>
          <ChoiceChip
            label="Permanente"
            selected={isPermanent}
            onPress={() => setIsPermanent((prev) => !prev)}
          />
          {EVENT_DURATIONS.map((minutes) => (
            <ChoiceChip
              key={minutes}
              label={durationLabel(t.time, minutes)}
              selected={!isPermanent && duration === minutes}
              onPress={() => {
                setIsPermanent(false);
                setDuration(minutes);
              }}
            />
          ))}
        </View>
      </View>

      <View>
        <Label>{`${t.admin.place} · ${t.common.optional}`}</Label>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {CAMPUS_PLACES.map((option) => {
            const { Icon, color } = PLACE_VISUALS[option];
            const selected = place === option;
            return (
              <ChoiceChip
                key={option}
                label={t.places[option]}
                selected={selected}
                icon={<Icon size={15} color={selected ? c.onTint : color} />}
                onPress={() => setPlace(selected ? null : option)}
              />
            );
          })}
          <ChoiceChip label={t.admin.otherPlace} selected={place === 'other'} onPress={() => setPlace(place === 'other' ? null : 'other')} />
        </ScrollView>
      </View>

      {place === 'other' ? (
        <Field label={t.admin.place} value={otherPlace} onChangeText={setOtherPlace} placeholder={t.admin.otherPlacePlaceholder} maxLength={EVENT_LIMITS.location} autoFocus />
      ) : null}

      <View>
        <Label>{`Carrera destino · ${t.common.optional}`}</Label>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          <ChoiceChip label="Todas las carreras" selected={!targetCareer} onPress={() => setTargetCareer(undefined)} />
          {UTSV_CAREER_IDS.map((id) => {
            const meta = UTSV_CAREERS[id];
            return (
              <ChoiceChip
                key={id}
                label={`${meta.badge} ${meta.shortName}`}
                selected={targetCareer === id}
                onPress={() => setTargetCareer(targetCareer === id ? undefined : id)}
              />
            );
          })}
        </ScrollView>
      </View>

      <View>
        <Label>{`Cuatrimestre destino (1°–10°) · ${t.common.optional}`}</Label>
        <View style={styles.wrap}>
          <ChoiceChip label="Todos" selected={!targetSemester} onPress={() => setTargetSemester(undefined)} />
          {SEMESTER_VALUES.map((sem) => (
            <ChoiceChip
              key={sem}
              label={sem}
              selected={targetSemester === sem}
              onPress={() => setTargetSemester(targetSemester === sem ? undefined : sem)}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: space.sm }}>
        <Label>{t.admin.preview}</Label>
        <EventCard
          event={{
            title: title.trim() || t.admin.previewTitle,
            kind,
            isPermanent,
            startsAt: previewStartsAt,
            endsAt: previewEndsAt,
            location,
            targetCareer,
            targetSemester,
            imageUrl: cover.uri ?? undefined,
            imageAspect: cover.imageAspect,
            imageFit: cover.imageFit,
          }}
          now={now}
        />
      </View>

      <Button
        title={kind === 'aviso' ? 'Publicar aviso escolar' : t.admin.publish}
        icon={<Send size={18} color={c.onTint} />}
        onPress={publish}
        loading={step !== null}
        loadingLabel={step ? t.admin.steps[step] : undefined}
        disabled={title.trim().length < 3}
      />
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { gap: space.lg },
  label: { marginLeft: 4, marginBottom: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  row: { gap: space.sm, paddingHorizontal: 2 },
});
