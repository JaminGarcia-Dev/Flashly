import { router } from 'expo-router';
import { Camera, Palette, Pencil } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAcademic } from '@/application/academic-store';
import { useDirectory } from '@/application/directory-store';
import { useFeed } from '@/application/feed-store';
import { useNotifications } from '@/application/notifications-store';
import { useStreak } from '@/application/streak-store';
import { useLang } from '@/application/use-lang';
import { radius, usePalette } from '@/constants/theme';
import { summarizeMentorRewards, UTSV_CAREERS } from '@/domain/academic-support';
import { dayId } from '@/domain/flash-window';
import { isProLegend } from '@/domain/membership';
import { calculateStreak, mergePublishedDays } from '@/domain/streak';
import { formatSemesterLabel, isTeacherEmail, type Student } from '@/domain/student';

import { Avatar, Button, PixelFlame, PressableScale } from '../ui';
import { ProfileEditorialCard } from './profile-editorial-card';
import { useAvatarUpload } from './use-avatar-upload';

/** Foto de perfil con botón de cámara (permite foto recortada o GIF animado si es Pro Legend / Admin). */
const AvatarPicker = ({ student, allowAnimatedGif }: { student: Student; allowAnimatedGif: boolean }) => {
  const c = usePalette();
  const { t } = useLang();
  const { uploading, openPicker } = useAvatarUpload({
    uid: student.uid,
    previousPhotoUrl: student.photoUrl,
    allowAnimatedGif,
    successMessage: t.profile.photoUpdated,
  });

  return (
    <PressableScale onPress={openPicker} disabled={uploading} haptic="light" accessibilityLabel={t.profile.changePhoto}>
      <Avatar name={student.name} uri={student.photoUrl} size={84} ring frame={student.avatarFrame} />
      <View style={[styles.cameraBadge, { backgroundColor: c.tint, borderColor: c.card }]}>
        <Camera size={14} color={c.onTint} />
      </View>
      {uploading ? (
        <View style={styles.uploading} accessibilityLabel={t.profile.uploadingPhoto}>
          <ActivityIndicator color="#FFFFFF" />
        </View>
      ) : null}
    </PressableScale>
  );
};

/** Tarjeta principal del perfil con jerarquía editorial equilibrada (cabecera, estado, bio, acciones e intereses). */
export const ProfileCard = ({ student }: { student: Student }) => {
  const c = usePalette();
  const { t } = useLang();
  const following = useDirectory((s) => s.following.length);
  const followers = useDirectory((s) => s.followers);
  const ownMoment = useFeed((s) => s.own);
  const notifications = useNotifications((s) => s.items);
  const academicPosts = useAcademic((s) => s.posts);
  const streakDays = useStreak((s) => (s.uid === student.uid ? s.days : []));
  const postedToday = ownMoment !== null;
  const teacher = isTeacherEmail(student.email);
  const proLegend = isProLegend(student);
  const mentorRewards = summarizeMentorRewards(notifications, student.uid, academicPosts);
  const streakInfo = calculateStreak(
    mergePublishedDays([streakDays, student.publishedDays, postedToday ? [dayId()] : []]),
    new Date(),
    { weeklyFreeze: proLegend },
  );

  const careerMeta = student.career ? UTSV_CAREERS[student.career] : undefined;
  const semesterLabel = !teacher ? formatSemesterLabel(student.semester, true) : undefined;
  const pronounsLabel = student.pronouns && student.pronouns !== 'Prefiero no decir' ? student.pronouns : undefined;
  const academicSubtitle = [
    teacher ? t.profile.teacher : careerMeta ? `${careerMeta.badge} ${careerMeta.shortName}` : undefined,
    !teacher && student.group ? student.group : undefined,
    semesterLabel,
    pronounsLabel,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <ProfileEditorialCard
      name={student.name || t.profile.noName}
      isAdmin={student.isAdmin}
      subtitle={academicSubtitle || student.email}
      secondaryLine={academicSubtitle ? student.email : undefined}
      avatar={<AvatarPicker student={student} allowAnimatedGif={proLegend} />}
      stats={[
        { value: String(following), label: t.profile.following },
        { value: String(followers), label: t.profile.followers },
        {
          value: String(streakInfo.count),
          label: 'Racha',
          icon: streakInfo.count > 0 ? <PixelFlame size={15} /> : undefined,
        },
      ]}
      bannerTheme={student.bannerTheme}
      cardStyle={student.cardStyle}
      isProLegend={proLegend}
      featuredBadge={student.featuredBadge}
      mentorPoints={mentorRewards.points}
      mentorHelps={mentorRewards.helps}
      showStreakBuddy={student.showStreakBuddy}
      favoriteReaction={student.favoriteReaction}
      profileNote={student.profileNote}
      profileNoteUpdatedAt={student.profileNoteUpdatedAt}
      moodStatus={student.moodStatus}
      streakCount={streakInfo.count}
      postedToday={streakInfo.postedToday}
      showEmptyStreakPrompt
      bio={student.bio}
      profileSong={student.profileSong}
      socialLinks={student.socialLinks}
      interests={student.interests}
      pinnedMoments={student.pinnedMoments}
      actions={
        <>
          <Button
            title={t.profile.edit}
            variant="secondary"
            compact
            icon={<Pencil size={15} color={c.tint} />}
            onPress={() => router.push('/edit-profile')}
            style={{ flex: 1 }}
          />
          <Button
            title="Estilo"
            variant="tinted"
            compact
            icon={<Palette size={15} color={c.tint} />}
            onPress={() => router.push('/settings')}
            style={{ flex: 1 }}
          />
        </>
      }
    />
  );
};

const styles = StyleSheet.create({
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
