import { ExternalLink, Music } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { lookupMusicMetadata } from '@/application/music-metadata';
import { radius, space, usePalette } from '@/constants/theme';
import { buildSocialUrl, parseProfileSong, type SocialLinks } from '@/domain/personalization';
import { sanitizeExternalUrl } from '@/domain/url-security';

import { PressableScale, Txt } from '../ui';

const openSafeUrl = (raw?: string | null) => {
  const safe = sanitizeExternalUrl(raw);
  if (!safe) return;
  void Linking.openURL(safe).catch(() => undefined);
};

type SocialLinksBarProps = {
  profileSong?: string;
  socialLinks?: SocialLinks;
  align?: 'left' | 'center';
};

const SOCIAL_NETWORKS: { key: keyof SocialLinks; label: string }[] = [
  { key: 'instagram', label: 'IG' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'x', label: 'X' },
];

/** Muestra la canción favorita (nombre, artista y enlace directo) y redes sociales del perfil. */
export const SocialLinksBar = ({ profileSong, socialLinks, align = 'left' }: SocialLinksBarProps) => {
  const c = usePalette();
  const parsed = useMemo(() => parseProfileSong(profileSong), [profileSong]);
  const [resolvedMeta, setResolvedMeta] = useState<{ url: string; title?: string; artist?: string } | null>(null);

  useEffect(() => {
    const url = parsed?.url;
    if (!url || parsed.title) return;
    let active = true;
    void lookupMusicMetadata(url).then((meta) => {
      if (active && meta && (meta.title || meta.artist)) {
        setResolvedMeta({ url, title: meta.title, artist: meta.artist });
      }
    });
    return () => {
      active = false;
    };
  }, [parsed?.url, parsed?.title]);

  const activeSocials = SOCIAL_NETWORKS.flatMap(({ key, label }) => {
    const handle = socialLinks?.[key];
    if (!handle) return [];
    const url = buildSocialUrl(key, handle);
    return url ? [{ key, label, handle, url }] : [];
  });

  if (!parsed && activeSocials.length === 0) return null;

  const songUrl = parsed?.url ?? null;
  const metaMatch = songUrl && resolvedMeta?.url === songUrl ? resolvedMeta : null;
  const displayTitle = parsed?.title || metaMatch?.title || parsed?.platformName || 'Música favorita';
  const displayArtist = parsed?.artist || metaMatch?.artist || '';
  const songSummary = displayArtist ? `${displayTitle} · ${displayArtist}` : displayTitle;

  return (
    <>
      {parsed ? (
        songUrl ? (
          <PressableScale
            onPress={() => openSafeUrl(songUrl)}
            style={[styles.pill, { backgroundColor: c.fill, borderColor: c.separator, gap: 6, maxWidth: 290 }]}>
            <Music size={13} color={parsed.platformColor} />
            <View style={{ flexShrink: 1 }}>
              <Txt variant="caption" style={{ fontWeight: '700' }} numberOfLines={1}>
                {songSummary}
              </Txt>
              {parsed.platformName && parsed.title ? (
                <Txt variant="caption" color={c.secondary} style={{ fontSize: 10, lineHeight: 13 }} numberOfLines={1}>
                  Abrir en {parsed.platformName}
                </Txt>
              ) : null}
            </View>
            <ExternalLink size={12} color={c.secondary} />
          </PressableScale>
        ) : (
          <View style={[styles.pill, { backgroundColor: c.fill, borderColor: c.separator, gap: 6, maxWidth: 290 }]}>
            <Music size={13} color={c.tint} />
            <Txt variant="caption" style={{ fontWeight: '600' }} numberOfLines={1}>
              {songSummary}
            </Txt>
          </View>
        )
      ) : null}

      {activeSocials.length > 0 ? (
        <View style={[styles.socialRow, align === 'center' && styles.socialRowCenter]}>
          {activeSocials.map(({ key, label, handle, url }) => (
            <PressableScale
              key={key}
              onPress={() => openSafeUrl(url)}
              style={[styles.pill, styles.socialPill, { backgroundColor: c.fill, borderColor: c.separator }]}>
              <Txt variant="caption" style={{ fontWeight: '600' }}>
                {label} · @{handle}
              </Txt>
              <ExternalLink size={11} color={c.secondary} />
            </PressableScale>
          ))}
        </View>
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  socialPill: {
    gap: 4,
    paddingVertical: 5,
  },
  socialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 6,
  },
  socialRowCenter: {
    justifyContent: 'center',
  },
});
