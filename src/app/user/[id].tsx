import { router, useLocalSearchParams } from 'expo-router';
import { Ban, Clock, Lock, MessageSquare, ShieldCheck, UserX } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { actionSheet } from '@/application/action-sheet-store';
import { useAcademic } from '@/application/academic-store';
import { useDirectory, useFollowerCount } from '@/application/directory-store';
import { useFeed } from '@/application/feed-store';
import { useNotifications } from '@/application/notifications-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useResponsive } from '@/application/use-responsive';
import { useErrorText } from '@/components/localize-error';
import { MomentList } from '@/components/moment-list';
import { FollowButton } from '@/components/person-card';
import { ProfileEditorialCard } from '@/components/profile/profile-editorial-card';
import { Avatar, Button, Card, EmptyState, PixelFlame, SheetHeader, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import { summarizeMentorRewards, UTSV_CAREERS } from '@/domain/academic-support';
import { calculateStreak } from '@/domain/streak';
import { formatSemesterLabel } from '@/domain/student';

/** Su momento de hoy: visible solo si tú ya publicaste. */
const TodayMoment = ({ personId }: { personId: string }) => {
  const c = usePalette();
  const { t } = useLang();
  const locked = useFeed((s) => s.own === null);
  const moment = useFeed((s) => s.moments.find((item) => item.authorId === personId));

  if (locked) {
    return (
      <Card style={styles.note}>
        <Lock size={18} color={c.secondary} />
        <Txt variant="subhead" color={c.secondary} style={{ flex: 1 }}>
          {t.today.lockedBody}
        </Txt>
      </Card>
    );
  }
  if (!moment) {
    return (
      <Card style={styles.note}>
        <Clock size={18} color={c.secondary} />
        <Txt variant="subhead" color={c.secondary} style={{ flex: 1 }}>
          {t.person.notPosted}
        </Txt>
      </Card>
    );
  }
  return <MomentList moments={[moment]} />;
};

/** Ficha de otra persona: usa la misma tarjeta editorial que el perfil propio, con métricas, seguir y mensaje. */
export default function PersonProfile() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { shellStyle } = useResponsive();
  const errorText = useErrorText();
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useSession((s) => s.student?.uid ?? '');
  const person = useDirectory((s) => s.people.find((item) => item.id === id));
  const following = useDirectory((s) => s.following.includes(id));
  const isBlocked = useDirectory((s) => s.blocked.includes(id));
  const notifications = useNotifications((s) => s.items);
  const followers = useFollowerCount(id);

  const toggle = () => useDirectory.getState().toggleFollow(uid, id).catch((error: unknown) => toast.error(errorText(error)));
  const handleToggleBlock = () => {
    if (!uid || !person) return;
    if (isBlocked) {
      void useDirectory
        .getState()
        .toggleBlock(uid, id)
        .then(() => toast.success(`${person.name} fue desbloqueado.`))
        .catch((error: unknown) => toast.error(errorText(error)));
      return;
    }
    actionSheet.confirm({
      title: `Bloquear a ${person.name}`,
      message: 'Ya no podrá enviarte mensajes y ocultarás sus publicaciones y alertas.',
      confirmLabel: 'Bloquear',
      cancelLabel: t.common.cancel,
      destructive: true,
      onConfirm: () => {
        void useDirectory
          .getState()
          .toggleBlock(uid, id)
          .then(() => toast.success(`${person.name} fue bloqueado.`))
          .catch((error: unknown) => toast.error(errorText(error)));
      },
    });
  };

  const careerMeta = person?.career ? UTSV_CAREERS[person.career] : undefined;
  const academicPosts = useAcademic((s) => s.posts);
  const academicSubtitle = person
    ? [
        careerMeta ? `${careerMeta.badge} ${careerMeta.shortName}` : undefined,
        person.group || undefined,
        formatSemesterLabel(person.semester, true),
        person.pronouns && person.pronouns !== 'Prefiero no decir' ? person.pronouns : undefined,
      ]
        .filter(Boolean)
        .join(' · ') || 'Comunidad UTSV'
    : '';
  const mentorRewards = person ? summarizeMentorRewards(notifications, person.id, academicPosts) : { points: 0, helps: 0 };
  const streakInfo = calculateStreak(person?.publishedDays ?? [], new Date(), { weeklyFreeze: person?.isProLegend ?? person?.isAdmin });

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <SheetHeader title={person?.name ?? ''} onClose={() => router.back()} closeLabel={t.common.close} />
      {!person ? (
        <EmptyState bare icon={<UserX size={24} color="#FFFFFF" />} title={t.person.notFound} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + space.xxl }}>
          <View style={[shellStyle(860), { gap: space.xl }]}>
          <Animated.View entering={FadeInDown.springify().damping(18)}>
            <ProfileEditorialCard
              name={person.name}
              isAdmin={person.isAdmin}
              subtitle={academicSubtitle}
              avatar={<Avatar name={person.name} uri={person.photoUrl} source={person.avatar} size={84} ring frame={person.avatarFrame} />}
              stats={[
                ...(typeof person.followingCount === 'number'
                  ? [{ value: String(person.followingCount), label: t.profile.following }]
                  : []),
                { value: String(followers), label: t.profile.followers },
                {
                  value: String(streakInfo.count),
                  label: 'Racha',
                  icon: streakInfo.count > 0 ? <PixelFlame size={15} /> : undefined,
                },
              ]}
              bannerTheme={person.bannerTheme}
              cardStyle={person.cardStyle}
              isProLegend={person.isProLegend ?? person.isAdmin}
              featuredBadge={person.featuredBadge}
              mentorPoints={mentorRewards.points}
              mentorHelps={mentorRewards.helps}
              showStreakBuddy={person.showStreakBuddy}
              favoriteReaction={person.favoriteReaction}
              profileNote={person.profileNote}
              profileNoteUpdatedAt={person.profileNoteUpdatedAt}
              moodStatus={person.moodStatus}
              streakCount={streakInfo.count}
              postedToday={streakInfo.postedToday}
              bio={person.bio}
              profileSong={person.profileSong}
              socialLinks={person.socialLinks}
              interests={person.interests}
              pinnedMoments={person.pinnedMoments}
              actions={
                id !== uid ? (
                  isBlocked ? (
                    <Button
                      title="Desbloquear usuario"
                      variant="secondary"
                      compact
                      icon={<ShieldCheck size={15} color={c.tint} />}
                      style={{ flex: 1 }}
                      onPress={handleToggleBlock}
                    />
                  ) : (
                    <>
                      <FollowButton
                        following={following}
                        onPress={toggle}
                        style={{ flex: 1, minHeight: 40, borderRadius: radius.pill }}
                      />
                      <Button
                        title="Mensaje"
                        variant="tinted"
                        compact
                        icon={<MessageSquare size={15} color={c.tint} />}
                        style={{ flex: 1 }}
                        onPress={() =>
                          router.push({
                            pathname: '/messages',
                            params: { peerId: person.id, peerName: person.name },
                          })
                        }
                      />
                      <Button
                        title="Bloquear"
                        variant="plain"
                        compact
                        icon={<Ban size={15} color={c.danger} />}
                        onPress={handleToggleBlock}
                      />
                    </>
                  )
                ) : undefined
              }
            />
          </Animated.View>
          {isBlocked ? (
            <Card style={styles.note}>
              <Ban size={18} color={c.danger} />
              <Txt variant="subhead" color={c.secondary} style={{ flex: 1 }}>
                Tienes bloqueado a este usuario. Desbloquéalo para ver sus momentos o intercambiar mensajes.
              </Txt>
            </Card>
          ) : (
            <View style={{ gap: space.md }}>
              <Txt variant="title2">{t.profile.today}</Txt>
              <TodayMoment personId={id} />
            </View>
          )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
