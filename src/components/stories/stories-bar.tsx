import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Lock, MessageCircle, MessageSquarePlus, Pencil, Play, Plus, Trash2, X } from 'lucide-react-native';
import React, { memo, useEffect, useMemo, useState } from 'react';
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
import { usePreferences } from '@/application/preferences-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useResolvedAvatar } from '@/application/use-resolved-avatar';
import { countdown24h, timeAgo } from '@/components/time-format';
import { Avatar, AvatarMedia, Button, IconButton, playHaptic, PressableScale, Txt } from '@/components/ui';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';
import { gradient, radius, space, usePalette } from '@/constants/theme';
import { isProfileNoteActive } from '@/domain/personalization';
import { STORY_TTL_MS, type UserStories } from '@/domain/story';

import { prefetchRemoteImages } from './story-prefetch';
import { PROFILE_LIMITS } from '@/domain/student';

type StoriesBarProps = {
  postedToday: boolean;
  ownLoaded?: boolean;
  userStories: UserStories[];
  onAddStory: () => void;
  onOpenStory: (authorId: string) => void;
};

type ViewingNoteState = {
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  authorGroup?: string;
  noteText: string;
  updatedAt?: number;
  hasStory: boolean;
};

type BarPeerItem = {
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  authorGroup?: string;
  hasUnseen: boolean;
  hasStory: boolean;
  noteText?: string;
  noteUpdatedAt?: number;
};

type StoryCircleItemProps = {
  item: BarPeerItem;
  postedToday: boolean;
  ringBorderColor: string;
  storyRing: string;
  onLocked: () => void;
  onOpenStory: (authorId: string) => void;
  onOpenNote: (item: BarPeerItem) => void;
};

const ViewingNoteMeta = ({ updatedAt, group }: { updatedAt?: number; group?: string }) => {
  const c = usePalette();
  const { t } = useLang();
  const now = useNow(1000);
  const meta = updatedAt
    ? `${timeAgo(t.time, updatedAt, now)} · ${countdown24h(Math.max(0, updatedAt + STORY_TTL_MS - now))}`
    : 'Nota efímera · 24h';
  return (
    <Txt variant="caption" color={c.secondary}>
      {group ? `${group} · ` : ''}
      {meta}
    </Txt>
  );
};

const StoryCircleItem = memo(({
  item,
  postedToday,
  ringBorderColor,
  storyRing,
  onLocked,
  onOpenStory,
  onOpenNote,
}: StoryCircleItemProps) => {
  const c = usePalette();
  const liveAvatar = useResolvedAvatar(item.authorId, item.authorAvatar);

  const handleAvatarPress = () => {
    if (!item.hasStory) {
      if (item.noteText) onOpenNote(item);
      return;
    }
    if (!postedToday) {
      onLocked();
      return;
    }
    playHaptic('light');
    onOpenStory(item.authorId);
  };

  return (
    <View style={styles.storyItem}>
      {/* Nota efímera flotante independiente: tocarla abre SIEMPRE la nota completa */}
      <View style={styles.noteSlot}>
        {item.noteText ? (
          <PressableScale onPress={() => onOpenNote(item)} scaleTo={0.93}>
            <View style={[styles.floatingNote, { backgroundColor: c.card, borderColor: c.accentBorder }]}>
              <Txt variant="caption" numberOfLines={2} style={styles.floatingNoteText}>
                {item.noteText}
              </Txt>
            </View>
          </PressableScale>
        ) : null}
      </View>

      <PressableScale onPress={handleAvatarPress} scaleTo={0.92}>
        {item.hasStory && item.hasUnseen && storyRing === 'rainbow' ? (
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.rainbowRing}>
            <View style={[styles.rainbowInner, { backgroundColor: c.background }]}>
              {liveAvatar ? (
                <AvatarMedia
                  uri={liveAvatar}
                  style={styles.avatarImage}
                  borderRadius={28}
                  accessibilityLabel={`Historia de ${item.authorName}`}
                />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: c.fill }]}>
                  <Txt variant="headline">{item.authorName.charAt(0)}</Txt>
                </View>
              )}
            </View>
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.avatarRing,
              {
                borderColor: !item.hasStory
                  ? c.separator
                  : item.hasUnseen
                    ? ringBorderColor
                    : c.separator,
                borderWidth: item.hasStory && item.hasUnseen ? 2.5 : 1.5,
              },
            ]}>
            {liveAvatar ? (
              <AvatarMedia
                uri={liveAvatar}
                style={styles.avatarImage}
                borderRadius={28}
                accessibilityLabel={`Historia de ${item.authorName}`}
              />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: c.fill }]}>
                <Txt variant="headline">{item.authorName.charAt(0)}</Txt>
              </View>
            )}
          </View>
        )}
      </PressableScale>
      <Txt variant="caption" numberOfLines={1} style={styles.name}>
        {item.authorName.split(' ')[0]}
      </Txt>
    </View>
  );
});

StoryCircleItem.displayName = 'StoryCircleItem';

export const StoriesBar = memo(({ postedToday, ownLoaded = true, userStories, onAddStory, onOpenStory }: StoriesBarProps) => {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const kb = useAndroidKeyboardPadding(insets.bottom, { isModal: true, extra: space.md });
  const student = useSession((s) => s.student);
  const updateProfile = useSession((s) => s.updateProfile);
  const people = useDirectory((s) => s.people);
  const storyRing = usePreferences((s) => s.storyRing);
  const ringBorderColor =
    storyRing === 'mono'
      ? c.label
      : c.scheme === 'dark'
        ? c.accentText
        : c.tint;

  const activeMyNote = isProfileNoteActive(student?.profileNote, student?.profileNoteUpdatedAt)
    ? student?.profileNote?.trim()
    : undefined;

  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [viewingNote, setViewingNote] = useState<ViewingNoteState | null>(null);

  // Precarga en segundo plano la primera historia de los primeros círculos al desbloquear el feed.
  useEffect(() => {
    if (!postedToday || userStories.length === 0) return;
    const firstThumbs = userStories
      .slice(0, 6)
      .map((group) => group.stories[0]?.mediaUri)
      .filter((uri): uri is string => Boolean(uri));
    prefetchRemoteImages(firstThumbs);
  }, [postedToday, userStories]);

  const barItems = useMemo<BarPeerItem[]>(() => {
    const myUid = student?.uid;
    const seenIds = new Set<string>();
    const list: BarPeerItem[] = [];

    for (const storyGroup of userStories) {
      seenIds.add(storyGroup.authorId);
      const peer = storyGroup.authorId === myUid ? undefined : people.find((p) => p.id === storyGroup.authorId);
      const noteText =
        storyGroup.authorId === myUid
          ? activeMyNote
          : peer && isProfileNoteActive(peer.profileNote, peer.profileNoteUpdatedAt)
            ? peer.profileNote?.trim()
            : undefined;
      list.push({
        authorId: storyGroup.authorId,
        authorName: storyGroup.authorName,
        authorAvatar: storyGroup.authorAvatar,
        authorGroup: peer?.group,
        hasUnseen: storyGroup.hasUnseen,
        hasStory: true,
        noteText,
        noteUpdatedAt: storyGroup.authorId === myUid ? student?.profileNoteUpdatedAt : peer?.profileNoteUpdatedAt,
      });
    }

    // Incluir también compañeros con nota efímera activa aunque no tengan historia hoy
    for (const peer of people) {
      if (peer.id === myUid || seenIds.has(peer.id)) continue;
      if (!isProfileNoteActive(peer.profileNote, peer.profileNoteUpdatedAt)) continue;
      const noteText = peer.profileNote?.trim();
      if (!noteText) continue;
      seenIds.add(peer.id);
      list.push({
        authorId: peer.id,
        authorName: peer.name,
        authorAvatar: peer.photoUrl,
        authorGroup: peer.group,
        hasUnseen: false,
        hasStory: false,
        noteText,
        noteUpdatedAt: peer.profileNoteUpdatedAt,
      });
    }

    return list;
  }, [userStories, people, student?.uid, activeMyNote, student?.profileNoteUpdatedAt]);

  const openNoteModal = () => {
    setNoteDraft(activeMyNote ?? '');
    setNoteModalOpen(true);
  };

  const handleOpenPeerNote = (item: BarPeerItem) => {
    if (!item.noteText) return;
    if (item.authorId === student?.uid) {
      openNoteModal();
      return;
    }
    setViewingNote({
      authorId: item.authorId,
      authorName: item.authorName,
      authorAvatar: item.authorAvatar,
      authorGroup: item.authorGroup,
      noteText: item.noteText,
      updatedAt: item.noteUpdatedAt,
      hasStory: item.hasStory,
    });
  };

  const handleSaveNote = async () => {
    const trimmed = noteDraft.trim();
    if (!trimmed) {
      toast.info('Escribe algo para tu nota efímera');
      return;
    }
    setSavingNote(true);
    try {
      await updateProfile({
        profileNote: trimmed,
        profileNoteUpdatedAt: Date.now(),
      });
      toast.success(activeMyNote ? 'Nota efímera actualizada' : 'Nota publicada por 24 horas');
      setNoteModalOpen(false);
    } catch {
      toast.error('No se pudo guardar la nota');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async () => {
    setSavingNote(true);
    try {
      await updateProfile({
        profileNote: '',
        profileNoteUpdatedAt: 0,
      });
      toast.info('Nota efímera eliminada');
      setNoteDraft('');
      setNoteModalOpen(false);
    } catch {
      toast.error('No se pudo eliminar la nota');
    } finally {
      setSavingNote(false);
    }
  };

  const showLockedAlert = () => {
    playHaptic('heavy');
    toast.info('Publica tu momento del día primero para ver y subir historias.');
  };

  const handleMyStoryPress = () => {
    if (!postedToday) {
      showLockedAlert();
      return;
    }
    playHaptic('light');
    onAddStory();
  };

  const viewingLiveAvatar = useResolvedAvatar(viewingNote?.authorId, viewingNote?.authorAvatar);

  return (
    <View style={styles.container}>
      <FlatList
        data={barItems}
        keyExtractor={(item) => item.authorId}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.storyItem}>
            {/* Nota efímera propia flotando encima de tu avatar (estilo Instagram Notes) */}
            <PressableScale onPress={openNoteModal} scaleTo={0.94} style={styles.noteSlot}>
              <View
                style={[
                  styles.floatingNote,
                  {
                    backgroundColor: activeMyNote ? c.card : c.fill,
                    borderColor: activeMyNote ? c.accentBorder : c.separator,
                  },
                ]}>
                <Txt
                  variant="caption"
                  numberOfLines={2}
                  color={activeMyNote ? c.label : c.secondary}
                  style={styles.floatingNoteText}>
                  {activeMyNote ?? 'Nota...'}
                </Txt>
              </View>
            </PressableScale>

            <PressableScale onPress={handleMyStoryPress} scaleTo={0.92}>
              <View style={[styles.avatarRing, { borderColor: postedToday ? c.accentText : c.separator }]}>
                {student?.photoUrl ? (
                  <AvatarMedia
                    uri={student.photoUrl}
                    style={styles.avatarImage}
                    borderRadius={28}
                    accessibilityLabel={`Tu foto de perfil`}
                  />
                ) : (
                  <View style={[styles.avatarPlaceholder, { backgroundColor: c.fill }]}>
                    <Txt variant="headline">Tú</Txt>
                  </View>
                )}
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: postedToday ? c.accentText : c.secondary,
                      borderColor: c.background,
                    },
                  ]}>
                  {postedToday ? (
                    <Plus size={12} color="#FFFFFF" strokeWidth={3} />
                  ) : (
                    <Lock size={10} color="#FFFFFF" />
                  )}
                </View>
              </View>
            </PressableScale>

            <Txt variant="caption" numberOfLines={1} style={styles.name}>
              {!ownLoaded ? 'Cargando...' : postedToday ? 'Tu historia' : 'Bloqueado'}
            </Txt>
          </View>
        }
        renderItem={({ item }) => (
          <StoryCircleItem
            item={item}
            postedToday={postedToday}
            ringBorderColor={ringBorderColor}
            storyRing={storyRing}
            onLocked={showLockedAlert}
            onOpenStory={onOpenStory}
            onOpenNote={handleOpenPeerNote}
          />
        )}
      />

      {/* Controles bien distribuidos debajo de la barra para Agregar, Cambiar o Borrar nota efímera */}
      <View style={styles.noteActionsRow}>
        {activeMyNote ? (
          <>
            <PressableScale
              onPress={openNoteModal}
              style={[styles.noteActionBtn, { backgroundColor: c.fill, borderColor: c.separator }]}>
              <Pencil size={13} color={c.accentText} />
              <Txt variant="caption" style={{ fontWeight: '700', color: c.label }}>
                Cambiar nota
              </Txt>
            </PressableScale>
            <PressableScale
              onPress={() => void handleDeleteNote()}
              style={[styles.noteActionBtn, { backgroundColor: c.fill, borderColor: c.separator }]}>
              <Trash2 size={13} color="#FF3B30" />
              <Txt variant="caption" style={{ fontWeight: '700', color: '#FF3B30' }}>
                Borrar nota
              </Txt>
            </PressableScale>
          </>
        ) : (
          <PressableScale
            onPress={openNoteModal}
            style={[styles.noteActionBtn, { backgroundColor: c.fill, borderColor: c.separator }]}>
            <MessageSquarePlus size={13} color={c.accentText} />
            <Txt variant="caption" style={{ fontWeight: '700', color: c.label }}>
              Agregar nota efímera (24h)
            </Txt>
          </PressableScale>
        )}
      </View>

      {/* Modal limpio para ver COMPLETA la nota efímera de un compañero */}
      <Modal visible={!!viewingNote} transparent animationType="fade" onRequestClose={() => setViewingNote(null)}>
        <View style={styles.viewBackdrop}>
          <View style={[styles.noteSheet, { backgroundColor: c.card, borderColor: c.separator }]}>
            <View style={styles.noteSheetHead}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flex: 1 }}>
                <Avatar name={viewingNote?.authorName ?? ''} uri={viewingLiveAvatar} size={42} ring />
                <View style={{ flex: 1 }}>
                  <Txt variant="headline" numberOfLines={1}>
                    {viewingNote?.authorName}
                  </Txt>
                  <ViewingNoteMeta updatedAt={viewingNote?.updatedAt} group={viewingNote?.authorGroup} />
                </View>
              </View>
              <IconButton icon={<X size={20} color={c.secondary} />} label="Cerrar" variant="plain" size={32} onPress={() => setViewingNote(null)} />
            </View>

            <View style={[styles.fullNoteBox, { backgroundColor: c.fill, borderColor: c.accentBorder }]}>
              <Txt variant="body" style={styles.fullNoteText}>
                {viewingNote?.noteText}
              </Txt>
            </View>

            <View style={styles.noteSheetActions}>
              {viewingNote?.hasStory ? (
                <Button
                  title="Ver historia"
                  variant="secondary"
                  icon={<Play size={15} color={c.label} />}
                  onPress={() => {
                    const targetId = viewingNote.authorId;
                    setViewingNote(null);
                    if (!postedToday) showLockedAlert();
                    else onOpenStory(targetId);
                  }}
                  style={{ flex: 1 }}
                />
              ) : null}
              <Button
                title="Responder por DM"
                variant="flash"
                icon={<MessageCircle size={16} color="#000000" />}
                onPress={() => {
                  if (!viewingNote) return;
                  const target = viewingNote;
                  setViewingNote(null);
                  router.push({
                    pathname: '/messages',
                    params: { peerId: target.authorId, peerName: target.authorName },
                  });
                }}
                style={{ flex: 1.3 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal limpio estilo Instagram Notes para agregar / cambiar / borrar nota (centrado arriba del teclado) */}
      <Modal visible={noteModalOpen} transparent animationType="fade" onRequestClose={() => setNoteModalOpen(false)}>
        <View onLayout={kb.onLayout} style={{ flex: 1 }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={[
              styles.modalBackdrop,
              {
                paddingBottom: kb.keyboardOpen ? kb.paddingBottom : Math.max(insets.bottom, space.xl),
              },
            ]}>
            <ScrollView
              contentContainerStyle={styles.noteScrollCenter}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <View style={[styles.noteSheet, { backgroundColor: c.card, borderColor: c.separator }]}>
                <View style={styles.noteSheetHead}>
                  <Txt variant="headline" style={{ fontWeight: '800' }}>
                    {activeMyNote ? 'Editar nota efímera' : 'Nueva nota efímera'}
                  </Txt>
                  <IconButton icon={<X size={19} color={c.secondary} />} label="Cerrar" variant="plain" size={32} onPress={() => setNoteModalOpen(false)} />
                </View>

                <View style={styles.notePreviewWrap}>
                  <View style={[styles.floatingNoteLarge, { backgroundColor: c.fill, borderColor: c.separator }]}>
                    <TextInput
                      value={noteDraft}
                      onChangeText={setNoteDraft}
                      placeholder="Comparte lo que estás pensando..."
                      placeholderTextColor={c.tertiary}
                      maxLength={PROFILE_LIMITS.profileNote}
                      multiline
                      autoFocus
                      style={[styles.noteModalInput, { color: c.label }]}
                    />
                  </View>
                  <Avatar name={student?.name ?? 'Tú'} uri={student?.photoUrl} size={56} ring frame={student?.avatarFrame} />
                  <Txt variant="caption" color={c.secondary}>
                    Visible por 24 horas sobre tu foto ({noteDraft.length}/{PROFILE_LIMITS.profileNote})
                  </Txt>
                </View>

                <View style={styles.noteSheetActions}>
                  {activeMyNote ? (
                    <Button
                      title="Borrar"
                      variant="secondary"
                      onPress={() => void handleDeleteNote()}
                      disabled={savingNote}
                      style={{ flex: 1 }}
                    />
                  ) : null}
                  <Button
                    title={activeMyNote ? 'Cambiar nota' : 'Publicar nota'}
                    onPress={() => void handleSaveNote()}
                    loading={savingNote}
                    style={{ flex: 1.5 }}
                  />
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
});

StoriesBar.displayName = 'StoriesBar';

const styles = StyleSheet.create({
  container: {
    gap: space.xs,
  },
  listContent: {
    paddingHorizontal: space.xl,
    gap: space.md,
    alignItems: 'flex-end',
    paddingTop: space.xs,
  },
  storyItem: {
    alignItems: 'center',
    gap: 4,
    width: 74,
  },
  noteSlot: {
    minHeight: 32,
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: -10,
    zIndex: 3,
    width: '100%',
  },
  floatingNote: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: 74,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 3,
  },
  floatingNoteText: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  avatarRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    padding: 2.5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rainbowRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    padding: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rainbowInner: {
    width: '100%',
    height: '100%',
    borderRadius: 29,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 11,
    textAlign: 'center',
  },
  noteActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.xl,
    paddingTop: space.xs,
  },
  noteActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  viewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: space.lg,
  },
  noteScrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: space.lg,
  },
  noteSheet: {
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: space.lg,
    gap: space.md,
  },
  noteSheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  fullNoteBox: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.lg,
  },
  fullNoteText: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
  notePreviewWrap: {
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xs,
  },
  floatingNoteLarge: {
    width: '100%',
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  noteModalInput: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    minHeight: 48,
  },
  noteSheetActions: {
    flexDirection: 'row',
    gap: space.sm,
  },
});
