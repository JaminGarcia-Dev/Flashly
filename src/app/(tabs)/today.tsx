import { router } from 'expo-router';
import { Bell, MessageSquare, Sparkles, Users } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { useDirectory } from '@/application/directory-store';
import { useUnreadDirectMessagesCount } from '@/application/direct-messages-store';
import { useFeed } from '@/application/feed-store';
import { useUnreadNotificationsCount } from '@/application/notifications-store';
import { usePreferences } from '@/application/preferences-store';
import { useSession } from '@/application/session-store';
import { selectGroupedStories, useStories } from '@/application/stories-store';
import { toast } from '@/application/toast-store';
import { useFlashWindow } from '@/application/use-flash-window';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useReminders } from '@/application/use-reminders';
import { useResponsive } from '@/application/use-responsive';
import { ChatButton } from '@/components/chat-button';
import { CampusNoticesSection } from '@/components/events/campus-notices-section';
import { FlashHero } from '@/components/flash-hero';
import { LockedFeed } from '@/components/locked-feed';
import { MomentList, MomentSkeletons } from '@/components/moment-list';
import { PwaInstallBanner } from '@/components/pwa-install-banner';
import { AcademicUpdateBanner } from '@/components/profile/academic-update-banner';
import { StoriesBar } from '@/components/stories/stories-bar';
import { StoryCreator } from '@/components/stories/story-creator';
import { StoryViewer } from '@/components/stories/story-viewer';
import { longDate } from '@/components/time-format';
import { EmptyState, FlashlyGlyph, IconButton, SectionHeader, SegmentedControl, Skeleton, Txt } from '@/components/ui';
import { useReducedMotion, radius, space, usePalette } from '@/constants/theme';
import { isProLegend } from '@/domain/membership';
import { filterFeed } from '@/domain/moment';

type FeedMode = 'all' | 'following';

/** Subtítulo con la fecha actual (se actualiza cada minuto en vez de re-renderizar toda la pantalla). */
const TodayDateLabel = () => {
  const c = usePalette();
  const { t } = useLang();
  const now = useNow(60_000);
  return (
    <Txt variant="caption" color={c.secondary} numberOfLines={1}>
      {longDate(t.time, now)}
    </Txt>
  );
};

/** Hero del Flash diario aislado con su propio temporizador de 1s para no re-renderizar historias ni feed. */
const FlashHeroSection = () => {
  const { t } = useLang();
  const reduceMotion = useReducedMotion();
  const { window, phase, remaining } = useFlashWindow();
  const own = useFeed((s) => s.own);
  const ownLoaded = useFeed((s) => s.ownLoaded);
  const remindersOn = useReminders((s) => s.enabled);

  const enableReminders = async () => {
    const ok = await useReminders.getState().setEnabled(true).catch(() => false);
    if (ok) toast.success(t.profile.dailyReminderFooter);
    else toast.error(t.profile.permissionBody);
  };

  if (!ownLoaded) return <Skeleton height={96} rounded={radius.lg} />;
  if (own) return null;

  return (
    <Animated.View key="hero" entering={reduceMotion ? undefined : FadeIn.duration(300)}>
      <FlashHero
        phase={phase}
        remaining={remaining}
        windowStart={window.start}
        onCapture={() => router.push('/capture')}
        onEnableReminders={remindersOn ? undefined : enableReminders}
      />
    </Animated.View>
  );
};

/** Lo que va debajo del encabezado del feed según el estado: bloqueado, cargando, vacío o la lista. */
const FeedBody = ({ mode }: { mode: FeedMode }) => {
  const { t } = useLang();
  const uid = useSession((s) => s.student?.uid ?? '');
  const own = useFeed((s) => s.own);
  const ownLoaded = useFeed((s) => s.ownLoaded);
  const moments = useFeed((s) => s.moments);
  const feedLoaded = useFeed((s) => s.feedLoaded);
  const following = useDirectory((s) => s.following);
  const blocked = useDirectory((s) => s.blocked);
  const openCamera = () => router.push('/capture');

  if (!ownLoaded) return <MomentSkeletons />;
  if (!own) return <LockedFeed onPost={openCamera} />;
  if (!feedLoaded) return <MomentSkeletons />;

  const visible = filterFeed(moments, mode, following, uid).filter((m) => !blocked.includes(m.authorId));
  const showStarterHint = mode === 'all' && visible.length <= 4;

  return (
    <View style={{ gap: space.lg }}>
      <MomentList moments={visible} />
      {mode === 'following' && visible.length === 0 ? (
        <EmptyState
          icon={<Users size={24} color="#FFFFFF" />}
          title={t.today.followingEmptyTitle}
          body={t.today.followingEmptyBody}
          action={{ label: t.today.followingEmptyAction, onPress: () => router.navigate('/(tabs)/discover') }}
        />
      ) : null}
      {showStarterHint ? (
        <EmptyState icon={<Sparkles size={24} color="#FFFFFF" />} title={t.today.emptyTitle} body={t.today.emptyBody} />
      ) : null}
    </View>
  );
};

export default function Today() {
  const c = usePalette();
  const reduceMotion = useReducedMotion();
  const { horizontalPadding, scrollBottomPadding, safeTop, isWide, isDesktop, shellStyle } = useResponsive();
  const { t } = useLang();
  const own = useFeed((s) => s.own);
  const ownLoaded = useFeed((s) => s.ownLoaded);
  const student = useSession((s) => s.student);
  const uid = student?.uid ?? '';
  const moments = useFeed((s) => s.moments);
  const following = useDirectory((s) => s.following);
  const blocked = useDirectory((s) => s.blocked);
  const stealthStories = usePreferences((s) => s.stealthStories);
  const proLegend = isProLegend(student);
  const unreadNotifications = useUnreadNotificationsCount();
  const unreadDMs = useUnreadDirectMessagesCount();
  const [mode, setMode] = useState<FeedMode>('all');
  const momentsCount = filterFeed(moments, mode, following, uid).filter((m) => !blocked.includes(m.authorId)).length;

  const rawStories = useStories((s) => s.stories);
  const visibleRawStories = rawStories.filter((story) => !blocked.includes(story.authorId));
  const stories = selectGroupedStories(visibleRawStories, uid);
  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerAuthorId, setViewerAuthorId] = useState<string | undefined>(undefined);
  const [creatorVisible, setCreatorVisible] = useState(false);

  const handleOpenStory = (authorId: string) => {
    setViewerAuthorId(authorId);
    setViewerVisible(true);
  };

  const handleAddStory = () => {
    setCreatorVisible(true);
  };

  const handlePublishStory = async (input: { localOrRemoteUri: string; caption?: string }) => {
    if (!student) return;
    await useStories.getState().publish({
      authorId: student.uid,
      authorName: student.name,
      authorAvatar: student.photoUrl,
      localOrRemoteUri: input.localOrRemoteUri,
      caption: input.caption,
    });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ paddingTop: safeTop, paddingBottom: scrollBottomPadding }}>
      <View style={shellStyle(1120)}>
      {/* Barra superior estilo Instagram: Izquierda Chat Global (+), Centro Marca/Hoy, Derecha Notificaciones + Chat Privado */}
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <ChatButton />
        <View style={styles.brandCenter}>
          <View style={styles.brandTitleRow}>
            <FlashlyGlyph size={24} />
            <Txt variant="title2" style={{ fontWeight: '800' }}>
              Flashly
            </Txt>
          </View>
          <TodayDateLabel />
        </View>
        <View style={styles.headerActions}>
          <IconButton
            icon={<Bell size={20} color={c.label} />}
            label="Notificaciones"
            variant="fill"
            size={38}
            badge={unreadNotifications}
            onPress={() => router.push('/notifications')}
          />
          <IconButton
            icon={<MessageSquare size={19} color={c.label} />}
            label="Chat privado"
            variant="fill"
            size={38}
            badge={unreadDMs}
            onPress={() => router.push('/messages')}
          />
        </View>
      </View>

      <View style={[styles.content, isWide && { paddingHorizontal: horizontalPadding }]}>
        <PwaInstallBanner />
        <AcademicUpdateBanner />
        {isDesktop && !own ? (
          <View style={styles.desktopHeroLocked}>
            <View style={styles.desktopCol}>
              <FlashHeroSection />
            </View>
            <View style={styles.desktopCol}>
              <FeedBody mode={mode} />
            </View>
          </View>
        ) : (
          <FlashHeroSection />
        )}
        <CampusNoticesSection variant="banner" />

        {/* Historias diarias + Notas efímeras estilo Instagram */}
        <StoriesBar
          postedToday={Boolean(own)}
          ownLoaded={ownLoaded}
          userStories={own ? stories : []}
          onAddStory={handleAddStory}
          onOpenStory={handleOpenStory}
        />

        {!(isDesktop && !own) ? (
          <Animated.View layout={reduceMotion ? undefined : LinearTransition.springify().damping(20)} style={{ gap: space.md }}>
            <SectionHeader
              title={t.today.moments}
              action={
                own && momentsCount > 0 ? (
                  <Txt variant="subhead" color={c.secondary}>
                    {String(momentsCount)}
                  </Txt>
                ) : null
              }
            />
            {own ? (
              <View style={isWide ? { maxWidth: 420 } : undefined}>
                <SegmentedControl
                  options={[
                    { value: 'all', label: t.today.all },
                    { value: 'following', label: t.today.following },
                  ]}
                  value={mode}
                  onChange={setMode}
                />
              </View>
            ) : null}
            <FeedBody mode={mode} />
          </Animated.View>
        ) : null}
      </View>
      </View>

      <StoryViewer
        visible={viewerVisible}
        userStoriesList={stories}
        initialAuthorId={viewerAuthorId}
        onClose={() => setViewerVisible(false)}
        onStoryViewed={(storyId) => {
          if (proLegend && stealthStories) return;
          void useStories.getState().markViewed(storyId, uid);
        }}
      />

      <StoryCreator
        visible={creatorVisible}
        onClose={() => setCreatorVisible(false)}
        onPublish={handlePublishStory}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
    paddingBottom: space.md,
  },
  brandCenter: {
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    paddingHorizontal: space.sm,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  content: {
    gap: space.lg,
  },
  desktopHeroLocked: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.xl,
  },
  desktopCol: {
    flex: 1,
    minWidth: 0,
  },
});
