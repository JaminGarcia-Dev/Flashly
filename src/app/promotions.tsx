import { router } from 'expo-router';
import { ChevronLeft, MapPin, Plus, QrCode, Sparkles, Trash2, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { actionSheet } from '@/application/action-sheet-store';
import { usePromotions } from '@/application/promotions-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useResponsive } from '@/application/use-responsive';
import { EventCover } from '@/components/event-card';
import { useErrorText } from '@/components/localize-error';
import { PromotionForm } from '@/components/promotions/promotion-form';
import { PromoQrModal } from '@/components/promotions/promo-qr-modal';
import { Button, Card, Chip, IconButton, PressableScale, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import {
  PROMOTION_CATEGORIES,
  type Promotion,
  type PromotionCategory,
} from '@/domain/promotion';

export default function PromotionsScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const errorText = useErrorText();
  const { horizontalPadding, isDesktop, shellStyle } = useResponsive();
  const student = useSession((s) => s.student);
  const items = usePromotions((s) => s.items);
  const removePromo = usePromotions((s) => s.remove);

  const [selectedCategory, setSelectedCategory] = useState<PromotionCategory | 'all'>('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [qrPromo, setQrPromo] = useState<Promotion | null>(null);

  const canManage = Boolean(student?.isAdmin);

  const filterTabs: { key: PromotionCategory | 'all'; label: string }[] = useMemo(
    () => [{ key: 'all', label: 'Todas' }, ...PROMOTION_CATEGORIES],
    [],
  );

  const visible = useMemo(
    () => (selectedCategory === 'all' ? items : items.filter((p) => p.category === selectedCategory)),
    [items, selectedCategory],
  );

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
      <View style={[styles.header, shellStyle(1120), { paddingHorizontal: horizontalPadding }]}>
        <IconButton icon={<ChevronLeft size={24} color={c.label} />} label="Volver" variant="plain" size={40} onPress={() => router.back()} />
        <View style={{ flex: 1, minWidth: 0 }}>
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
          contentContainerStyle={[styles.composerScroll, shellStyle(1120), { paddingHorizontal: horizontalPadding, borderBottomColor: c.separator }]}
          keyboardShouldPersistTaps="handled">
          <PromotionForm onCreated={() => setComposerOpen(false)} />
        </ScrollView>
      ) : null}

      {/* Categorías */}
      <View style={[styles.catBar, shellStyle(1120)]}>
        <FlatList
          data={filterTabs}
          keyExtractor={(item) => item.key}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: horizontalPadding, gap: space.sm }}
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
        key={isDesktop ? 'promo-grid-2' : 'promo-list-1'}
        data={visible}
        numColumns={isDesktop ? 2 : 1}
        columnWrapperStyle={isDesktop ? { gap: space.lg } : undefined}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, shellStyle(1120), { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + space.xxl }]}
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
          <Card style={[styles.card, isDesktop && styles.gridCard, { borderColor: c.separator }]}>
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
  gridCard: {
    flex: 1,
    minWidth: 0,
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
