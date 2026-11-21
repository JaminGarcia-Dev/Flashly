import { Copy, Edit3, Pin, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { copyText } from '@/application/clipboard';
import { toast } from '@/application/toast-store';
import { PressableScale, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import type { DirectMessage } from '@/domain/direct-message';

type MessageActionSheetProps = {
  visible: boolean;
  message: DirectMessage | null;
  myUid: string;
  isPinned: boolean;
  onClose: () => void;
  onTogglePin: () => void;
  onStartEdit: () => void;
  onDeleteForMe: () => void;
  onDeleteForEveryone: () => void;
};

/** Hoja inferior de acciones sobre un mensaje directo (copiar, fijar, editar o eliminar). */
export const MessageActionSheet = ({
  visible,
  message,
  myUid,
  isPinned,
  onClose,
  onTogglePin,
  onStartEdit,
  onDeleteForMe,
  onDeleteForEveryone,
}: MessageActionSheetProps) => {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const canCopyText = Boolean(message?.mediaType === 'text' && message.text && !message.isDeleted);
  const isMineAndEditable = message?.senderId === myUid && message.mediaType === 'text' && !message.isDeleted;
  const isMineAndDeletable = message?.senderId === myUid && !message.isDeleted;

  const handleCopy = () => {
    const value = message?.text ?? '';
    onClose();
    void copyText(value).then((ok) => {
      if (ok) toast.success('Texto copiado');
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar menú" />
        <View
          style={[
            styles.actionSheet,
            {
              backgroundColor: c.card,
              borderColor: c.separator,
              paddingBottom: Math.max(insets.bottom, space.md) + space.md,
            },
          ]}>
          <View style={[styles.handle, { backgroundColor: c.separator }]} />
          <Txt variant="headline" style={styles.title}>
            Opciones del mensaje
          </Txt>

          {canCopyText ? (
            <PressableScale onPress={handleCopy} style={[styles.actionRow, { borderBottomColor: c.separator }]}>
              <Copy size={18} color={c.label} />
              <Txt variant="body" style={styles.actionText}>
                Copiar texto
              </Txt>
            </PressableScale>
          ) : null}

          <PressableScale onPress={onTogglePin} style={[styles.actionRow, { borderBottomColor: c.separator }]}>
            <Pin size={18} color={c.accentText} />
            <Txt variant="body" style={styles.actionText}>
              {isPinned ? 'Desfijar mensaje' : 'Fijar mensaje'}
            </Txt>
          </PressableScale>

          {isMineAndEditable ? (
            <PressableScale onPress={onStartEdit} style={[styles.actionRow, { borderBottomColor: c.separator }]}>
              <Edit3 size={18} color={c.label} />
              <Txt variant="body" style={styles.actionText}>
                Editar mensaje
              </Txt>
            </PressableScale>
          ) : null}

          <PressableScale
            onPress={onDeleteForMe}
            style={[styles.actionRow, isMineAndDeletable && { borderBottomColor: c.separator }]}>
            <Trash2 size={18} color={c.secondary} />
            <Txt variant="body" color={c.secondary} style={styles.actionText}>
              Borrar para mí
            </Txt>
          </PressableScale>

          {isMineAndDeletable ? (
            <PressableScale onPress={onDeleteForEveryone} style={[styles.actionRow, { borderBottomWidth: 0 }]}>
              <Trash2 size={18} color="#FF3B30" />
              <Txt variant="body" style={styles.destructiveText}>
                Borrar para todos
              </Txt>
            </PressableScale>
          ) : null}

          <PressableScale
            onPress={onClose}
            style={[styles.cancelButton, { backgroundColor: c.fill, borderColor: c.separator }]}>
            <Txt variant="body" style={styles.cancelText}>
              Cancelar
            </Txt>
          </PressableScale>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: space.xs,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    marginBottom: space.xs,
  },
  title: {
    marginBottom: space.xs,
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 48,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionText: {
    fontWeight: '600',
  },
  destructiveText: {
    color: '#FF3B30',
    fontWeight: '700',
  },
  cancelButton: {
    marginTop: space.sm,
    minHeight: 48,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontWeight: '700',
  },
});
