import { Tag } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { usePublishPromotion } from '@/application/use-publishing';
import { CoverPicker } from '@/components/event-form/cover-picker';
import { useErrorText } from '@/components/localize-error';
import { Button, Card, ChoiceChip, Field, Txt } from '@/components/ui';
import { useCoverSelection } from '@/components/use-cover-selection';
import { space, usePalette } from '@/constants/theme';
import {
  PROMOTION_CATEGORIES,
  PROMOTION_DURATIONS,
  type PromotionCategory,
  type PromotionDurationPreset,
} from '@/domain/promotion';

type PromotionFormProps = {
  onCreated?: () => void;
};

/** Formulario reutilizable de creación de convenios y promociones QR para administradores. */
export const PromotionForm = ({ onCreated }: PromotionFormProps) => {
  const c = usePalette();
  const errorText = useErrorText();
  const student = useSession((s) => s.student);
  const publishPromo = usePublishPromotion();

  const [businessName, setBusinessName] = useState('');
  const [title, setTitle] = useState('');
  const [discountBadge, setDiscountBadge] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [category, setCategory] = useState<PromotionCategory>('comida');
  const [durationPreset, setDurationPreset] = useState<PromotionDurationPreset>('permanent');
  const [isPlusExclusive, setIsPlusExclusive] = useState(false);
  const cover = useCoverSelection();
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setBusinessName('');
    setTitle('');
    setDiscountBadge('');
    setDescription('');
    setLocation('');
    setCouponCode('');
    setCategory('comida');
    setDurationPreset('permanent');
    setIsPlusExclusive(false);
    cover.resetCover();
  };

  const handleCreate = async () => {
    if (!student || submitting) return;
    setSubmitting(true);
    try {
      await publishPromo({
        draft: {
          businessName,
          title,
          description,
          discountBadge,
          category,
          location,
          couponCode,
          durationPreset,
          isPlusExclusive,
        },
        coverUri: cover.uri,
        imageAspect: cover.imageAspect,
        imageFit: cover.imageFit,
        createdBy: student.uid,
        createdByName: student.name,
      });
      toast.success('Convenio publicado en campus');
      resetForm();
      onCreated?.();
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card style={[styles.composerCard, { borderColor: c.accentBorder }]}>
      <View style={styles.composerHeader}>
        <Tag size={18} color={c.tint} />
        <Txt variant="headline">Crear convenio o promoción</Txt>
      </View>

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

      <Field
        label="Negocio o institución *"
        value={businessName}
        onChangeText={setBusinessName}
        placeholder="Ej. Cafetería Central UTSV"
        maxLength={60}
      />
      <Field
        label="Título de la promoción *"
        value={title}
        onChangeText={setTitle}
        placeholder="Ej. Combo Estudiantil 2x1"
        maxLength={80}
      />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Field
            label="Descuento *"
            value={discountBadge}
            onChangeText={setDiscountBadge}
            placeholder="Ej. 20% OFF"
            maxLength={24}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field
            label="Código / Cupón *"
            value={couponCode}
            onChangeText={setCouponCode}
            placeholder="Ej. FLASH20"
            maxLength={24}
          />
        </View>
      </View>
      <Field
        label="Descripción *"
        value={description}
        onChangeText={setDescription}
        placeholder="Condiciones, horarios o qué incluye el convenio..."
        multiline
        maxLength={280}
      />
      <Field
        label="Ubicación o lugar de canje *"
        value={location}
        onChangeText={setLocation}
        placeholder="Ej. Entrada Principal UTSV"
        maxLength={60}
      />

      <View style={{ gap: space.xs }}>
        <Txt variant="caption" color={c.secondary} style={{ fontWeight: '700' }}>
          CATEGORÍA
        </Txt>
        <View style={styles.chipWrap}>
          {PROMOTION_CATEGORIES.map((cat) => (
            <ChoiceChip
              key={cat.key}
              label={cat.label}
              selected={category === cat.key}
              onPress={() => setCategory(cat.key)}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: space.xs }}>
        <Txt variant="caption" color={c.secondary} style={{ fontWeight: '700' }}>
          VIGENCIA / DURACIÓN
        </Txt>
        <View style={styles.chipWrap}>
          {PROMOTION_DURATIONS.map((preset) => (
            <ChoiceChip
              key={preset.id}
              label={preset.label}
              selected={durationPreset === preset.id}
              onPress={() => setDurationPreset(preset.id)}
            />
          ))}
        </View>
      </View>

      <View style={[styles.switchRow, { borderColor: c.separator }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="subhead" style={{ fontWeight: '600' }}>Exclusivo Flashly Plus / Pro</Txt>
          <Txt variant="caption" color={c.secondary}>Destaca el beneficio para suscriptores</Txt>
        </View>
        <Switch
          value={isPlusExclusive}
          onValueChange={setIsPlusExclusive}
          trackColor={{ false: c.fill, true: c.tint }}
          accessibilityLabel="Exclusivo Flashly Plus o Pro"
        />
      </View>

      <Button
        title={submitting ? 'Publicando...' : 'Publicar convenio'}
        loading={submitting}
        onPress={handleCreate}
      />
    </Card>
  );
};

const styles = StyleSheet.create({
  composerCard: {
    padding: space.lg,
    gap: space.md,
    borderWidth: 1,
  },
  composerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingTop: space.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
