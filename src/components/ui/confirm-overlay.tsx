import React from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, space, usePalette } from '@/constants/theme';

import { Button } from './button';
import { Txt } from './text';

type ConfirmOverlayProps = {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Diálogo de confirmación dentro de pantalla compatible con Web/PWA, iOS y Android (sin `Alert.alert`). */
export const ConfirmOverlay = ({
  visible,
  title,
  body,
  confirmLabel = 'Eliminar',
  cancelLabel = 'Cancelar',
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmOverlayProps) => {
  const c = usePalette();
  if (!visible) return null;

  return (
    <View style={styles.backdrop}>
      <View style={[styles.card, { backgroundColor: c.card, borderColor: c.separator }]}>
        <Txt variant="headline" style={styles.title}>
          {title}
        </Txt>
        <Txt variant="subhead" color={c.secondary} style={styles.body}>
          {body}
        </Txt>
        <View style={styles.actions}>
          <Button
            title={cancelLabel}
            variant="secondary"
            disabled={loading}
            onPress={onCancel}
            style={{ flex: 1 }}
          />
          <Button
            title={loading ? 'Borrando...' : confirmLabel}
            variant="destructive"
            loading={loading}
            onPress={onConfirm}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: space.xl,
    zIndex: 40,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    padding: space.xl,
    gap: space.md,
  },
  title: {
    fontWeight: '800',
    textAlign: 'center',
  },
  body: {
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: space.sm,
    marginTop: space.xs,
  },
});
