import { MessageCircle, Send, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNotifications } from '@/application/notifications-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useResolvedAvatar } from '@/application/use-resolved-avatar';
import { useResponsive } from '@/application/use-responsive';
import { radius, space, usePalette } from '@/constants/theme';
import type { MomentComment } from '@/domain/moment';
import { services } from '@/infrastructure/container';

import { timeAgo } from './time-format';
import { Avatar, ConfirmOverlay, IconButton, PressableScale, Txt } from './ui';
import { useAndroidKeyboardPadding } from './use-keyboard-height';

type MomentCommentsModalProps = {
  visible: boolean;
  momentId: string;
  momentAuthorId?: string;
  momentCreatedAt?: number;
  authorName: string;
  onClose: () => void;
};

const CommentRow = ({
  item,
  now,
  canDelete,
  onDelete,
}: {
  item: MomentComment;
  now: number;
  canDelete: boolean;
  onDelete: () => void;
}) => {
  const c = usePalette();
  const { t } = useLang();
  const livePhoto = useResolvedAvatar(item.authorId, item.authorPhoto);

  return (
    <View style={styles.commentRow}>
      <Avatar name={item.authorName} uri={livePhoto} size={34} />
      <View style={[styles.commentBubble, { backgroundColor: c.fill }]}>
        <View style={styles.commentMeta}>
          <Txt variant="footnote" style={{ fontWeight: '700', flex: 1 }} numberOfLines={1}>
            {item.authorName}
          </Txt>
          <View style={styles.commentMetaRight}>
            <Txt variant="caption" color={c.tertiary}>
              {timeAgo(t.time, item.createdAt, now)}
            </Txt>
            {canDelete ? (
              <IconButton
                icon={<Trash2 size={14} color={c.danger} />}
                label="Eliminar comentario"
                variant="plain"
                size={26}
                onPress={onDelete}
              />
            ) : null}
          </View>
        </View>
        <Txt variant="subhead">{item.text}</Txt>
      </View>
    </View>
  );
};

export const MomentCommentsModal = ({
  visible,
  momentId,
  momentAuthorId,
  momentCreatedAt,
  authorName,
  onClose,
}: MomentCommentsModalProps) => {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { modalTopPadding, safeBottom } = useResponsive();
  const kb = useAndroidKeyboardPadding(insets.bottom, { isModal: true });
  const student = useSession((s) => s.student);
  const [comments, setComments] = useState<MomentComment[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmComment, setConfirmComment] = useState<MomentComment | null>(null);
  const [deletingComment, setDeletingComment] = useState(false);

  useEffect(() => {
    if (!visible || !momentId) return;
    return services.moments.observeComments(
      momentId,
      (list) => {
        const cutoff = momentCreatedAt ? momentCreatedAt - 2000 : 0;
        setComments(list.filter((cm) => cm.createdAt >= cutoff));
      },
      () => undefined,
    );
  }, [visible, momentId, momentCreatedAt]);

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed || !student || sending) return;
    setSending(true);
    try {
      await services.moments.addComment(momentId, {
        authorId: student.uid,
        authorName: student.name,
        authorPhoto: student.photoUrl,
        text: trimmed,
      });
      if (momentAuthorId && momentAuthorId !== student.uid) {
        void useNotifications.getState().notify({
          kind: 'moment_comment',
          recipientId: momentAuthorId,
          actorId: student.uid,
          actorName: student.name,
          actorAvatar: student.photoUrl,
          title: `${student.name} comentó tu publicación diaria`,
          body: trimmed,
          targetId: momentId,
          targetRoute: '/(tabs)/today',
        });
      }
      setText('');
    } catch {
      toast.error('No se pudo enviar el comentario');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteComment = async () => {
    if (!confirmComment || deletingComment) return;
    setDeletingComment(true);
    try {
      await services.moments.deleteComment(momentId, confirmComment.id);
      setComments((prev) => prev.filter((item) => item.id !== confirmComment.id));
      setConfirmComment(null);
      toast.success('Comentario eliminado');
    } catch {
      toast.error('No se pudo eliminar el comentario');
    } finally {
      setDeletingComment(false);
    }
  };

  const now = useNow(60_000);
  const myUid = student?.uid ?? '';
  const isAdmin = Boolean(student?.isAdmin);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View onLayout={kb.onLayout} style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={[
            styles.container,
            {
              backgroundColor: c.background,
              paddingBottom: kb.paddingBottom,
            },
          ]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.header, { borderBottomColor: c.separator, paddingTop: modalTopPadding }]}>
          <View style={{ flex: 1 }}>
            <Txt variant="title3">Comentarios</Txt>
            <Txt variant="caption" color={c.secondary}>
              Momento de {authorName}
            </Txt>
          </View>
          <IconButton icon={<X size={20} color={c.label} />} label="Cerrar" variant="fill" size={38} onPress={onClose} />
        </View>

        <FlatList
          data={comments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={[styles.emptyIcon, { backgroundColor: c.fill }]}>
                <MessageCircle size={26} color={c.secondary} />
              </View>
              <Txt variant="headline">Sin comentarios aún</Txt>
              <Txt variant="subhead" color={c.secondary} center>
                Sé el primero en comentar esta publicación.
              </Txt>
            </View>
          }
          renderItem={({ item }) => (
            <CommentRow
              item={item}
              now={now}
              canDelete={Boolean(myUid) && (item.authorId === myUid || momentAuthorId === myUid || isAdmin)}
              onDelete={() => setConfirmComment(item)}
            />
          )}
        />

        <View
          style={[
            styles.composer,
            {
              borderTopColor: c.separator,
              paddingBottom: kb.keyboardOpen ? space.sm : Math.max(safeBottom, Platform.OS === 'android' ? 32 : space.md),
            },
          ]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Escribe un comentario..."
            placeholderTextColor={c.tertiary}
            maxLength={200}
            multiline
            style={[styles.input, { backgroundColor: c.fill, color: c.label }]}
          />
          <PressableScale
            onPress={handleSend}
            disabled={!text.trim() || sending}
            style={[
              styles.sendBtn,
              { backgroundColor: text.trim() ? c.tint : c.fill, opacity: text.trim() ? 1 : 0.5 },
            ]}>
            <Send size={18} color={text.trim() ? c.onTint : c.secondary} />
          </PressableScale>
        </View>
        </KeyboardAvoidingView>
        <ConfirmOverlay
          visible={Boolean(confirmComment)}
          title="Eliminar comentario"
          body="¿Quieres borrar este comentario?"
          loading={deletingComment}
          onCancel={() => setConfirmComment(null)}
          onConfirm={() => void handleDeleteComment()}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  list: { padding: space.lg, gap: space.md, flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xxl, gap: space.sm },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  commentRow: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  commentBubble: { flex: 1, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.md, gap: 2 },
  commentMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  commentMetaRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderRadius: radius.lg,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: 15,
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
