import { Eye, Heart, MessageCircle, Send, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDirectory } from '@/application/directory-store';
import { useSession } from '@/application/session-store';
import { useStories } from '@/application/stories-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useResolvedAvatar } from '@/application/use-resolved-avatar';
import { useResponsive } from '@/application/use-responsive';
import { timeAgo } from '@/components/time-format';
import { Avatar, ConfirmOverlay, IconButton, PressableScale, Txt } from '@/components/ui';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';
import { radius, space, usePalette } from '@/constants/theme';
import {
  STORY_REACTION_META,
  summarizeStoryReactions,
  totalStoryReactions,
  type Story,
  type StoryComment,
  type StoryReactionType,
} from '@/domain/story';
import { services } from '@/infrastructure/container';

type StoryCommentsSheetProps = {
  visible: boolean;
  story: Story | null;
  initialComments?: StoryComment[];
  tab: 'comments' | 'insights';
  onChangeTab: (tab: 'comments' | 'insights') => void;
  onClose: () => void;
};

const StoryCommentRow = ({
  item,
  now,
  canDelete,
  onDelete,
}: {
  item: StoryComment;
  now: number;
  canDelete: boolean;
  onDelete: () => void;
}) => {
  const c = usePalette();
  const { t } = useLang();
  const livePhoto = useResolvedAvatar(item.authorId, item.authorAvatar);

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

/**
 * Hoja modal estilo Instagram dentro del visor de historias:
 * muestra comentarios en vivo, reacciones recibidas y lista de vistas para el autor.
 */
export const StoryCommentsSheet = ({
  visible,
  story,
  initialComments,
  tab,
  onChangeTab,
  onClose,
}: StoryCommentsSheetProps) => {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { modalTopPadding, safeBottom } = useResponsive();
  const kb = useAndroidKeyboardPadding(insets.bottom, { isModal: true });
  const now = useNow(60_000);
  const student = useSession((s) => s.student);
  const people = useDirectory((s) => s.people);
  const isOwner = Boolean(story && student?.uid && story.authorId === student.uid);

  const [commentState, setCommentState] = useState<{ storyId: string; items: StoryComment[] } | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmComment, setConfirmComment] = useState<StoryComment | null>(null);
  const [deletingComment, setDeletingComment] = useState(false);

  const storyId = story?.id;
  useEffect(() => {
    if (!visible || !storyId) return;
    return services.stories.observeComments(
      storyId,
      (list) => setCommentState({ storyId, items: list }),
      () => setCommentState({ storyId, items: [] }),
    );
  }, [visible, storyId]);

  if (!story) return null;

  const commentsLoaded = Boolean(
    (commentState && commentState.storyId === story.id) || initialComments !== undefined,
  );
  const comments =
    commentState && commentState.storyId === story.id
      ? commentState.items
      : (initialComments ?? []);

  const reactionSummary = summarizeStoryReactions(story.reactions);
  const reactionsCount = totalStoryReactions(story);
  const viewsCount = story.views.length;
  const commentsCount = commentsLoaded ? comments.length : (story.commentsCount ?? 0);

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed || !student || sending) return;
    setSending(true);
    try {
      await useStories.getState().addComment(story, trimmed);
      setText('');
    } catch {
      toast.error('No se pudo publicar el comentario');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteComment = async () => {
    if (!confirmComment || deletingComment) return;
    setDeletingComment(true);
    try {
      await useStories.getState().deleteComment(story.id, confirmComment.id);
      setCommentState((prev) =>
        prev && prev.storyId === story.id
          ? { ...prev, items: prev.items.filter((item) => item.id !== confirmComment.id) }
          : prev,
      );
      setConfirmComment(null);
      toast.success('Comentario eliminado');
    } catch {
      toast.error('No se pudo eliminar el comentario');
    } finally {
      setDeletingComment(false);
    }
  };

  const resolvePerson = (uid: string) => {
    if (uid === student?.uid) return { name: student.name, avatar: student.photoUrl, subtitle: 'Tú' };
    const found = people.find((p) => p.id === uid);
    return {
      name: found?.name ?? 'Estudiante UTSV',
      avatar: found?.photoUrl,
      subtitle: found?.group || 'Campus UTSV',
    };
  };

  const reactorEntries = Object.entries(story.reactions ?? {}) as [string, StoryReactionType][];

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
          <View
            style={[
              styles.header,
              {
                borderBottomColor: c.separator,
                paddingTop: modalTopPadding,
              },
            ]}>
            <View style={{ flex: 1 }}>
              <Txt variant="title3">Historia de {story.authorName}</Txt>
              <Txt variant="caption" color={c.secondary}>
                {isOwner
                  ? `👁️ ${viewsCount} ${viewsCount === 1 ? 'vista' : 'vistas'} · ❤️ ${reactionsCount} ${reactionsCount === 1 ? 'reacción' : 'reacciones'} · 💬 ${commentsCount} ${commentsCount === 1 ? 'comentario' : 'comentarios'}`
                  : `💬 ${commentsCount} ${commentsCount === 1 ? 'comentario' : 'comentarios'}`}
              </Txt>
            </View>
            <IconButton icon={<X size={20} color={c.label} />} label="Cerrar" variant="fill" size={38} onPress={onClose} />
          </View>

          {isOwner ? (
            <View style={[styles.tabRow, { borderBottomColor: c.separator }]}>
              <PressableScale
                onPress={() => onChangeTab('comments')}
                style={[
                  styles.tabButton,
                  tab === 'comments' && { borderBottomColor: c.tint, borderBottomWidth: 2 },
                ]}>
                <MessageCircle size={15} color={tab === 'comments' ? c.tint : c.secondary} />
                <Txt variant="subhead" style={{ fontWeight: tab === 'comments' ? '700' : '500', color: tab === 'comments' ? c.label : c.secondary }}>
                  Comentarios ({commentsCount})
                </Txt>
              </PressableScale>
              <PressableScale
                onPress={() => onChangeTab('insights')}
                style={[
                  styles.tabButton,
                  tab === 'insights' && { borderBottomColor: c.tint, borderBottomWidth: 2 },
                ]}>
                <Eye size={15} color={tab === 'insights' ? c.tint : c.secondary} />
                <Txt variant="subhead" style={{ fontWeight: tab === 'insights' ? '700' : '500', color: tab === 'insights' ? c.label : c.secondary }}>
                  Vistas y Likes ({viewsCount}/{reactionsCount})
                </Txt>
              </PressableScale>
            </View>
          ) : null}

          {tab === 'insights' && isOwner ? (
            <ScrollView contentContainerStyle={styles.list}>
              <View style={[styles.summaryBox, { backgroundColor: c.fill }]}>
                <View style={styles.summaryStat}>
                  <Eye size={18} color={c.tint} />
                  <Txt variant="title2">{viewsCount}</Txt>
                  <Txt variant="caption" color={c.secondary}>Vistas</Txt>
                </View>
                <View style={styles.summaryStat}>
                  <Heart size={18} color="#FF2A55" />
                  <Txt variant="title2">{reactionsCount}</Txt>
                  <Txt variant="caption" color={c.secondary}>Reacciones</Txt>
                </View>
                <View style={styles.summaryStat}>
                  <MessageCircle size={18} color={c.accentText} />
                  <Txt variant="title2">{commentsCount}</Txt>
                  <Txt variant="caption" color={c.secondary}>Comentarios</Txt>
                </View>
              </View>

              {reactionSummary.length > 0 ? (
                <View style={styles.chipRow}>
                  {reactionSummary.map((entry) => (
                    <View key={entry.type} style={[styles.reactionChip, { backgroundColor: c.fill }]}>
                      <Txt variant="footnote" style={{ fontWeight: '700' }}>
                        {STORY_REACTION_META[entry.type].emoji} {STORY_REACTION_META[entry.type].label} ({entry.count})
                      </Txt>
                    </View>
                  ))}
                </View>
              ) : null}

              {reactorEntries.length > 0 ? (
                <View style={{ gap: space.sm }}>
                  <Txt variant="footnote" color={c.secondary} style={{ fontWeight: '700' }}>
                    REACCIONES ({reactorEntries.length})
                  </Txt>
                  {reactorEntries.map(([reactorUid, rType]) => {
                    const p = resolvePerson(reactorUid);
                    const meta = STORY_REACTION_META[rType];
                    return (
                      <View key={reactorUid} style={styles.personRow}>
                        <Avatar name={p.name} uri={p.avatar} size={36} />
                        <View style={{ flex: 1 }}>
                          <Txt variant="subhead" style={{ fontWeight: '600' }}>{p.name}</Txt>
                          <Txt variant="caption" color={c.secondary}>{p.subtitle}</Txt>
                        </View>
                        <Txt variant="headline">{meta?.emoji ?? '❤️'}</Txt>
                      </View>
                    );
                  })}
                </View>
              ) : null}

              <View style={{ gap: space.sm }}>
                <Txt variant="footnote" color={c.secondary} style={{ fontWeight: '700' }}>
                  VISTAS ({story.views.length})
                </Txt>
                {story.views.length === 0 ? (
                  <Txt variant="subhead" color={c.secondary}>
                    Aún nadie ha visto esta historia.
                  </Txt>
                ) : (
                  story.views.map((viewerUid) => {
                    const p = resolvePerson(viewerUid);
                    const reacted = story.reactions?.[viewerUid];
                    return (
                      <View key={viewerUid} style={styles.personRow}>
                        <Avatar name={p.name} uri={p.avatar} size={36} />
                        <View style={{ flex: 1 }}>
                          <Txt variant="subhead" style={{ fontWeight: '600' }}>{p.name}</Txt>
                          <Txt variant="caption" color={c.secondary}>{p.subtitle}</Txt>
                        </View>
                        {reacted ? <Txt variant="headline">{STORY_REACTION_META[reacted].emoji}</Txt> : null}
                      </View>
                    );
                  })
                )}
              </View>
            </ScrollView>
          ) : (
            <>
              <FlatList
                data={comments}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                keyboardShouldPersistTaps="handled"
                ListHeaderComponent={
                  isOwner && reactionSummary.length > 0 ? (
                    <View style={styles.chipRow}>
                      {reactionSummary.map((entry) => (
                        <View key={entry.type} style={[styles.reactionChip, { backgroundColor: c.fill }]}>
                          <Txt variant="caption" style={{ fontWeight: '700' }}>
                            {STORY_REACTION_META[entry.type].emoji} {entry.count}
                          </Txt>
                        </View>
                      ))}
                    </View>
                  ) : null
                }
                ListEmptyComponent={
                  <View style={styles.empty}>
                    <View style={[styles.emptyIcon, { backgroundColor: c.fill }]}>
                      <MessageCircle size={26} color={c.secondary} />
                    </View>
                    <Txt variant="headline">Sin comentarios aún</Txt>
                    <Txt variant="subhead" color={c.secondary} center>
                      Sé el primero en comentar esta historia.
                    </Txt>
                  </View>
                }
                renderItem={({ item }) => (
                  <StoryCommentRow
                    item={item}
                    now={now}
                    canDelete={
                      Boolean(student?.uid) &&
                      (item.authorId === student?.uid || isOwner || Boolean(student?.isAdmin))
                    }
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
                  placeholder={`Comentar a ${story.authorName}...`}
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
            </>
          )}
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
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: space.md,
  },
  list: { padding: space.lg, gap: space.md, flexGrow: 1 },
  summaryBox: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: space.md,
    borderRadius: radius.lg,
  },
  summaryStat: {
    alignItems: 'center',
    gap: 2,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
    marginBottom: space.xs,
  },
  reactionChip: {
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 4,
  },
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
