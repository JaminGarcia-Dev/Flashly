import { router } from 'expo-router';
import { ExternalLink, MapPin, QrCode, Tag, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { actionSheet } from '@/application/action-sheet-store';
import { usePromotions } from '@/application/promotions-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useResponsive } from '@/application/use-responsive';
import { useErrorText } from '@/components/localize-error';
import { PromotionForm } from '@/components/promotions/promotion-form';
import { PromoQrModal } from '@/components/promotions/promo-qr-modal';
import { Button, Card, Chip, ChoiceChip, IconButton, SearchField, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import { PROMOTION_CATEGORIES, type Promotion, type PromotionCategory } from '@/domain/promotion';

/** Panel administrativo para crear, listar, previsualizar QR y eliminar convenios sin salir de /admin. */
export const AdminPromotionsPanel = () => {
  const c = usePalette();
  const errorText = useErrorText();
  const { isWide } = useResponsive();
  const student = useSession((s) => s.student);
  const items = usePromotions((s) => s.items);
  const removePromo = usePromotions((s) => s.remove);

  const [categoryFilter, setCategoryFilter] = useState<PromotionCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [qrPromo, setQrPromo] = useState<Promotion | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.businessName.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.couponCode.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, items, query]);

  const confirmDelete = (promo: Promotion) => {
    actionSheet.confirm({
      title: 'Eliminar promoción',
      message: `¿Seguro que quieres quitar "${promo.title}" (${promo.businessName}) para toda la comunidad?`,
      confirmLabel: 'Eliminar',
      destructive: true,
      onConfirm: () => {
        void removePromo(promo.id, student?.uid)
          .then(() => toast.success('Promoción eliminada del campus'))
          .catch((error) => toast.error(errorText(error)));
      },
    });
  };

  return (
    <View style={[styles.wrap, isWide && styles.wrapWide]}>
      <View style={isWide ? styles.colLeft : { minWidth: 0, width: '100%' }}>
        <PromotionForm />
      </View>

      <View style={isWide ? styles.colRight : { minWidth: 0, width: '100%' }}>
        <Card style={{ gap: space.md, minWidth: 0 }}>
          <View style={styles.headRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="title3" style={{ fontWeight: '800' }}>
                Convenios activos ({filtered.length})
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                Incluye convenios base UTSV y los creados por administración
              </Txt>
            </View>
            <Button
              title="Vista alumno"
              variant="secondary"
              compact
              icon={<ExternalLink size={14} color={c.tint} />}
              onPress={() => router.push('/promotions')}
            />
          </View>

          <SearchField value={query} onChange={setQuery} placeholder="Buscar comercio, cupón o ubicación..." clearLabel="Borrar búsqueda" />

          <View style={styles.chipsRow}>
            <ChoiceChip label="Todas" selected={categoryFilter === 'all'} onPress={() => setCategoryFilter('all')} />
            {PROMOTION_CATEGORIES.map((cat) => (
              <ChoiceChip
                key={cat.key}
                label={cat.label}
                selected={categoryFilter === cat.key}
                onPress={() => setCategoryFilter(cat.key)}
              />
            ))}
          </View>

          {filtered.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: space.xl, gap: space.xs }}>
              <Tag size={26} color={c.secondary} />
              <Txt variant="subhead" color={c.secondary}>
                Sin convenios con ese filtro.
              </Txt>
            </View>
          ) : (
            <View style={{ gap: space.sm }}>
              {filtered.map((item) => (
                <View key={item.id} style={[styles.promoRow, { backgroundColor: c.fill, borderColor: c.separator }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.sm }}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                        <Txt variant="caption" color={c.secondary} style={{ fontWeight: '700', textTransform: 'uppercase' }}>
                          {item.businessName}
                        </Txt>
                        <Chip label={item.discountBadge} color={c.accentFill} textColor={c.accentText} />
                        {item.isPlusExclusive ? <Chip label="PLUS" color={c.card} textColor={c.accentText} /> : null}
                      </View>
                      <Txt variant="headline" style={{ fontWeight: '700' }}>
                        {item.title}
                      </Txt>
                      <Txt variant="footnote" color={c.secondary} numberOfLines={2}>
                        {item.description}
                      </Txt>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.md, marginTop: 2 }}>
                        <Txt variant="caption" color={c.accentText} style={{ fontWeight: '700' }}>
                          Cupón: {item.couponCode}
                        </Txt>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <MapPin size={12} color={c.secondary} />
                          <Txt variant="caption" color={c.secondary}>
                            {item.location} · {item.isPermanent ? 'Permanente' : item.validUntil}
                          </Txt>
                        </View>
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                      <IconButton
                        icon={<QrCode size={17} color={c.tint} />}
                        label={`Probar QR de ${item.title}`}
                        variant="plain"
                        size={34}
                        onPress={() => setQrPromo(item)}
                      />
                      <IconButton
                        icon={<Trash2 size={17} color={c.danger} />}
                        label={`Eliminar ${item.title}`}
                        variant="plain"
                        size={34}
                        onPress={() => confirmDelete(item)}
                      />
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </Card>
      </View>

      <PromoQrModal promo={qrPromo} student={student} onClose={() => setQrPromo(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: space.lg, width: '100%', minWidth: 0 },
  wrapWide: { flexDirection: 'row', alignItems: 'flex-start' },
  colLeft: { flex: 1, minWidth: 0, maxWidth: 460 },
  colRight: { flex: 1.25, minWidth: 0 },
  headRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  promoRow: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
