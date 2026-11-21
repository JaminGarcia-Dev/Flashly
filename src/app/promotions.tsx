import { router } from 'expo-router';
import { ChevronLeft, MapPin, Plus, QrCode, Sparkles, Tag, Trash2, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { actionSheet } from '@/application/action-sheet-store';
import { usePromotions } from '@/application/promotions-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { usePublishPromotion } from '@/application/use-publishing';
import { EventCover } from '@/components/event-card';
import { CoverPicker } from '@/components/event-form/cover-picker';
import { useErrorText } from '@/components/localize-error';
import { PromoQrModal } from '@/components/promotions/promo-qr-modal';
import { Button, Card, Chip, ChoiceChip, Field, IconButton, PressableScale, Txt } from '@/components/ui';
import { useCoverSelection } from '@/components/use-cover-selection';
import { radius, space, usePalette } from '@/constants/theme';
import {
  PROMOTION_CATEGORIES,
  PROMOTION_DURATIONS,
  type Promotion,
  type PromotionCategory,
  type PromotionDurationPreset,
} from '@/domain/promotion';

export default function PromotionsScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const errorText = useErrorText();
  const student = useSession((s) => s.student);
  const items = usePromotions((s) => s.items);
  const removePromo = usePromotions((s) => s.remove);
  const publishPromo = usePublishPromotion();

  const [selectedCategory, setSelectedCategory] = useState<PromotionCategory | 'all'>('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [qrPromo, setQrPromo] = useState<Promotion | null>(null);

  // Estado del formulario de nuevo convenio (solo crear y borrar; nunca editar)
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

  const canManage = Boolean(student?.isAdmin);

  const filterTabs: { key: PromotionCategory | 'all'; label: string }[] = useMemo(
    () => [{ key: 'all', label: 'Todas' }, ...PROMOTION_CATEGORIES],
    [],
  );

  const visible = useMemo(
    () => (selectedCategory === 'all' ? items : items.filter((p) => p.category === selectedCategory)),
    [items, selectedCategory],
  );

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
      setComposerOpen(false);
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (promo: Promotion) => {
    actionSheet.confirm({
      title: 'Eliminar promoción',
      message: `¿Seguro que quieres quitar "${promo.title}" (${promo.businessName}) para toda la comunidad?`,
      confirmLabel: 'Eliminar',
      destructive: true,
      onConfirm: () => {
        void removePromo(promo.id, student?.uid)
          .then(() => toast.success('Promoción eliminada'))
          .catch((error) => toast.error(errorText(error)));
      },
    });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Encabezado */}
      <View style={styles.header}>
        <IconButton icon={<ChevronLeft size={24} color={c.label} />} label="Volver" variant="plain" size={40} onPress={() => router.back()} />
        <View style={{ flex: 1 }}>
          <Txt variant="title2">Convenios y Promociones</Txt>
          <Txt variant="footnote" color={c.secondary}>
            Beneficios locales, cupones QR y descuentos UTSV
          </Txt>
        </View>
        {canManage ? (
          <Button
            title={composerOpen ? 'Cerrar' : 'Nueva'}
            variant={composerOpen ? 'secondary' : 'primary'}
            compact
            icon={composerOpen ? <X size={16} color={c.label} /> : <Plus size={16} color={c.onTint} />}
            onPress={() => setComposerOpen((prev) => !prev)}
          />
        ) : null}
      </View>

      {/* Formulario rápido para administradores (solo crear) */}
      {composerOpen && canManage ? (
        <ScrollView
          style={{ maxHeight: '65%' }}
          contentContainerStyle={[styles.composerScroll, { borderBottomColor: c.separator }]}
          keyboardShouldPersistTaps="handled">
          <Card style={[styles.composerCard, { borderColor: c.tint }]}>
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
              <View style={{ flex: 1 }}>
                <Txt variant="subhead" style={{ fontWeight: '600' }}>Exclusivo Flashly Plus / Pro</Txt>
                <Txt variant="caption" color={c.secondary}>Destaca el beneficio para suscriptores</Txt>
              </View>
              <Switch
                value={isPlusExclusive}
                onValueChange={setIsPlusExclusive}
                trackColor={{ false: c.fill, true: c.tint }}
              />
            </View>

            <Button
              title={submitting ? 'Publicando...' : 'Publicar convenio'}
              loading={submitting}
              onPress={handleCreate}
            />
          </Card>
        </ScrollView>
      ) : null}

      {/* Categorías */}
      <View style={styles.catBar}>
        <FlatList
          data={filterTabs}
          keyExtractor={(item) => item.key}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.sm }}
          renderItem={({ item }) => {
            const isSelected = selectedCategory === item.key;
            return (
              <PressableScale
                onPress={() => setSelectedCategory(item.key)}
                style={[
                  styles.catChip,
                  { backgroundColor: isSelected ? c.tint : c.fill },
                ]}>
                <Txt
                  variant="subhead"
                  style={{
                    color: isSelected ? c.onTint : c.secondary,
                    fontWeight: isSelected ? '700' : '500',
                  }}>
                  {item.label}
                </Txt>
              </PressableScale>
            );
          }}
        />
      </View>

      {/* Lista de Promociones */}
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + space.xxl }]}
        ListEmptyComponent={
          <Card style={styles.emptyCard}>
            <Sparkles size={28} color={c.secondary} />
            <Txt variant="headline" style={{ textAlign: 'center' }}>
              Sin promociones en esta categoría
            </Txt>
            <Txt variant="subhead" color={c.secondary} style={{ textAlign: 'center' }}>
              {canManage
                ? 'Toca "Nueva" arriba para publicar un convenio con imagen y duración variable o permanente.'
                : 'Pronto habrá nuevos convenios disponibles para ti.'}
            </Txt>
          </Card>
        }
        renderItem={({ item }) => (
          <Card style={[styles.card, { borderColor: c.separator }]}>
            {item.imageUrl ? (
              <View style={styles.coverClip}>
                <EventCover
                  imageUri={item.imageUrl}
                  imageAspect={item.imageAspect}
                  imageFit={item.imageFit}
                  maxHeight={420}
                />
              </View>
            ) : null}

            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Txt variant="caption" color={c.secondary} style={{ textTransform: 'uppercase' }}>
                  {item.businessName}
                </Txt>
                <Txt variant="title3" style={{ fontWeight: '800' }}>
                  {item.title}
                </Txt>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <Chip label={item.discountBadge} color={c.accentFill} textColor={c.accentText} />
                {canManage ? (
                  <IconButton
                    icon={<Trash2 size={17} color={c.danger} />}
                    label={`Eliminar ${item.title}`}
                    variant="plain"
                    size={34}
                    onPress={() => handleDelete(item)}
                  />
                ) : null}
              </View>
            </View>

            <Txt variant="body" color={c.secondary}>
              {item.description}
            </Txt>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <MapPin size={14} color={c.secondary} />
              <Txt variant="footnote" color={c.secondary} style={{ flex: 1 }}>
                {item.location} · Vigencia: {item.isPermanent ? 'Para siempre' : item.validUntil}
              </Txt>
            </View>

            <View style={[styles.cardFoot, { borderTopColor: c.separator }]}>
              {item.isPlusExclusive ? (
                <Chip label="EXCLUSIVO PLUS" color={c.accentFill} textColor={c.accentText} />
              ) : (
                <Chip label={item.isPermanent ? 'Permanente' : 'Por tiempo limitado'} color={c.fill} textColor={c.secondary} />
              )}
              <Button
                title="Generar QR"
                variant="secondary"
                compact
                icon={<QrCode size={16} color={c.tint} />}
                onPress={() => setQrPromo(item)}
              />
            </View>
          </Card>
        )}
      />

      <PromoQrModal promo={qrPromo} student={student} onClose={() => setQrPromo(null)} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  composerScroll: {
    paddingHorizontal: space.xl,
    paddingBottom: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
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
  catBar: {
    paddingVertical: space.xs,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  list: {
    padding: space.xl,
    gap: space.lg,
  },
  emptyCard: {
    padding: space.xl,
    alignItems: 'center',
    gap: space.sm,
  },
  card: {
    padding: space.lg,
    gap: space.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  coverClip: {
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: space.sm,
  },
  cardFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
