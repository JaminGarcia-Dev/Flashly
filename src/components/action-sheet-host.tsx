import { Copy, Flag, Trash2, User } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useActionSheet,
  type ActionSheetIcon,
  type ActionSheetOption,
} from '@/application/action-sheet-store';
import { PressableScale, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';

const OptionIcon = ({ icon, color }: { icon?: ActionSheetIcon; color: string }) => {
  if (icon === 'profile') return <User size={19} color={color} />;
  if (icon === 'delete') return <Trash2 size={19} color={color} />;
  if (icon === 'report') return <Flag size={19} color={color} />;
  if (icon === 'copy') return <Copy size={19} color={color} />;
  return null;
};

/** Host global de hojas de acciones y confirmaciones montado en la raíz para iOS/Android PWA y nativo. */
export const ActionSheetHost = () => {
  const current = useActionSheet((s) => s.current);
  const close = useActionSheet((s) => s.close);
  const c = usePalette();
  const insets = useSafeAreaInsets();

  const handleSelect = (option: ActionSheetOption) => {
    const activeId = current?.id;
    useActionSheet.setState((state) => (state.current?.id === activeId ? { current: null } : state));
    option.onPress();
  };

  return (
    <Modal visible={Boolean(current)} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Cerrar menú" />
        {current ? (
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: c.card,
                borderColor: c.separator,
                paddingBottom: Math.max(insets.bottom, space.md) + space.sm,
              },
            ]}>
            <View style={[styles.handle, { backgroundColor: c.separator }]} />
            {current.title ? (
              <View style={styles.header}>
                <Txt variant="headline" center numberOfLines={1}>
                  {current.title}
                </Txt>
                {current.message ? (
                  <Txt variant="footnote" color={c.secondary} center numberOfLines={3}>
                    {current.message}
                  </Txt>
                ) : null}
              </View>
            ) : current.message ? (
              <View style={styles.header}>
                <Txt variant="footnote" color={c.secondary} center numberOfLines={3}>
                  {current.message}
                </Txt>
              </View>
            ) : null}

            <View style={[styles.group, { backgroundColor: c.fill, borderColor: c.separator }]}>
              {current.options.map((option, index) => {
                const destructive = option.tone === 'destructive';
                const fg = destructive ? c.danger : c.label;
                return (
                  <PressableScale
                    key={`${option.label}-${index}`}
                    onPress={() => handleSelect(option)}
                    haptic={destructive ? 'medium' : 'light'}
                    style={[
                      styles.optionRow,
                      index < current.options.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.separator },
                    ]}>
                    <OptionIcon icon={option.icon} color={fg} />
                    <Txt variant="body" color={fg} style={styles.optionLabel}>
                      {option.label}
                    </Txt>
                  </PressableScale>
                );
              })}
            </View>

            <PressableScale
              onPress={close}
              haptic="light"
              style={[styles.cancelBtn, { backgroundColor: c.fill, borderColor: c.separator }]}>
              <Txt variant="body" color={c.label} style={styles.cancelLabel}>
                {current.cancelLabel}
              </Txt>
            </PressableScale>
          </View>
        ) : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.54)',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    gap: space.md,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    marginBottom: space.xs,
  },
  header: {
    gap: 4,
    paddingHorizontal: space.sm,
  },
  group: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: 50,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  optionLabel: {
    fontWeight: '600',
  },
  cancelBtn: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  cancelLabel: {
    fontWeight: '700',
  },
});
