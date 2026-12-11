import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { useNow } from '@/application/use-now';
import { useResponsive } from '@/application/use-responsive';
import { useReducedMotion, motion, radius, space } from '@/constants/theme';
import type { Moment } from '@/domain/moment';

import { MomentCard } from './moment-card';
import { Skeleton } from './ui';
import { useMomentActions } from './use-moment-actions';

/** Lista de momentos adaptable a 1 columna en móvil/tablet y 2 columnas en PC. */
export const MomentList = ({ moments }: { moments: Moment[] }) => {
  const { uid, like, more, openAuthor } = useMomentActions();
  const now = useNow(60_000);
  const reduceMotion = useReducedMotion();
  const { isDesktop, isWide } = useResponsive();
  const twoColumns = isDesktop && moments.length > 1;
  const singleWideRail = !twoColumns && isWide;

  return (
    <View style={[styles.list, twoColumns && styles.grid]}>
      {moments.map((moment, i) => (
        <Animated.View
          key={moment.id}
          entering={reduceMotion ? undefined : FadeInDown.delay(Math.min(i, 5) * motion.stagger).springify().damping(18)}
          layout={reduceMotion ? undefined : LinearTransition.springify().damping(20)}
          style={twoColumns ? styles.gridItem : singleWideRail ? styles.singleWide : undefined}>
          <MomentCard moment={moment} uid={uid} now={now} onLike={like} onMore={more} onAuthorPress={openAuthor} />
        </Animated.View>
      ))}
    </View>
  );
};

/** Marcadores de carga con la forma de una publicación. */
export const MomentSkeletons = () => {
  const { isDesktop, isWide } = useResponsive();
  return (
    <View style={[styles.list, isDesktop && styles.grid]}>
      {[0, 1].map((i) => (
        <View
          key={i}
          style={[
            { gap: space.md },
            isDesktop ? styles.gridItem : isWide ? styles.singleWide : undefined,
          ]}>
          <Skeleton width="55%" height={18} />
          <Skeleton rounded={radius.lg} style={{ aspectRatio: 4 / 5 }} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  list: { gap: space.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' },
  gridItem: { width: '48.8%', flexGrow: 1, minWidth: 320 },
  singleWide: { width: '100%', maxWidth: 560, alignSelf: 'center' },
});
