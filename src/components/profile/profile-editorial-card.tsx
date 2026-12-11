import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { getProfileCardFinishStyle } from '@/components/appearance/surface-styles';
import { radius, space, usePalette } from '@/constants/theme';
import { isProfileNoteActive, PROFILE_BANNERS, type ProfileBannerId, type ProfileCardStyleId, type SocialLinks } from '@/domain/personalization';

import { Card, Chip, PixelFlame, Txt, VerifiedBadge } from '../ui';
import { SocialLinksBar } from './social-links-bar';

export type ProfileStatItem = {
  value: string;
  label: string;
  icon?: React.ReactNode;
};

export type ProfileEditorialCardProps = {
  name: string;
  isAdmin?: boolean;
  subtitle?: string;
  secondaryLine?: string;
  avatar: React.ReactNode;
  stats: ProfileStatItem[];
  bannerTheme?: ProfileBannerId;
  cardStyle?: ProfileCardStyleId;
  isProLegend?: boolean;
  featuredBadge?: string;
  mentorPoints?: number;
  mentorHelps?: number;
  showStreakBuddy?: boolean;
  favoriteReaction?: string;
  profileNote?: string;
  profileNoteUpdatedAt?: number;
  moodStatus?: string;
  streakCount?: number;
  postedToday?: boolean;
  showEmptyStreakPrompt?: boolean;
  bio?: string;
  profileSong?: string;
  socialLinks?: SocialLinks;
  interests?: string[];
  pinnedMoments?: string[];
  actions?: React.ReactNode;
};

/** Contador compacto de métricas de perfil (Siguiendo, Seguidores, Racha). */
const ProfileStat = ({ value, label, icon }: ProfileStatItem) => {
  const c = usePalette();
  return (
    <View style={styles.stat}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        {icon}
        <Txt variant="title3" style={{ fontWeight: '800' }}>{value}</Txt>
      </View>
      <Txt variant="caption" color={c.secondary} numberOfLines={1}>
        {label}
      </Txt>
    </View>
  );
};

/**
 * Tarjeta editorial compartida para el perfil propio y los perfiles de compañeros.
 * Garantiza la misma jerarquía visual: banner de extremo a extremo, cabecera asimétrica,
 * insignias ordenadas, caja de estado, música/redes, intereses y botones equilibrados.
 */
export const ProfileEditorialCard = ({
  name,
  isAdmin,
  subtitle,
  secondaryLine,
  avatar,
  stats,
  bannerTheme,
  cardStyle,
  isProLegend,
  featuredBadge,
  mentorPoints = 0,
  mentorHelps = 0,
  showStreakBuddy,
  favoriteReaction,
  profileNote,
  profileNoteUpdatedAt,
  moodStatus,
  streakCount = 0,
  postedToday = false,
  showEmptyStreakPrompt = false,
  bio,
  profileSong,
  socialLinks,
  interests,
  pinnedMoments,
  actions,
}: ProfileEditorialCardProps) => {
  const c = usePalette();
  const banner = bannerTheme && bannerTheme !== 'none' ? PROFILE_BANNERS[bannerTheme] : undefined;
  const activeNote = isProfileNoteActive(profileNote, profileNoteUpdatedAt) ? profileNote?.trim() : undefined;
  const cardFinishStyle = getProfileCardFinishStyle(cardStyle, c);
  const showBadges = Boolean(isProLegend || mentorHelps > 0 || featuredBadge || showStreakBuddy || favoriteReaction);
  const showStreakStatus = streakCount > 0 || showEmptyStreakPrompt;
  const showStatusBox = Boolean(activeNote || moodStatus || streakCount > 0);

  return (
    <Card style={[styles.card, cardFinishStyle, banner ? { paddingTop: 0, overflow: 'hidden' } : undefined]}>
      {banner ? (
        <LinearGradient colors={banner.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner} />
      ) : null}

      {/* Cabecera asimétrica: avatar a la izquierda + nombre, subtítulo y métricas a la derecha */}
      <View style={[styles.heroRow, banner ? styles.heroOverBanner : undefined]}>
        {avatar}
        <View style={styles.heroMeta}>
          <View style={styles.nameRow}>
            <Txt variant="title3" style={{ fontWeight: '800', flexShrink: 1 }} numberOfLines={2}>
              {name}
            </Txt>
            {isAdmin ? <VerifiedBadge size={17} /> : null}
          </View>
          {subtitle ? (
            <Txt variant="caption" color={c.secondary} numberOfLines={2}>
              {subtitle}
            </Txt>
          ) : null}
          {secondaryLine ? (
            <Txt variant="caption" color={c.tertiary} numberOfLines={1}>
              {secondaryLine}
            </Txt>
          ) : null}

          <View style={styles.statsInline}>
            {stats.map((stat) => (
              <ProfileStat key={stat.label} {...stat} />
            ))}
          </View>
        </View>
      </View>

      {/* Insignias clave en una sola fila ordenada */}
      {showBadges ? (
        <View style={styles.badgeStrip}>
          {isProLegend ? <Chip label="👑 PRO LEGEND" color={c.accentFill} textColor={c.accentText} /> : null}
          {featuredBadge ? <Chip label={featuredBadge} color={c.accentFill} textColor={c.accentText} /> : null}
          {mentorHelps > 0 ? (
            <Chip label={`🏆 ${mentorPoints} pts Mentor (${mentorHelps})`} color="rgba(16,185,129,0.16)" textColor="#10B981" />
          ) : null}
          {showStreakBuddy ? <Chip label="🤝 Dúo en racha" color={c.fill} textColor={c.label} /> : null}
          {favoriteReaction ? <Chip label={`Reacción ${favoriteReaction}`} color={c.fill} /> : null}
        </View>
      ) : null}

      {/* Estado / Nota efímera + Racha */}
      {showStatusBox ? (
        <View style={[styles.statusBox, { backgroundColor: c.fill, borderColor: c.separator }]}>
          <View style={{ flex: 1, gap: 2 }}>
            {activeNote ? (
              <Txt variant="footnote" style={{ fontWeight: '600' }}>
                💭 {activeNote}
              </Txt>
            ) : null}
            {moodStatus ? (
              <Txt variant="footnote" color={c.secondary}>
                Estado: {moodStatus}
              </Txt>
            ) : null}
            {showStreakStatus ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <PixelFlame size={14} />
                <Txt variant="caption" color={streakCount > 0 ? c.accentText : c.secondary} style={{ fontWeight: '700' }}>
                  {streakCount > 0
                    ? `Racha de ${streakCount} ${streakCount === 1 ? 'día' : 'días'}${postedToday ? ' · Hoy listo' : showEmptyStreakPrompt ? ' · Falta tu momento' : ''}`
                    : 'Publica hoy para iniciar tu racha'}
                </Txt>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Biografía */}
      {bio ? (
        <Txt variant="subhead" color={c.secondary} style={{ lineHeight: 20 }}>
          {bio}
        </Txt>
      ) : null}

      {/* Música y redes */}
      <SocialLinksBar profileSong={profileSong} socialLinks={socialLinks} align="left" />

      {/* Intereses */}
      {interests && interests.length > 0 ? (
        <View style={{ gap: space.xs }}>
          <Txt variant="caption" color={c.tertiary} style={{ fontWeight: '700', letterSpacing: 0.4 }}>
            INTERESES
          </Txt>
          <View style={styles.badgeStrip}>
            {interests.map((interest) => (
              <Chip key={interest} label={interest} color={c.fill} />
            ))}
          </View>
        </View>
      ) : null}

      {/* Momentos fijados */}
      {pinnedMoments && pinnedMoments.length > 0 ? (
        <View style={styles.pinnedRow}>
          {pinnedMoments.map((uri) => (
            <Image
              key={uri}
              source={{ uri }}
              style={[styles.pinnedThumb, { borderColor: c.separator }]}
              contentFit="cover"
              accessibilityLabel={`Momento fijado de ${name}`}
            />
          ))}
        </View>
      ) : null}

      {actions ? <View style={styles.actionsRow}>{actions}</View> : null}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { gap: space.md },
  banner: { alignSelf: 'stretch', height: 84, marginHorizontal: -space.lg },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  heroOverBanner: { marginTop: -36 },
  heroMeta: { flex: 1, minWidth: 0, gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statsInline: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.lg, marginTop: 4 },
  stat: { alignItems: 'flex-start' },
  badgeStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pinnedRow: { flexDirection: 'row', gap: space.xs },
  pinnedThumb: { flex: 1, maxWidth: 96, aspectRatio: 3 / 4, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingTop: space.xs },
});
