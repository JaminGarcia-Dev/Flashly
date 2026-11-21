import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Eye, EyeOff, Flag, MessageCircle, Send, Trash2, X } from 'lucide-react-native';
import React, { memo, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDirectory } from '@/application/directory-store';
import { usePreferences } from '@/application/preferences-store';
import { useSession } from '@/application/session-store';
import { useStories } from '@/application/stories-store';
import { toast } from '@/application/toast-store';
import { useNow } from '@/application/use-now';
import { useResolvedAvatar } from '@/application/use-resolved-avatar';
import { useResponsive } from '@/application/use-responsive';
import { radius, space } from '@/constants/theme';
import { isProLegend } from '@/domain/membership';
import { parseTextStoryBg } from '@/domain/personalization';
import {
  storyTimeToExpire,
  totalStoryReactions,
  type StoryComment,
  type StoryReactionType,
  type UserStories,
} from '@/domain/story';
import { services } from '@/infrastructure/container';

import { StoryCommentsSheet } from './story-comments-sheet';
import { getUpcomingStoryMediaUris, prefetchRemoteImages } from './story-prefetch';

import { countdown24h } from '../time-format';
import { Avatar } from '../ui/avatar';
import { ConfirmOverlay } from '../ui/confirm-overlay';
import { IconButton } from '../ui/icon-button';
import { PixelBolt, PixelFlame, PixelHeart } from '../ui/pixel-icons';
import { PressableScale } from '../ui/pressable-scale';
import { Txt } from '../ui/text';
import { VerifiedBadge } from '../ui/verified-badge';
import { useAndroidKeyboardPadding } from '../use-keyboard-height';

const STORY_DURATION_MS = 5000;

type StoryViewerProps = {
  visible: boolean;
  userStoriesList: UserStories[];
  initialAuthorId?: string;
  onClose: () => void;
  onStoryViewed?: (storyId: string) => void;
};

const AnimatedProgressBar = memo(({
  isCurrent,
  isPast,
  isPaused,
  onFinish,
}: {
  isCurrent: boolean;
  isPast: boolean;
  isPaused: boolean;
  onFinish: () => void;
}) => {
  const anim = useSharedValue(isPast ? 1 : 0);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    if (isPast) {
      anim.set(1);
      return;
    }
    if (!isCurrent) {
      anim.set(0);
      return;
    }
    anim.set(0);
    if (!isPaused) {
      anim.set(
        withTiming(1, { duration: STORY_DURATION_MS, easing: Easing.linear }, (finished) => {
          if (finished) {
            runOnJS(onFinishRef.current)();
          }
        }),
      );
    } else {
      cancelAnimation(anim);
    }
  }, [anim, isCurrent, isPast, isPaused]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${anim.value * 100}%`,
  }));

  return (
    <View style={styles.progressBarBg}>
      <Animated.View style={[styles.progressBarFill, fillStyle]} />
    </View>
  );
});

AnimatedProgressBar.displayName = 'AnimatedProgressBar';

/** Cuenta regresiva en tiempo real de la historia (aislada para no re-renderizar el resto del visor). */
const StoryHeaderCountdown = memo(
  ({ createdAt, paused, isTextStory }: { createdAt: number; paused: boolean; isTextStory: boolean }) => {
    const now = useNow(1000);
    const left = countdown24h(storyTimeToExpire({ createdAt }, now));
    const prefix = paused ? 'En pausa' : isTextStory ? 'Estado de texto' : 'Historia';
    return (
      <Txt variant="caption" style={{ color: 'rgba(255,255,255,0.85)', fontVariant: ['tabular-nums'] }}>
        {`${prefix} · ${left}`}
      </Txt>
    );
  },
);

StoryHeaderCountdown.displayName = 'StoryHeaderCountdown';

export const StoryViewer = ({
  visible,
  userStoriesList,
  initialAuthorId,
  onClose,
  onStoryViewed,
}: StoryViewerProps) => {
  if (!visible || userStoriesList.length === 0) return null;
  return (
    <Modal visible animationType="fade" transparent presentationStyle="overFullScreen" onRequestClose={onClose}>
      <StoryViewerContent
        key={initialAuthorId ?? 'all'}
        userStoriesList={userStoriesList}
        initialAuthorId={initialAuthorId}
        onClose={onClose}
        onStoryViewed={onStoryViewed}
      />
    </Modal>
  );
};

const StoryViewerContent = ({
  userStoriesList,
  initialAuthorId,
  onClose,
  onStoryViewed,
}: Omit<StoryViewerProps, 'visible'>) => {
  const insets = useSafeAreaInsets();
  const { isCompact, safeTop, safeBottom } = useResponsive();
  const kb = useAndroidKeyboardPadding(insets.bottom, { isModal: true });
  const student = useSession((s) => s.student);
  const myUid = student?.uid ?? '';
  const stealthStories = usePreferences((s) => s.stealthStories);
  const proLegend = isProLegend(student);
  const people = useDirectory((s) => s.people);

  const [authorIndex, setAuthorIndex] = useState(() => {
    if (!initialAuthorId) return 0;
    const idx = userStoriesList.findIndex((u) => u.authorId === initialAuthorId);
    return idx >= 0 ? idx : 0;
  });
  const [storyIndex, setStoryIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<'comments' | 'insights'>('comments');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingStory, setDeletingStory] = useState(false);
  const [confirmReportOpen, setConfirmReportOpen] = useState(false);
  const [reportingStory, setReportingStory] = useState(false);
  const [liveCommentsState, setLiveCommentsState] = useState<{ storyId: string; items: StoryComment[] } | null>(null);
  const [loadedIds, setLoadedIds] = useState<Record<string, true>>({});
  const [spinnerStoryId, setSpinnerStoryId] = useState<string | null>(null);

  const onStoryViewedRef = useRef(onStoryViewed);
  useEffect(() => {
    onStoryViewedRef.current = onStoryViewed;
  }, [onStoryViewed]);

  const currentAuthor = userStoriesList[Math.min(authorIndex, Math.max(0, userStoriesList.length - 1))];
  const safeAuthorIndex = Math.min(authorIndex, Math.max(0, userStoriesList.length - 1));
  const currentStories = currentAuthor?.stories ?? [];
  const safeStoryIndex = Math.min(storyIndex, Math.max(0, currentStories.length - 1));
  const currentStory = currentStories[safeStoryIndex];
  const currentStoryId = currentStory?.id;
  const authorIsAdmin = currentAuthor?.authorId === myUid
    ? student?.isAdmin === true
    : people.some((p) => p.id === currentAuthor?.authorId && p.isAdmin === true);
  const stealthActive = proLegend && stealthStories && currentAuthor?.authorId !== myUid;
  const liveAvatar = useResolvedAvatar(currentAuthor?.authorId, currentAuthor?.authorAvatar);

  useEffect(() => {
    if (currentStoryId) {
      onStoryViewedRef.current?.(currentStoryId);
    }
  }, [currentStoryId]);

  // Precarga la historia siguiente y vecinos para que el paso entre historias sea instantáneo sin foto vieja.
  useEffect(() => {
    prefetchRemoteImages(getUpcomingStoryMediaUris(userStoriesList, safeAuthorIndex, safeStoryIndex));
  }, [userStoriesList, safeAuthorIndex, safeStoryIndex]);

  const markStoryLoaded = (storyId: string) => {
    setLoadedIds((prev) => (prev[storyId] ? prev : { ...prev, [storyId]: true }));
  };

  const currentIsTextStory = Boolean(currentStory && parseTextStoryBg(currentStory.mediaUri));
  const mediaReady = !currentStoryId || currentIsTextStory || Boolean(loadedIds[currentStoryId]);

  useEffect(() => {
    if (!currentStoryId || mediaReady) return;
    const timer = setTimeout(() => setSpinnerStoryId(currentStoryId), 150);
    return () => clearTimeout(timer);
  }, [currentStoryId, mediaReady]);

  useEffect(() => {
    if (!currentStoryId) return;
    let active = true;
    const stop = services.stories.observeComments(
      currentStoryId,
      (items) => {
        if (active) setLiveCommentsState({ storyId: currentStoryId, items });
      },
      () => undefined,
    );
    return () => {
      active = false;
      stop();
    };
  }, [currentStoryId]);

  const liveComments =
    liveCommentsState && currentStoryId && liveCommentsState.storyId === currentStoryId
      ? liveCommentsState.items
      : null;
  const storedCommentsCount = currentStory?.commentsCount ?? 0;

  useEffect(() => {
    if (!currentStoryId || !liveComments) return;
    if (liveComments.length === storedCommentsCount) return;
    const exactCount = liveComments.length;
    useStories.setState((state) => ({
      stories: state.stories.map((s) => (s.id === currentStoryId ? { ...s, commentsCount: exactCount } : s)),
    }));
    void services.stories.syncCommentsCount?.(currentStoryId, exactCount);
  }, [currentStoryId, liveComments, storedCommentsCount]);

  const handleNext = () => {
    if (safeStoryIndex < currentStories.length - 1) {
      setStoryIndex(safeStoryIndex + 1);
    } else if (safeAuthorIndex < userStoriesList.length - 1) {
      setAuthorIndex(safeAuthorIndex + 1);
      setStoryIndex(0);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (safeStoryIndex > 0) {
      setStoryIndex(safeStoryIndex - 1);
    } else if (safeAuthorIndex > 0) {
      const nextAuthorIdx = safeAuthorIndex - 1;
      setAuthorIndex(nextAuthorIdx);
      const prevStories = userStoriesList[nextAuthorIdx]?.stories ?? [];
      setStoryIndex(Math.max(0, prevStories.length - 1));
    }
  };

  const handleSendReply = async () => {
    const trimmed = replyText.trim();
    if (!trimmed || !currentStory) return;
    setReplyText('');
    try {
      await useStories.getState().addComment(currentStory, trimmed);
      toast.success('Comentario publicado en la historia');
      setSheetTab('comments');
      setCommentsOpen(true);
    } catch {
      setReplyText(trimmed);
      toast.error('No se pudo publicar el comentario');
    }
  };

  const handleQuickReaction = (reactionType: StoryReactionType) => {
    if (!currentStory || !myUid) return;
    void useStories.getState().react(currentStory, myUid, reactionType);
  };

  const handleDeleteCurrentStory = () => {
    if (!currentStory || currentAuthor?.authorId !== myUid || deletingStory) return;
    setConfirmDeleteOpen(true);
  };

  const confirmDeleteStory = async () => {
    if (!currentStory || currentAuthor?.authorId !== myUid || deletingStory) return;
    const isLastStoryOfAuthor = currentStories.length <= 1;
    const targetStoryId = currentStory.id;
    setDeletingStory(true);
    try {
      await useStories.getState().remove(targetStoryId);
      setConfirmDeleteOpen(false);
      toast.success('Historia eliminada');
      if (isLastStoryOfAuthor) {
        onClose();
      } else {
        setStoryIndex((prev) => Math.max(0, Math.min(prev, currentStories.length - 2)));
      }
    } catch {
      toast.error('No se pudo eliminar la historia');
    } finally {
      setDeletingStory(false);
    }
  };

  const confirmReportStory = async () => {
    if (!currentStory || !myUid || reportingStory) return;
    setReportingStory(true);
    try {
      await services.reports.report({
        kind: 'story',
        targetId: currentStory.id,
        authorId: currentStory.authorId,
        reportedBy: myUid,
      });
      setConfirmReportOpen(false);
      toast.success('Historia reportada para revisión.');
    } catch {
      toast.error('No se pudo enviar el reporte. Intenta de nuevo.');
    } finally {
      setReportingStory(false);
    }
  };

  if (!currentAuthor || !currentStory) {
    return null;
  }

  const textStoryBg = parseTextStoryBg(currentStory.mediaUri);
  const effectivePaused =
    isPaused ||
    isTyping ||
    commentsOpen ||
    confirmDeleteOpen ||
    deletingStory ||
    confirmReportOpen ||
    reportingStory ||
    !mediaReady;
  const isOwner = currentAuthor.authorId === myUid;
  const myReaction = currentStory.reactions?.[myUid];
  const reactionsCount = totalStoryReactions(currentStory);
  const commentsCount = liveComments ? liveComments.length : (currentStory.commentsCount ?? 0);
  const viewsCount = currentStory.views.length;

  const bottomInset = kb.keyboardOpen
    ? kb.paddingBottom + space.sm
    : Math.max(safeBottom, Platform.OS === 'android' ? 36 : space.md);

  return (
      <View onLayout={kb.onLayout} style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[
            styles.container,
            { backgroundColor: textStoryBg ?? '#000000' },
          ]}>
        {/* Con key={currentStory.id} se desmonta la foto anterior al instante y nunca queda bajo el encabezado del siguiente autor */}
        {!textStoryBg ? (
          Platform.OS === 'web' ? (
            React.createElement('img', {
              key: currentStory.id,
              src: currentStory.mediaUri,
              alt: `Historia de ${currentAuthor.authorName}`,
              loading: 'eager',
              decoding: 'async',
              draggable: false,
              onLoad: () => markStoryLoaded(currentStory.id),
              onError: () => markStoryLoaded(currentStory.id),
              style: {
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                pointerEvents: 'none',
              },
            })
          ) : (
            <Image
              key={currentStory.id}
              recyclingKey={currentStory.id}
              source={{ uri: currentStory.mediaUri }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={0}
              priority="high"
              cachePolicy="memory-disk"
              onLoad={() => markStoryLoaded(currentStory.id)}
              onError={() => markStoryLoaded(currentStory.id)}
            />
          )
        ) : null}

        {!mediaReady && spinnerStoryId === currentStory.id ? (
          <View style={styles.mediaLoader} pointerEvents="none">
            <ActivityIndicator size="small" color="rgba(255,255,255,0.85)" />
          </View>
        ) : null}

        {/* Encabezado superior */}
        <View style={[styles.topVignette, { paddingTop: safeTop + space.sm }]}>
          <LinearGradient
            colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <View style={styles.progressRow}>
            {currentStories.map((_, idx) => (
              <AnimatedProgressBar
                key={`${currentAuthor.authorId}-${idx}`}
                isPast={idx < safeStoryIndex}
                isCurrent={idx === safeStoryIndex}
                isPaused={effectivePaused}
                onFinish={handleNext}
              />
            ))}
          </View>

          <View style={styles.headerRow}>
            <View style={styles.authorInfo}>
              <Avatar name={currentAuthor.authorName} uri={liveAvatar} size={36} ring />
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Txt variant="headline" style={{ color: '#FFFFFF', fontWeight: '800' }}>
                    {currentAuthor.authorName}
                  </Txt>
                  {authorIsAdmin ? <VerifiedBadge size={14} /> : null}
                </View>
                <StoryHeaderCountdown
                  createdAt={currentStory.createdAt}
                  paused={effectivePaused}
                  isTextStory={Boolean(textStoryBg)}
                />
              </View>
            </View>
            <View style={styles.headerRight}>
              {stealthActive ? (
                <View
                  accessibilityLabel="Modo incógnito Pro Legend activo"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: 'rgba(0,0,0,0.48)',
                    paddingHorizontal: 8,
                    paddingVertical: 5,
                    borderRadius: 999,
                  }}>
                  <EyeOff size={13} color="#D4FF00" />
                  <Txt variant="caption" style={{ color: '#D4FF00', fontWeight: '700' }}>
                    Incógnito
                  </Txt>
                </View>
              ) : null}
              {currentAuthor.authorId === myUid ? (
                <View style={styles.closeCircle}>
                  <IconButton icon={<Trash2 size={18} color="#FFFFFF" />} label="Eliminar historia" variant="plain" size={36} onPress={handleDeleteCurrentStory} />
                </View>
              ) : (
                <View style={styles.closeCircle}>
                  <IconButton icon={<Flag size={16} color="#FFFFFF" />} label="Reportar historia" variant="plain" size={36} onPress={() => setConfirmReportOpen(true)} />
                </View>
              )}
              <View style={styles.closeCircle}>
                <IconButton icon={<X size={20} color="#FFFFFF" />} label="Cerrar" variant="plain" size={36} onPress={onClose} />
              </View>
            </View>
          </View>
        </View>

        {/* Estado de texto centrado estilo WhatsApp Status */}
        {textStoryBg ? (
          <View style={styles.whatsappTextCenter} pointerEvents="none">
            <Txt style={styles.whatsappText}>{currentStory.caption ?? ''}</Txt>
          </View>
        ) : currentStory.caption ? (
          <View
            style={[
              styles.captionContainer,
              { bottom: bottomInset + 120 },
            ]}
            pointerEvents="none">
            <View style={styles.captionPill}>
              <Txt style={styles.captionText}>{currentStory.caption}</Txt>
            </View>
          </View>
        ) : null}

        {/* Áreas táctiles para avanzar / retroceder / pausar */}
        <View style={styles.touchOverlay} pointerEvents="box-none">
          <Pressable
            style={styles.touchHalf}
            onPress={handlePrev}
            onPressIn={() => setIsPaused(true)}
            onPressOut={() => setIsPaused(false)}
          />
          <Pressable
            style={styles.touchHalf}
            onPress={handleNext}
            onPressIn={() => setIsPaused(true)}
            onPressOut={() => setIsPaused(false)}
          />
        </View>

        {/* Barra inferior: reacciones y respuesta siempre visibles encima del teclado */}
        <View
          style={[
            styles.bottomBar,
            {
              paddingBottom: bottomInset,
            },
          ]}>
          <LinearGradient
            colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.6)']}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          {!isTyping ? (
            <View style={[styles.reactionsRow, { gap: isCompact ? space.sm : space.md }]}>
              {!isOwner ? (
                <>
                  <PressableScale
                    onPress={() => handleQuickReaction('flame')}
                    style={[
                      styles.quickPill,
                      myReaction === 'flame' && styles.quickPillActiveFlame,
                    ]}
                    accessibilityLabel="Reaccionar fuego">
                    <PixelFlame size={18} />
                  </PressableScale>
                  <PressableScale
                    onPress={() => handleQuickReaction('bolt')}
                    style={[
                      styles.quickPill,
                      myReaction === 'bolt' && styles.quickPillActiveBolt,
                    ]}
                    accessibilityLabel="Reaccionar energía">
                    <PixelBolt size={18} />
                  </PressableScale>
                  <PressableScale
                    onPress={() => handleQuickReaction('heart')}
                    style={[
                      styles.quickPill,
                      myReaction === 'heart' && styles.quickPillActiveHeart,
                    ]}
                    accessibilityLabel="Reaccionar me encanta">
                    <PixelHeart size={18} />
                  </PressableScale>
                </>
              ) : null}

              {isOwner ? (
                <PressableScale
                  onPress={() => {
                    setSheetTab('insights');
                    setCommentsOpen(true);
                  }}
                  style={styles.statsPill}
                  accessibilityLabel="Ver vistas y reacciones">
                  <Eye size={16} color="#FFFFFF" />
                  <Txt variant="caption" style={styles.statsText}>
                    {viewsCount} · ❤️ {reactionsCount}
                  </Txt>
                </PressableScale>
              ) : null}

              <PressableScale
                onPress={() => {
                  setSheetTab('comments');
                  setCommentsOpen(true);
                }}
                style={styles.statsPill}
                accessibilityLabel="Ver comentarios de la historia">
                <MessageCircle size={16} color="#FFFFFF" />
                <Txt variant="caption" style={styles.statsText}>
                  {commentsCount === 1 ? '1 comentario' : commentsCount > 1 ? `${commentsCount} comentarios` : 'Comentar'}
                </Txt>
              </PressableScale>
            </View>
          ) : null}

          <View style={styles.replyComposer}>
            <TextInput
              style={styles.replyInput}
              placeholder={
                isOwner
                  ? 'Agregar comentario a tu historia...'
                  : `Comentar a ${currentAuthor.authorName.split(' ')[0]}...`
              }
              placeholderTextColor="rgba(255,255,255,0.65)"
              value={replyText}
              onChangeText={setReplyText}
              onFocus={() => setIsTyping(true)}
              onBlur={() => setIsTyping(false)}
              onSubmitEditing={handleSendReply}
            />
            {replyText.trim().length > 0 ? (
              <PressableScale onPress={handleSendReply} style={styles.sendBtn}>
                <Send size={18} color="#000000" />
              </PressableScale>
            ) : null}
          </View>
        </View>
        </KeyboardAvoidingView>

        <StoryCommentsSheet
          visible={commentsOpen}
          story={currentStory}
          initialComments={liveComments ?? undefined}
          tab={sheetTab}
          onChangeTab={setSheetTab}
          onClose={() => setCommentsOpen(false)}
        />

        <ConfirmOverlay
          visible={confirmDeleteOpen}
          title="Eliminar historia"
          body="¿Quieres borrar esta historia de tu perfil? Esta acción no se puede deshacer."
          loading={deletingStory}
          onCancel={() => setConfirmDeleteOpen(false)}
          onConfirm={() => void confirmDeleteStory()}
        />

        <ConfirmOverlay
          visible={confirmReportOpen}
          title="Reportar historia"
          body="¿Esta historia incumple las normas de convivencia del campus? Se enviará una alerta anónima para moderación."
          loading={reportingStory}
          onCancel={() => setConfirmReportOpen(false)}
          onConfirm={() => void confirmReportStory()}
        />
      </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topVignette: {
    paddingHorizontal: space.md,
    paddingBottom: space.lg,
    zIndex: 10,
    gap: space.sm,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 4,
    height: 3,
    width: '100%',
  },
  progressBarBg: {
    flex: 1,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space.xs,
  },
  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  closeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whatsappTextCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.xxl,
    zIndex: 8,
  },
  whatsappText: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 38,
  },
  captionContainer: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
    alignItems: 'center',
    zIndex: 8,
  },
  captionPill: {
    backgroundColor: 'rgba(15, 15, 20, 0.72)',
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
    maxWidth: '100%',
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 24,
  },
  touchOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    zIndex: 5,
  },
  touchHalf: {
    flex: 1,
    height: '100%',
  },
  bottomBar: {
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
    zIndex: 10,
    gap: space.sm,
  },
  reactionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.md,
  },
  quickPill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPillActiveFlame: {
    backgroundColor: 'rgba(255, 61, 0, 0.35)',
    borderWidth: 2,
    borderColor: '#FF3D00',
  },
  quickPillActiveBolt: {
    backgroundColor: 'rgba(212, 255, 0, 0.3)',
    borderWidth: 2,
    borderColor: '#D4FF00',
  },
  quickPillActiveHeart: {
    backgroundColor: 'rgba(255, 42, 85, 0.35)',
    borderWidth: 2,
    borderColor: '#FF2A55',
  },
  statsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  statsText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  replyComposer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    height: 44,
    gap: space.xs,
  },
  replyInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#D4FF00',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaLoader: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
});
