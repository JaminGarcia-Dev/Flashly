import { X } from 'lucide-react-native';
import React, { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, space, usePalette } from '@/constants/theme';
import { filterStampsByCategory, type FlashStamp, type StampCategory } from '@/domain/flash-stamp';

import { IconButton, PressableScale, Txt } from '../ui';
import { StampView } from './stamp-view';

type StampPickerProps = {
  visible: boolean;
  onClose: () => void;
  onSelectStamp: (stamp: FlashStamp) => void;
};

const CATEGORIES: { id: StampCategory | 'all'; label: string }[] = [
  { id: 'all', label: '⚡ Todos' },
  { id: 'campus', label: '🦅 Campus' },
  { id: 'examenes', label: '📚 Exámenes' },
  { id: 'reacciones', label: '🔥 Reacciones' },
];

export const StampPicker = ({ visible, onClose, onSelectStamp }: StampPickerProps) => {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const [selectedCategory, setSelectedCategory] = useState<StampCategory | 'all'>('all');

  const stamps = filterStampsByCategory(selectedCategory);

  return (
    <Modal visible={visible} animationType="slide" transparent presentationStyle="overFullScreen" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable onPress={onClose} style={StyleSheet.absoluteFill} />

        <View style={[styles.sheet, { backgroundColor: c.card, paddingBottom: Math.max(insets.bottom, space.lg) }]}>
          {/* Manija superior */}
          <View style={styles.handleContainer}>
            <View style={[styles.handle, { backgroundColor: c.separator }]} />
          </View>

          {/* Encabezado */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Txt variant="title3" style={{ fontWeight: '800' }}>
                FlashStamps
              </Txt>
              <Txt variant="footnote" color={c.secondary}>
                Sellos universitarios oficiales para expresarte
              </Txt>
            </View>
            <IconButton icon={<X size={20} color={c.label} />} label="Cerrar" variant="plain" size={36} onPress={onClose} />
          </View>

          {/* Selector de Categorías */}
          <View style={styles.categoriesBar}>
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <PressableScale
                  key={cat.id}
                  onPress={() => setSelectedCategory(cat.id)}
                  style={[
                    styles.catPill,
                    {
                      backgroundColor: active ? c.accentFill : c.fill,
                      borderColor: active ? c.accentText : 'transparent',
                    },
                  ]}>
                  <Txt
                    variant="caption"
                    style={{
                      color: active ? c.accentText : c.secondary,
                      fontWeight: active ? '800' : '600',
                    }}>
                    {cat.label}
                  </Txt>
                </PressableScale>
              );
            })}
          </View>

          {/* Rejilla de Sellos */}
          <FlatList
            data={stamps}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.columnWrapper}
            contentContainerStyle={styles.listContainer}
            renderItem={({ item }) => (
              <View style={styles.itemWrapper}>
                <StampView
                  stamp={item}
                  size="small"
                  interactive
                  onPress={() => {
                    onSelectStamp(item);
                    onClose();
                  }}
                />
              </View>
            )}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '65%',
    minHeight: 380,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 20,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: space.sm,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: radius.pill,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingBottom: space.sm,
  },
  categoriesBar: {
    flexDirection: 'row',
    paddingHorizontal: space.lg,
    paddingVertical: space.xs,
    gap: space.xs,
  },
  catPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    gap: space.sm,
  },
  listContainer: {
    paddingVertical: space.md,
    gap: space.sm,
  },
  itemWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
