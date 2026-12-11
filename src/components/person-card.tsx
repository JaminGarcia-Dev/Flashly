import { LinearGradient } from 'expo-linear-gradient';
import { Check, UserPlus } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePreferences } from '@/application/preferences-store';
import { useLang } from '@/application/use-lang';
import { useResponsive } from '@/application/use-responsive';
import { getCardSurfaceStyle } from '@/components/appearance/surface-styles';
import { elevation, radius, space, usePalette } from '@/constants/theme';
import { UTSV_CAREERS } from '@/domain/academic-support';
import type { Classmate } from '@/domain/classmate';
import { PROFILE_BANNERS } from '@/domain/personalization';
import { firstName } from '@/domain/student';

import { Avatar, Chip, PressableScale, Txt, VerifiedBadge } from './ui';

/** Botón Seguir / Siguiendo: cambia de color al instante (la sincronización va por detrás). */
export const FollowButton = ({
  following,
  onPress,
  wide,
  style,
}: {
  following: boolean;
  onPress: () => void;
  wide?: boolean;
  style?: StyleProp<ViewStyle>;
}) => {
  const c = usePalette();
  const { t } = useLang();
  const { iconSize, textMultiplier } = useResponsive();
  const minHeight = Math.round((wide ? 44 : 34) * (1 + (textMultiplier - 1) * 0.4));
  return (
    <PressableScale
      onPress={onPress}
      haptic="light"
      scaleTo={0.92}
      accessibilityLabel={following ? t.discover.following : t.discover.follow}
      accessibilityState={{ selected: following }}
      style={[
        styles.follow,
        wide && styles.followWide,
        { minHeight, backgroundColor: following ? c.fill : c.tint },
        style,
      ]}>
      <View style={styles.iconSlot}>
        {following ? <Check size={iconSize(15)} color={c.tint} /> : <UserPlus size={iconSize(15)} color="#FFFFFF" />}
      </View>
      <Txt variant="subhead" color={following ? c.tint : '#FFFFFF'} style={styles.followText}>
        {following ? t.discover.following : t.discover.follow}
      </Txt>
    </PressableScale>
  );
};

type PersonCardProps = { person: Classmate; following: boolean; onToggleFollow: () => void; onPress: () => void };

/**
 * Tarjeta de persona en el carrusel de Descubrir. La foto y el nombre abren su perfil;
 * "Seguir" es un botón aparte (no anidado), así los lectores de pantalla los anuncian por separado.
 */
export const PersonCard = ({ person, following, onToggleFollow, onPress }: PersonCardProps) => {
  const c = usePalette();
  const prefCardStyle = usePreferences((s) => s.cardStyle);
  const banner = person.bannerTheme && person.bannerTheme !== 'none' ? PROFILE_BANNERS[person.bannerTheme] : undefined;
  const careerMeta = person.career ? UTSV_CAREERS[person.career] : undefined;
  const surfaceStyle = getCardSurfaceStyle(prefCardStyle, c, { showDefaultBorder: false });

  return (
    <View style={[styles.card, surfaceStyle, c.scheme === 'light' && prefCardStyle === 'filled' && elevation.card, banner && { paddingTop: 0, overflow: 'hidden' }]}>
      {banner ? <LinearGradient colors={banner.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.miniBanner} /> : null}
      <PressableScale onPress={onPress} accessibilityLabel={person.name} style={[styles.identity, banner && { marginTop: -28 }]}>
        <Avatar name={person.name} uri={person.photoUrl} source={person.avatar} size={64} ring frame={person.avatarFrame} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, maxWidth: '100%' }}>
          <Txt variant="headline" center numberOfLines={1} style={{ flexShrink: 1 }}>
            {firstName(person.name)}
          </Txt>
          {person.isAdmin ? <VerifiedBadge size={14} /> : null}
        </View>
        <Txt variant="caption" color={c.secondary} center numberOfLines={1}>
          {careerMeta ? `${careerMeta.badge} ${careerMeta.shortName}` : person.group || 'UTSV'}
        </Txt>
        {person.moodStatus ? (
          <Chip label={person.moodStatus} color={c.fill} />
        ) : person.featuredBadge ? (
          <Chip label={person.featuredBadge} color={c.accentFill} textColor={c.accentText} />
        ) : null}
      </PressableScale>
      <FollowButton following={following} onPress={onToggleFollow} />
    </View>
  );
};

/** Fila de persona para resultados de búsqueda. */
export const PersonRow = ({ person, following, onToggleFollow, onPress }: PersonCardProps) => {
  const c = usePalette();
  const careerMeta = person.career ? UTSV_CAREERS[person.career] : undefined;
  return (
    <View style={styles.row}>
      <PressableScale onPress={onPress} scaleTo={0.98} accessibilityLabel={person.name} style={styles.rowIdentity}>
        <Avatar name={person.name} uri={person.photoUrl} source={person.avatar} size={44} ring frame={person.avatarFrame} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Txt variant="headline" numberOfLines={1} style={{ flexShrink: 1 }}>
              {person.name}
            </Txt>
            {person.isAdmin ? <VerifiedBadge size={14} /> : null}
          </View>
          {person.moodStatus || careerMeta || person.group ? (
            <Txt variant="footnote" color={c.secondary} numberOfLines={1}>
              {[person.moodStatus, careerMeta ? `${careerMeta.badge} ${careerMeta.shortName}` : person.group].filter(Boolean).join(' · ')}
            </Txt>
          ) : null}
        </View>
      </PressableScale>
      <FollowButton following={following} onPress={onToggleFollow} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  rowIdentity: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space.md },
  identity: { alignItems: 'center', gap: 6, alignSelf: 'stretch' },
  card: {
    width: 158, alignItems: 'center', gap: space.md, paddingVertical: space.lg, paddingHorizontal: space.md,
    borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden',
  },
  miniBanner: { alignSelf: 'stretch', height: 34, marginTop: -space.lg, marginHorizontal: -space.md },
  follow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, maxWidth: '100%' },
  followWide: { alignSelf: 'stretch', justifyContent: 'center' },
  iconSlot: { flexShrink: 0 },
  followText: { flexShrink: 1, textAlign: 'center' },
});
