import { Image } from 'expo-image';
import { Ellipsis, Heart, MapPin, MessageCircle } from 'lucide-react-native';
import React, { memo, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { actionSheet } from '@/application/action-sheet-store';

import { useDirectory } from '@/application/directory-store';
import { usePreferences } from '@/application/preferences-store';
import { useResponsive } from '@/application/use-responsive';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useResolvedAvatar } from '@/application/use-resolved-avatar';
import { getCardSurfaceStyle } from '@/components/appearance/surface-styles';
import { useReducedMotion, brand, elevation, motion, radius, space, usePalette } from '@/constants/theme';
import { buildAccessibleMomentAnnouncement } from '@/domain/accessibility';
import { REACTION_META, summarizeReactions, type Moment, type ReactionType } from '@/domain/moment';
import { isCampusPlace } from '@/domain/place';
import { services } from '@/infrastructure/container';

import { MomentCommentsModal } from './moment-comments-modal';
import { timeAgo } from './time-format';
import { Avatar, Chip, IconButton, PixelBolt, PixelCap, PixelFlame, PixelHeart, playHaptic, PressableScale, SpeakButton, Txt, VerifiedBadge } from './ui';

type MomentCardProps = {
  moment: Moment;
  uid: string;
  now: number;
  onLike: (moment: Moment, reaction?: ReactionType) => void;
  onMore?: (moment: Moment) => void;
  onAuthorPress?: (moment: Moment) => void;
  onReport?: (moment: Moment) => void;
};

const MomentHeader = ({ moment, uid, now, onMore, onAuthorPress }: Omit<MomentCardProps, 'onLike'>) => {
  const c = usePalette();
  const { t } = useLang();
  const myFrame = useSession((s) => s.student?.avatarFrame);
  const myIsAdmin = useSession((s) => s.student?.isAdmin === true);
  const peer = useDirectory((s) => s.people.find((p) => p.id === moment.authorId));
  const authorFrame = moment.authorId === uid ? myFrame : peer?.avatarFrame;
  const authorIsAdmin = moment.authorId === uid ? myIsAdmin : peer?.isAdmin === true;
  const resolvedAvatar = useResolvedAvatar(moment.authorId, typeof moment.avatar === 'object' ? moment.avatar.uri : undefined);
  const meta = [moment.authorGroup, timeAgo(t.time, moment.createdAt, now)].filter(Boolean).join(' · ');
  return (
    <View style={styles.head}>
      <Pressable
        style={styles.author}
        disabled={!onAuthorPress}
        onPress={() => onAuthorPress?.(moment)}
        accessibilityRole="button"
        accessibilityLabel={`${t.moment.viewProfile}: ${moment.authorName}`}>
        <Avatar name={moment.authorName} uri={resolvedAvatar} source={typeof moment.avatar === 'number' ? moment.avatar : undefined} size={38} ring frame={authorFrame} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Txt variant="headline" numberOfLines={1} style={{ flexShrink: 1 }}>
              {moment.authorId === uid ? `${moment.authorName} · ${t.common.you}` : moment.authorName}
            </Txt>
            {authorIsAdmin ? <VerifiedBadge size={14} /> : null}
          </View>
          <Txt variant="footnote" color={c.secondary} numberOfLines={1}>
            {meta}
          </Txt>
        </View>
      </Pressable>
      {moment.late ? <Chip label={t.moment.late} color="rgba(255,197,61,0.22)" textColor={c.scheme === 'dark' ? brand.flash : '#8A6100'} /> : null}
      {onMore ? (
        <View style={styles.moreWrap}>
          <IconButton
            icon={<Ellipsis size={20} color={c.label} />}
            label={t.moment.more}
            variant="fill"
            size={36}
            onPress={() => onMore(moment)}
          />
        </View>
      ) : null}
    </View>
  );
};

/** Foto dual interactiva con cambio rápido de cámara y doble toque para dar corazón. */
const MomentMedia = ({ moment, burst, onDoubleTap }: { moment: Moment; burst: SharedValue<number>; onDoubleTap: () => void }) => {
  const c = usePalette();
  const { t } = useLang();
  const { mediaAspectRatio } = useResponsive();
  const [swapped, setSwapped] = useState(false);
  const lastTapRef = useRef(0);
  const place = moment.location && isCampusPlace(moment.location) ? t.places[moment.location] : moment.location;

  const doubleTap = Gesture.Tap().numberOfTaps(2).maxDelay(260).runOnJS(true).onEnd(onDoubleTap);

  const handleWebPress = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      lastTapRef.current = 0;
      onDoubleTap();
      return;
    }
    lastTapRef.current = now;
  };

  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [{ scale: interpolate(burst.value, [0, 1], [0.4, 1.2]) }],
  }));

  const mediaContent = (
    <Animated.View
      style={[
        styles.media,
        { backgroundColor: c.media, aspectRatio: mediaAspectRatio },
        Platform.OS === 'web' ? ({ touchAction: 'pan-y', userSelect: 'none' } as any) : null,
      ]}>
      <Image
        source={swapped ? moment.front : moment.back}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={0}
        cachePolicy="memory-disk"
        priority="high"
        pointerEvents="none"
      />
      <Pressable
        onPress={(e) => {
          e.stopPropagation?.();
          playHaptic('selection');
          setSwapped((value) => !value);
        }}
        accessibilityRole="button"
        accessibilityLabel={t.moment.swap}
        style={styles.inset}>
        <Image
          source={swapped ? moment.back : moment.front}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={0}
          cachePolicy="memory-disk"
          pointerEvents="none"
        />
      </Pressable>
      {place ? (
        <View style={styles.place} pointerEvents="none">
          <MapPin size={12} color="#FFFFFF" />
          <Txt variant="caption" color="#FFFFFF">
            {place}
          </Txt>
        </View>
      ) : null}
      <Animated.View pointerEvents="none" style={[styles.burst, burstStyle]}>
        <Heart size={96} color="#FFFFFF" fill="#FFFFFF" />
      </Animated.View>
    </Animated.View>
  );

  // En Web, GestureDetector bloquea el scroll táctil vertical sobre las imágenes; Pressable + pan-y deja scrollear fluido.
  if (Platform.OS === 'web') {
    return (
      <Pressable onPress={handleWebPress} style={{ touchAction: 'pan-y' } as any}>
        {mediaContent}
      </Pressable>
    );
  }

  return <GestureDetector gesture={doubleTap}>{mediaContent}</GestureDetector>;
};

/** Publicación del día con FlashMoji dinámico y selección visual de reacciones. */
export const MomentCard = memo(({ moment, uid, now, onLike, onMore, onAuthorPress, onReport }: MomentCardProps) => {
  const c = usePalette();
  const reduceMotion = useReducedMotion();
  const { t } = useLang();
  const prefCardStyle = usePreferences((s) => s.cardStyle);
  const voiceReadAloud = usePreferences((s) => s.voiceReadAloud);
  const selectedReaction: ReactionType | null =
    moment.reactions?.[uid] ?? (moment.likes.includes(uid) ? 'heart' : null);
  const momentSummary = buildAccessibleMomentAnnouncement(moment, timeAgo(t.time, moment.createdAt, now));

  const burst = useSharedValue(0);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsCount, setCommentsCount] = useState(0);

  useEffect(() => {
    return services.moments.observeComments(
      moment.id,
      (list) => setCommentsCount(list.filter((cm) => cm.createdAt >= moment.createdAt - 2000).length),
      () => undefined,
    );
  }, [moment.id, moment.createdAt]);

  // Escalas de animación independientes para cada FlashMoji
  const flameScale = useSharedValue(1);
  const boltScale = useSharedValue(1);
  const capScale = useSharedValue(1);
  const heartScale = useSharedValue(1);

  const flameStyle = useAnimatedStyle(() => ({ transform: [{ scale: flameScale.value }] }));
  const boltStyle = useAnimatedStyle(() => ({ transform: [{ scale: boltScale.value }] }));
  const capStyle = useAnimatedStyle(() => ({ transform: [{ scale: capScale.value }] }));
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  const reactionCounts = summarizeReactions(moment.reactions, moment.likes);
  const countFor = (type: ReactionType) => reactionCounts.find((r) => r.type === type)?.count ?? 0;

  const handleReact = (type: ReactionType) => {
    playHaptic('medium');
    if (!reduceMotion) {
      const anim = withSequence(withSpring(1.5, motion.spring.snappy), withSpring(1, motion.spring.bouncy));
      if (type === 'flame') flameScale.set(anim);
      else if (type === 'bolt') boltScale.set(anim);
      else if (type === 'cap') capScale.set(anim);
      else heartScale.set(anim);
    }

    onLike(moment, type);
    if (selectedReaction !== type) {
      toast.info(`Reaccionaste: ${REACTION_META[type].label}`);
    }
  };

  const doubleTapLike = () => {
    playHaptic('heavy');
    if (!reduceMotion) {
      burst.set(withSequence(withSpring(1, motion.spring.bouncy), withDelay(400, withTiming(0, { duration: 220 }))));
    }
    handleReact('heart');
  };

  const handleReportMoment = () => {
    actionSheet.confirm({
      title: '¿Reportar publicación?',
      message: 'Flashly revisa todos los reportes de la comunidad. Si 3 estudiantes reportan este contenido, se ocultará automáticamente del campus.',
      confirmLabel: 'Reportar',
      cancelLabel: 'Cancelar',
      destructive: true,
      onConfirm: () => {
        onReport?.(moment);
        toast.success('Reporte enviado. Gracias por mantener segura a la comunidad UTSV.');
      },
    });
  };

  const cardSurfaceStyle = getCardSurfaceStyle(prefCardStyle, c);

  return (
    <View style={[styles.shadow, cardSurfaceStyle, c.scheme === 'light' && prefCardStyle === 'filled' && elevation.card]}>
      <View style={styles.card}>
        <MomentHeader moment={moment} uid={uid} now={now} onMore={onMore ?? handleReportMoment} onAuthorPress={onAuthorPress} />
        <MomentMedia moment={moment} burst={burst} onDoubleTap={doubleTapLike} />
        <View style={styles.foot}>
          <View style={styles.reactionsCluster}>
            {/* FlashMoji: Heart */}
            <PressableScale
              onPress={() => handleReact('heart')}
              scaleTo={0.88}
              hitSlop={8}
              style={[
                styles.reactionPill,
                countFor('heart') > 0 && styles.reactionPillWide,
                { backgroundColor: selectedReaction === 'heart' ? 'rgba(255, 42, 85, 0.22)' : c.fill },
                selectedReaction === 'heart' && { borderColor: '#FF2A55', borderWidth: 2 },
              ]}
              accessibilityLabel={`Reaccionar: ${REACTION_META.heart.label}`}>
              <Animated.View style={heartStyle}>
                <PixelHeart size={18} />
              </Animated.View>
              {countFor('heart') > 0 ? (
                <Txt variant="caption" style={{ fontWeight: '700', color: selectedReaction === 'heart' ? '#FF2A55' : c.secondary }}>
                  {countFor('heart')}
                </Txt>
              ) : null}
            </PressableScale>

            {/* FlashMoji: Flame */}
            <PressableScale
              onPress={() => handleReact('flame')}
              scaleTo={0.88}
              hitSlop={8}
              style={[
                styles.reactionPill,
                countFor('flame') > 0 && styles.reactionPillWide,
                { backgroundColor: selectedReaction === 'flame' ? 'rgba(255, 61, 0, 0.22)' : c.fill },
                selectedReaction === 'flame' && { borderColor: '#FF3D00', borderWidth: 2 },
              ]}
              accessibilityLabel={`Reaccionar: ${REACTION_META.flame.label}`}>
              <Animated.View style={flameStyle}>
                <PixelFlame size={18} />
              </Animated.View>
              {countFor('flame') > 0 ? (
                <Txt variant="caption" style={{ fontWeight: '700', color: selectedReaction === 'flame' ? '#FF3D00' : c.secondary }}>
                  {countFor('flame')}
                </Txt>
              ) : null}
            </PressableScale>

            {/* FlashMoji: Bolt */}
            <PressableScale
              onPress={() => handleReact('bolt')}
              scaleTo={0.88}
              hitSlop={8}
              style={[
                styles.reactionPill,
                countFor('bolt') > 0 && styles.reactionPillWide,
                { backgroundColor: selectedReaction === 'bolt' ? c.accentFill : c.fill },
                selectedReaction === 'bolt' && { borderColor: c.accentText, borderWidth: 2 },
              ]}
              accessibilityLabel={`Reaccionar: ${REACTION_META.bolt.label}`}>
              <Animated.View style={boltStyle}>
                <PixelBolt size={18} />
              </Animated.View>
              {countFor('bolt') > 0 ? (
                <Txt variant="caption" style={{ fontWeight: '700', color: selectedReaction === 'bolt' ? c.accentText : c.secondary }}>
                  {countFor('bolt')}
                </Txt>
              ) : null}
            </PressableScale>

            {/* FlashMoji: UTSV Cap */}
            <PressableScale
              onPress={() => handleReact('cap')}
              scaleTo={0.88}
              hitSlop={8}
              style={[
                styles.reactionPill,
                countFor('cap') > 0 && styles.reactionPillWide,
                { backgroundColor: selectedReaction === 'cap' ? 'rgba(0, 102, 255, 0.22)' : c.fill },
                selectedReaction === 'cap' && { borderColor: '#0066FF', borderWidth: 2 },
              ]}
              accessibilityLabel={`Reaccionar: ${REACTION_META.cap.label}`}>
              <Animated.View style={capStyle}>
                <PixelCap size={18} />
              </Animated.View>
              {countFor('cap') > 0 ? (
                <Txt variant="caption" style={{ fontWeight: '700', color: selectedReaction === 'cap' ? '#0066FF' : c.secondary }}>
                  {countFor('cap')}
                </Txt>
              ) : null}
            </PressableScale>

            {/* Comentarios en la publicación */}
            <PressableScale
              onPress={() => setCommentsOpen(true)}
              scaleTo={0.88}
              hitSlop={8}
              style={[
                styles.reactionPill,
                commentsCount > 0 && styles.reactionPillWide,
                { backgroundColor: c.fill },
              ]}
              accessibilityLabel="Comentar publicación">
              <MessageCircle size={17} color={c.label} />
              {commentsCount > 0 ? (
                <Txt variant="caption" style={{ fontWeight: '700', color: c.label }}>
                  {commentsCount}
                </Txt>
              ) : null}
            </PressableScale>
          </View>
          <Txt variant="caption" color={c.secondary} style={{ textAlign: 'right', flexShrink: 1, minWidth: 80 }}>
            {selectedReaction ? REACTION_META[selectedReaction].label : t.moment.likes(moment.likes.length)}
          </Txt>
        </View>
        {moment.caption || voiceReadAloud ? (
          <View style={styles.captionRow}>
            {moment.caption ? (
              <Txt variant="callout" style={{ flex: 1 }}>
                {moment.caption}
              </Txt>
            ) : (
              <View style={{ flex: 1 }} />
            )}
            <SpeakButton id={`moment-${moment.id}`} text={momentSummary} />
          </View>
        ) : null}
      </View>

      <MomentCommentsModal
        visible={commentsOpen}
        momentId={moment.id}
        momentAuthorId={moment.authorId}
        momentCreatedAt={moment.createdAt}
        authorName={moment.authorName}
        onClose={() => setCommentsOpen(false)}
      />
    </View>
  );
});

MomentCard.displayName = 'MomentCard';

const styles = StyleSheet.create({
  shadow: { borderRadius: radius.lg, borderCurve: 'continuous' },
  card: { borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden', paddingBottom: space.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md, paddingLeft: space.lg, paddingRight: space.md },
  author: { flex: 1, minWidth: 0, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: space.md },
  moreWrap: { flexShrink: 0, zIndex: 2 },
  media: { width: '100%', aspectRatio: 4 / 5 },
  inset: {
    position: 'absolute', top: space.md, left: space.md, width: '30%', aspectRatio: 3 / 4,
    borderRadius: radius.md, borderCurve: 'continuous', overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: '#000000',
  },
  place: {
    position: 'absolute', left: space.md, bottom: space.md, flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill,
  },
  burst: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.xs, paddingHorizontal: space.lg, paddingTop: space.md },
  reactionsCluster: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, flexShrink: 1 },
  reactionPill: { minWidth: 34, minHeight: 34, paddingVertical: 4, paddingHorizontal: 4, borderRadius: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  reactionPillWide: { paddingHorizontal: 10 },
  captionRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.sm },
  caption: { paddingHorizontal: space.lg, paddingTop: space.sm },
});
