import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useFeed } from '@/application/feed-store';
import { useLang } from '@/application/use-lang';
import { useResponsive } from '@/application/use-responsive';
import { brand, space, usePalette } from '@/constants/theme';
import { CAMPUS_PLACES, countByPlace } from '@/domain/place';

import { PlaceTile } from '../place-tile';
import { Card, PixelFlame, PixelRadar, SectionHeader, Txt } from '../ui';

/** Lugares del campus con los momentos publicados desde cada uno hoy, en vivo. */
export const PlacesSection = () => {
  const c = usePalette();
  const { t } = useLang();
  const { horizontalPadding } = useResponsive();
  const locked = useFeed((s) => s.own === null);
  const counts = countByPlace(useFeed((s) => s.moments));
  // Los lugares con más movimiento primero.
  const places = [...CAMPUS_PLACES].sort((a, b) => counts[b] - counts[a]);
  const topPlace = places[0];
  const topCount = counts[topPlace] ?? 0;

  return (
    <View style={[styles.section, { paddingHorizontal: horizontalPadding }]}>
      <SectionHeader title={t.discover.places} subtitle={locked ? t.discover.placesLocked : undefined} />
      
      {/* Radar de Actividad en Vivo */}
      {!locked && topCount > 0 ? (
        <Card style={[styles.radarCard, { backgroundColor: c.card, borderColor: c.separator }]}>
          <View style={styles.radarHeader}>
            <PixelRadar size={16} />
            <Txt variant="caption" color={c.accentText} style={styles.liveTag}>
              RADAR DEL CAMPUS · EN VIVO
            </Txt>
          </View>
          <View style={styles.activeZoneRow}>
            <PixelFlame size={18} />
            <Txt variant="headline" style={{ fontWeight: '800' }}>
              Zona más activa: {topPlace} ({topCount} {topCount === 1 ? 'flash' : 'flashes'})
            </Txt>
          </View>
          <Txt variant="footnote" color={c.secondary}>
            La mayor concentración de fotos duales del campus hoy está aquí.
          </Txt>
        </Card>
      ) : null}

      <View style={styles.grid}>
        {places.map((place) => (
          <PlaceTile
            key={place}
            place={place}
            count={counts[place]}
            locked={locked}
            onPress={() => router.push({ pathname: '/place/[name]', params: { name: place } })}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: space.md },
  radarCard: { padding: space.lg, gap: 6, borderWidth: StyleSheet.hairlineWidth },
  radarHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  activeZoneRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: brand.volt },
  liveTag: { fontWeight: '800', letterSpacing: 0.6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
});
