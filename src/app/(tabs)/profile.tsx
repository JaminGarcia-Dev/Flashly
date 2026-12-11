import { router } from 'expo-router';
import { ChevronRight, Crown, Settings, ShieldCheck, UserPlus } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { appInfo } from '@/application/app-info';
import { useFeed } from '@/application/feed-store';
import { useSession } from '@/application/session-store';
import { useStreak } from '@/application/streak-store';
import { useFlashWindow } from '@/application/use-flash-window';
import { useLang } from '@/application/use-lang';
import { useResponsive } from '@/application/use-responsive';
import { AcademicUpdateBanner } from '@/components/profile/academic-update-banner';
import { ProfileCard } from '@/components/profile/profile-card';
import { PublishedBanner } from '@/components/published-banner';
import {
  Card,
  Chip,
  IconButton,
  LargeHeader,
  PixelBolt,
  PixelCrown,
  PixelFlame,
  PixelRocket,
  PixelSpark,
  PressableScale,
  Txt,
} from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import { dayId } from '@/domain/flash-window';
import { isProLegend } from '@/domain/membership';
import { calculateStreak, mergePublishedDays, STREAK_TIERS } from '@/domain/streak';

export default function Profile() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, scrollBottomPadding, isDesktop, isCompact, isExtraLargeFont, isLargeFont, iconSize, shellStyle } =
    useResponsive();
  const { t } = useLang();
  const student = useSession((s) => s.student);
  const own = useFeed((s) => s.own);
  const streakDays = useStreak((s) => (student && s.uid === student.uid ? s.days : []));
  const { phase, remaining, now } = useFlashWindow();
  const proLegend = isProLegend(student);

  const streakInfo = calculateStreak(
    mergePublishedDays([streakDays, student?.publishedDays, own ? [dayId()] : []]),
    new Date(),
    { weeklyFreeze: proLegend },
  );
  const streakCount = streakInfo.count;

  const adminBanner = student?.isAdmin ? (
    <PressableScale
      onPress={() => router.push('/admin')}
      scaleTo={0.98}
      accessibilityLabel="Abrir Panel de Administración completo"
      style={[styles.membershipCard, { backgroundColor: c.card, borderColor: c.tint }]}>
      <View style={[styles.membershipIcon, { backgroundColor: c.tintFill }]}>
        <ShieldCheck size={iconSize(22)} color={c.tint} />
      </View>
      <View style={styles.flexTextCol}>
        <Txt variant="headline" style={{ fontWeight: '800' }}>
          Panel de Control Admin
        </Txt>
        <Txt variant="footnote" color={c.secondary}>
          Eventos, convenios QR, moderación, reportes y usuarios (PC / Tablet / Móvil)
        </Txt>
      </View>
      <ChevronRight size={iconSize(18)} color={c.secondary} />
    </PressableScale>
  ) : null;

  const membershipBanner = (
    <PressableScale
      onPress={() => router.push('/memberships')}
      scaleTo={0.98}
      style={[styles.membershipCard, { backgroundColor: c.card, borderColor: c.accentBorder }]}>
      <View style={[styles.membershipIcon, { backgroundColor: c.accentFill }]}>
        <Crown size={iconSize(22)} color={c.accentText} />
      </View>
      <View style={styles.flexTextCol}>
        <View style={styles.wrapRow}>
          <Txt variant="headline" style={{ fontWeight: '800', flexShrink: 1 }}>
            {proLegend ? 'Flashly Pro Legend' : 'Flashly Plus & Pro'}
          </Txt>
          <Chip
            label={student?.isAdmin ? 'ACTIVO · ADMIN' : proLegend ? 'PRO LEGEND ACTIVO' : 'PRÓXIMAMENTE'}
            color={c.accentFill}
            textColor={c.accentText}
          />
        </View>
        <Txt variant="footnote" color={c.secondary}>
          {proLegend
            ? 'Modo incógnito, GIFs, adjuntos 150 MB y congelador semanal activos'
            : 'Avatares animados GIF, insignias y protección de racha'}
        </Txt>
      </View>
      <ChevronRight size={iconSize(18)} color={c.secondary} />
    </PressableScale>
  );

  const todayBanner = own ? (
    <View style={{ gap: space.xs }}>
      <Txt variant="subhead" color={c.secondary} style={{ fontWeight: '700', textTransform: 'uppercase' }}>
        Tu Momento de Hoy
      </Txt>
      <PublishedBanner own={own} phase={phase} remaining={remaining} now={now} />
    </View>
  ) : null;

  const badgeWidth = isExtraLargeFont && isCompact ? '48%' : '31%';
  const badgesGallery = (
    <Card style={[styles.badgesCard, { backgroundColor: c.card, borderColor: c.separator }]}>
      <View style={styles.badgesHeader}>
        <View style={styles.flexTextCol}>
          <Txt variant="headline" style={{ fontWeight: '800' }}>
            Insignias de Racha
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            Desbloquea insignias exclusivas manteniendo tu racha
          </Txt>
        </View>
        <Chip label={`${streakCount} DÍAS`} color={c.accentFill} textColor={c.accentText} />
      </View>

      <View style={styles.badgesGrid}>
        {STREAK_TIERS.map((tier) => {
          const isUnlocked = streakCount >= tier.minDays;
          const IconComp =
            tier.icon === 'crown'
              ? PixelCrown
              : tier.icon === 'rocket'
              ? PixelRocket
              : tier.icon === 'bolt'
              ? PixelBolt
              : tier.icon === 'flame'
              ? PixelFlame
              : PixelSpark;

          return (
            <View
              key={tier.minDays}
              style={[
                styles.badgeItem,
                {
                  width: badgeWidth,
                  backgroundColor: isUnlocked ? c.fill : 'rgba(0, 0, 0, 0.02)',
                  borderColor: isUnlocked ? c.accentBorder : c.separator,
                  opacity: isUnlocked ? 1 : 0.45,
                },
              ]}>
              <IconComp size={iconSize(24)} />
              <Txt variant="caption" style={{ fontWeight: isUnlocked ? '800' : '600' }} center numberOfLines={isLargeFont ? 2 : 1}>
                {tier.label}
              </Txt>
              <Txt variant="caption" color={c.secondary} style={{ fontSize: 10 }}>
                {tier.minDays}+ días
              </Txt>
            </View>
          );
        })}
      </View>
    </Card>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: scrollBottomPadding }}>
      <View style={shellStyle(1080)}>
        <LargeHeader
          title={t.profile.header}
          left={
            <IconButton
              icon={<UserPlus size={iconSize(20)} color={c.label} />}
              label="Buscar amigos"
              variant="tint"
              size={40}
              onPress={() => router.push('/find-friends')}
            />
          }
          right={
            <IconButton
              icon={<Settings size={iconSize(20)} color={c.label} />}
              label="Configuración y estilo"
              variant="tint"
              size={40}
              onPress={() => router.push('/settings')}
            />
          }
        />

        <View style={{ paddingHorizontal: horizontalPadding, gap: space.lg }}>
          <AcademicUpdateBanner />
          {isDesktop ? (
            <View style={styles.desktopCols}>
              <View style={styles.desktopLeft}>
                {student ? <ProfileCard student={student} /> : null}
                {adminBanner}
                {membershipBanner}
              </View>
              <View style={styles.desktopRight}>
                {todayBanner}
                {badgesGallery}
              </View>
            </View>
          ) : (
            <>
              {student ? <ProfileCard student={student} /> : null}
              {adminBanner}
              {todayBanner}
              {membershipBanner}
              {badgesGallery}
            </>
          )}

          <Txt variant="footnote" color={c.tertiary} center>
            {t.profile.version(appInfo.version)}
          </Txt>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  desktopCols: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.xl,
  },
  desktopLeft: {
    flex: 1.05,
    minWidth: 0,
    gap: space.lg,
  },
  desktopRight: {
    flex: 0.95,
    minWidth: 0,
    gap: space.lg,
  },
  membershipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: space.md,
  },
  membershipIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  flexTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  badgesCard: {
    padding: space.lg,
    gap: space.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgesHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    justifyContent: 'space-between',
  },
  badgeItem: {
    minHeight: 84,
    flexGrow: 1,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
