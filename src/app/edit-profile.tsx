import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Camera, ExternalLink, Music, Sparkles, UserCheck } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { lookupMusicMetadata } from '@/application/music-metadata';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useResponsive } from '@/application/use-responsive';
import { CareerPicker } from '@/components/career-picker';
import { useAvatarUpload } from '@/components/profile/use-avatar-upload';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';
import {
  Avatar,
  Button,
  Card,
  ChoiceChip,
  Field,
  PressableScale,
  SegmentedControl,
  SheetHeader,
  Txt,
} from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import { UTSV_CAREERS, type UtsvCareer } from '@/domain/academic-support';
import { isProLegend } from '@/domain/membership';
import {
  AVATAR_FRAMES,
  INTEREST_OPTIONS,
  MOOD_PRESETS,
  PROFILE_BANNERS,
  REACTION_PRESETS,
  SEMESTER_OPTIONS,
  detectMusicPlatform,
  extractMusicUrl,
  formatProfileSong,
  normalizeSocialHandle,
  parseProfileSong,
  type AvatarFrameId,
  type ProfileBannerId,
  type SocialLinks,
} from '@/domain/personalization';
import { normalizeSemester, PROFILE_LIMITS, PRONOUN_OPTIONS } from '@/domain/student';

type EditTab = 'basic' | 'academic' | 'style' | 'social';

export default function EditProfileScreen() {
  const { student, updateProfile } = useSession();
  const { t } = useLang();
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, shellStyle } = useResponsive();
  const kb = useAndroidKeyboardPadding(insets.bottom, { isModal: true });
  const scrollRef = useRef<ScrollView>(null);
  const canUseGif = isProLegend(student);
  const { uploading: avatarBusy, openPicker: handleChangePhoto } = useAvatarUpload({
    uid: student?.uid ?? '',
    previousPhotoUrl: student?.photoUrl,
    allowAnimatedGif: canUseGif,
    successMessage: 'Foto actualizada en tu perfil',
  });

  const initialParsedSong = useMemo(() => parseProfileSong(student?.profileSong), [student?.profileSong]);

  const [tab, setTab] = useState<EditTab>('basic');
  const [name, setName] = useState(student?.name ?? '');
  const [bio, setBio] = useState(student?.bio ?? '');
  const [group, setGroup] = useState(student?.group ?? '');
  const [career, setCareer] = useState<UtsvCareer | undefined>(student?.career);
  const [semester, setSemester] = useState<string | undefined>(normalizeSemester(student?.semester) ?? student?.semester);
  const [pronouns, setPronouns] = useState(student?.pronouns ?? '');
  const [moodStatus, setMoodStatus] = useState(student?.moodStatus ?? '');
  const [songUrlInput, setSongUrlInput] = useState(initialParsedSong?.url ?? '');
  const [songTitle, setSongTitle] = useState(initialParsedSong?.title ?? '');
  const [songArtist, setSongArtist] = useState(initialParsedSong?.artist ?? '');
  const [songLoading, setSongLoading] = useState(false);
  const [avatarFrame, setAvatarFrame] = useState<AvatarFrameId>(student?.avatarFrame ?? 'default');
  const [bannerTheme, setBannerTheme] = useState<ProfileBannerId>(student?.bannerTheme ?? 'none');
  const [favoriteReaction, setFavoriteReaction] = useState(student?.favoriteReaction ?? '🔥');
  const [interests, setInterests] = useState<string[]>(student?.interests ?? []);
  const [instagram, setInstagram] = useState(student?.socialLinks?.instagram ?? '');
  const [tiktok, setTiktok] = useState(student?.socialLinks?.tiktok ?? '');
  const [xHandle, setXHandle] = useState(student?.socialLinks?.x ?? '');
  const [saving, setSaving] = useState(false);

  const bannerList = useMemo(() => Object.values(PROFILE_BANNERS), []);
  const frameList = useMemo(() => Object.values(AVATAR_FRAMES), []);

  const selectedCareerObj = career ? UTSV_CAREERS[career] : undefined;
  const previewBanner = PROFILE_BANNERS[bannerTheme] ?? PROFILE_BANNERS.none;
  const detectedMusicUrl = useMemo(() => extractMusicUrl(songUrlInput), [songUrlInput]);
  const detectedPlatform = useMemo(
    () => (detectedMusicUrl ? detectMusicPlatform(detectedMusicUrl) : null),
    [detectedMusicUrl],
  );
  const lastFetchedUrlRef = useRef<string>(initialParsedSong?.url ?? '');

  useEffect(() => {
    if (!detectedMusicUrl) return;
    if (lastFetchedUrlRef.current === detectedMusicUrl) return;
    lastFetchedUrlRef.current = detectedMusicUrl;
    let active = true;
    setSongLoading(true);
    void lookupMusicMetadata(detectedMusicUrl)
      .then((meta) => {
        if (!active || !meta) return;
        if (meta.cleanUrl && meta.cleanUrl !== songUrlInput.trim()) {
          setSongUrlInput(meta.cleanUrl);
          lastFetchedUrlRef.current = meta.cleanUrl;
        }
        if (meta.title) setSongTitle(meta.title);
        if (meta.artist) setSongArtist(meta.artist);
      })
      .finally(() => {
        if (active) setSongLoading(false);
      });
    return () => {
      active = false;
    };
  }, [detectedMusicUrl, songUrlInput]);

  if (!student) return null;

  const toggleInterest = (item: string) => {
    setInterests((prev) => {
      if (prev.includes(item)) return prev.filter((i) => i !== item);
      if (prev.length >= PROFILE_LIMITS.maxInterests) {
        toast.info(`Máximo ${PROFILE_LIMITS.maxInterests} intereses`);
        return prev;
      }
      return [...prev, item];
    });
  };

  const handleSave = async () => {
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setTab('basic');
      toast.error('Tu nombre debe tener al menos 2 caracteres');
      return;
    }

    const socialLinks: SocialLinks = {};
    const ig = normalizeSocialHandle(instagram);
    const tt = normalizeSocialHandle(tiktok);
    const tw = normalizeSocialHandle(xHandle);
    if (ig) socialLinks.instagram = ig;
    if (tt) socialLinks.tiktok = tt;
    if (tw) socialLinks.x = tw;

    const cleanSong = formatProfileSong(
      {
        title: songTitle,
        artist: songArtist,
        url: detectedMusicUrl ?? (songUrlInput.trim() || undefined),
      },
      PROFILE_LIMITS.profileSong,
    );
    if (cleanSong.length > PROFILE_LIMITS.profileSong) {
      setTab('social');
      toast.error(`El enlace o canción no puede superar ${PROFILE_LIMITS.profileSong} caracteres`);
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: cleanName,
        bio: bio.trim(),
        group: group.trim() || undefined,
        career,
        semester,
        pronouns: pronouns.trim() || undefined,
        moodStatus: moodStatus.trim() || undefined,
        profileSong: cleanSong || undefined,
        avatarFrame,
        bannerTheme,
        favoriteReaction,
        interests,
        socialLinks,
      });
      toast.success('Perfil actualizado');
      router.back();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  const previewGradColors =
    previewBanner.id === 'none'
      ? ([c.fill, c.card] as const)
      : ([...previewBanner.colors] as [string, string, ...string[]]);

  return (
    <View onLayout={kb.onLayout} style={[styles.screen, { backgroundColor: c.background }]}>
      <KeyboardAvoidingView
        style={[styles.screen, { paddingBottom: kb.paddingBottom }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: Platform.OS === 'android' ? insets.top : 0 }}>
        <SheetHeader
          title="Editar perfil"
          onClose={() => router.back()}
          closeLabel={t.common.close}
          right={
            <PressableScale onPress={() => void handleSave()} disabled={saving}>
              <Txt variant="headline" color={c.accentText} style={{ opacity: saving ? 0.5 : 1 }}>
                {saving ? 'Guardando...' : 'Listo'}
              </Txt>
            </PressableScale>
          }
        />
      </View>

      <View style={[styles.tabsWrap, shellStyle(860), { paddingHorizontal: horizontalPadding }]}>
        <SegmentedControl<EditTab>
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Básico', value: 'basic' },
            { label: 'Académico', value: 'academic' },
            { label: 'Estilo', value: 'style' },
            { label: 'Redes', value: 'social' },
          ]}
        />
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.scroll,
          shellStyle(860),
          { paddingHorizontal: horizontalPadding, paddingBottom: space.xxxl + insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {tab === 'basic' && (
          <View style={styles.section}>
            <Card style={styles.avatarCard}>
              <PressableScale onPress={() => void handleChangePhoto()} disabled={avatarBusy} style={styles.avatarRow}>
                <Avatar name={name || student.name} uri={student.photoUrl} size={64} frame={avatarFrame} ring />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="headline">Foto de perfil</Txt>
                  <Txt variant="footnote" color={c.secondary}>
                    {avatarBusy
                      ? 'Actualizando en campus...'
                      : canUseGif
                        ? 'Toca para subir foto cuadrada o GIF animado (Pro)'
                        : 'Toca para subir una nueva foto cuadrada'}
                  </Txt>
                </View>
                <View style={[styles.iconPill, { backgroundColor: c.fill }]}>
                  <Camera size={18} color={c.label} />
                </View>
              </PressableScale>
            </Card>

            <Field
              label="Nombre completo"
              value={name}
              onChangeText={setName}
              maxLength={PROFILE_LIMITS.name}
              placeholder="Ej. Sofía Méndez"
            />

            <Field
              label="Biografía"
              value={bio}
              onChangeText={setBio}
              maxLength={PROFILE_LIMITS.bio}
              multiline
              placeholder="Cuenta brevemente qué estudias, qué buscas o qué haces..."
            />

            <View style={styles.fieldGroup}>
              <Field
                label="Estado / Mood actual"
                value={moodStatus}
                onChangeText={setMoodStatus}
                maxLength={PROFILE_LIMITS.moodStatus}
                placeholder="Ej. En biblioteca, Modo exámenes..."
              />
              <View style={styles.chipWrap}>
                {MOOD_PRESETS.map((preset) => {
                  const selected = moodStatus.trim().toLowerCase() === preset.toLowerCase();
                  return (
                    <ChoiceChip
                      key={preset}
                      label={preset}
                      selected={selected}
                      onPress={() => setMoodStatus(selected ? '' : preset)}
                    />
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {tab === 'academic' && (
          <View style={styles.section}>
            <CareerPicker value={career} onChange={setCareer} />

            <View style={styles.fieldGroup}>
              <Txt variant="footnote" color={c.secondary} style={styles.label}>
                CUATRIMESTRE / SEMESTRE
              </Txt>
              <View style={styles.chipWrap}>
                {SEMESTER_OPTIONS.map((sem) => (
                  <ChoiceChip
                    key={sem}
                    label={sem}
                    selected={semester === sem}
                    onPress={() => setSemester(semester === sem ? undefined : sem)}
                  />
                ))}
              </View>
            </View>

            <Field
              label="Grupo o salón"
              value={group}
              onChangeText={setGroup}
              maxLength={PROFILE_LIMITS.group}
              placeholder="Ej. 5A, 8B"
              autoCapitalize="characters"
            />

            <View style={styles.fieldGroup}>
              <Txt variant="footnote" color={c.secondary} style={styles.label}>
                PRONOMBRES (OPCIONAL E INCLUSIVO)
              </Txt>
              <View style={styles.chipWrap}>
                {PRONOUN_OPTIONS.map((opt) => (
                  <ChoiceChip
                    key={opt}
                    label={opt}
                    selected={pronouns === opt}
                    onPress={() => setPronouns(pronouns === opt ? '' : opt)}
                  />
                ))}
              </View>
              <Txt variant="caption" color={c.tertiary}>
                Totalmente voluntario. Flashly no solicita datos de sexo biológico.
              </Txt>
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Txt variant="footnote" color={c.secondary}>
                  INTERESES
                </Txt>
                <Txt variant="caption" color={c.tertiary}>
                  {interests.length}/{PROFILE_LIMITS.maxInterests}
                </Txt>
              </View>
              <View style={styles.chipWrap}>
                {INTEREST_OPTIONS.map((item) => (
                  <ChoiceChip
                    key={item}
                    label={item}
                    selected={interests.includes(item)}
                    onPress={() => toggleInterest(item)}
                  />
                ))}
              </View>
            </View>
          </View>
        )}

        {tab === 'style' && (
          <View style={styles.section}>
            <Card style={styles.previewCard} padded={false}>
              <LinearGradient
                colors={previewGradColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.previewBanner}
              />
              <View style={styles.previewBody}>
                <View style={styles.previewAvatarWrap}>
                  <Avatar name={name || student.name} uri={student.photoUrl} size={74} frame={avatarFrame} ring />
                </View>
                <Txt variant="headline" numberOfLines={1}>
                  {name.trim() || student.name}
                </Txt>
                <Txt variant="caption" color={c.secondary} numberOfLines={1}>
                  {selectedCareerObj?.shortName || group || 'Campus'}
                  {semester ? ` · ${semester}` : ''}
                </Txt>
              </View>
            </Card>

            <View style={styles.fieldGroup}>
              <Txt variant="footnote" color={c.secondary} style={styles.label}>
                ENCABEZADO DEL PERFIL
              </Txt>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalRow}>
                {bannerList.map((banner) => {
                  const active = bannerTheme === banner.id;
                  const swatchColors =
                    banner.id === 'none'
                      ? ([c.fill, c.card] as const)
                      : ([...banner.colors] as [string, string, ...string[]]);
                  return (
                    <PressableScale
                      key={banner.id}
                      onPress={() => setBannerTheme(banner.id)}
                      style={[
                        styles.bannerChoice,
                        {
                          borderColor: active ? c.tint : c.separator,
                          backgroundColor: c.card,
                        },
                      ]}>
                      <LinearGradient
                        colors={swatchColors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.bannerSwatch}
                      />
                      <Txt
                        variant="caption"
                        color={active ? c.accentText : c.secondary}
                        style={{ fontWeight: active ? '700' : '500' }}>
                        {banner.name}
                      </Txt>
                    </PressableScale>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.fieldGroup}>
              <Txt variant="footnote" color={c.secondary} style={styles.label}>
                MARCO DEL AVATAR
              </Txt>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalRow}>
                {frameList.map((frame) => {
                  const active = avatarFrame === frame.id;
                  return (
                    <PressableScale
                      key={frame.id}
                      onPress={() => setAvatarFrame(frame.id)}
                      style={[
                        styles.frameChoice,
                        {
                          backgroundColor: active ? c.tintFill : c.card,
                          borderColor: active ? c.tint : c.separator,
                        },
                      ]}>
                      <Avatar name={name || student.name} uri={student.photoUrl} size={44} frame={frame.id} ring />
                      <Txt
                        variant="caption"
                        color={active ? c.accentText : c.secondary}
                        style={{ fontWeight: active ? '700' : '500' }}
                        numberOfLines={1}>
                        {frame.name}
                      </Txt>
                    </PressableScale>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.fieldGroup}>
              <Txt variant="footnote" color={c.secondary} style={styles.label}>
                REACCIÓN FAVORITA
              </Txt>
              <View style={styles.chipWrap}>
                {REACTION_PRESETS.map((r) => (
                  <ChoiceChip
                    key={r}
                    label={r}
                    selected={favoriteReaction === r}
                    onPress={() => setFavoriteReaction(r)}
                  />
                ))}
              </View>
            </View>
          </View>
        )}

        {tab === 'social' && (
          <View style={styles.section}>
            <Card style={[styles.hintCard, { backgroundColor: c.card }]}>
              <View style={styles.hintHeader}>
                <Sparkles size={16} color={c.tint} />
                <Txt variant="subhead" style={{ fontWeight: '700' }}>
                  Conecta con tu campus
                </Txt>
              </View>
              <Txt variant="footnote" color={c.secondary}>
                Tus redes y tu canción favorita aparecerán como accesos directos en tu tarjeta de perfil para que otros compañeros te sigan o escuchen tu vibra.
              </Txt>
            </Card>

            <View style={styles.fieldGroup}>
              <Field
                label="Enlace directo (Spotify, YouTube Music, Apple Music...)"
                value={songUrlInput}
                onChangeText={setSongUrlInput}
                maxLength={PROFILE_LIMITS.profileSong}
                placeholder="https://music.youtube.com/..., https://music.apple.com/... o Spotify"
                autoCapitalize="none"
                autoCorrect={false}
                right={<Music size={18} color={detectedPlatform ? detectedPlatform.color : c.tertiary} />}
                hint={
                  songLoading
                    ? 'Obteniendo nombre de la canción y artista...'
                    : 'Pega un enlace de YouTube Music, Apple Music, Spotify, SoundCloud o Deezer.'
                }
              />
              <Field
                label="Nombre de la canción"
                value={songTitle}
                onChangeText={setSongTitle}
                maxLength={60}
                placeholder="Ej. Blinding Lights"
              />
              <Field
                label="Artista"
                value={songArtist}
                onChangeText={setSongArtist}
                maxLength={50}
                placeholder="Ej. The Weeknd"
              />
              {detectedMusicUrl || songTitle.trim() ? (
                <PressableScale
                  onPress={() => (detectedMusicUrl ? void Linking.openURL(detectedMusicUrl) : undefined)}
                  disabled={!detectedMusicUrl}
                  style={[styles.linkPreview, { backgroundColor: c.fill, borderColor: c.separator }]}>
                  <Music size={15} color={detectedPlatform?.color ?? c.tint} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="footnote" color={c.label} style={{ fontWeight: '600' }} numberOfLines={1}>
                      {songTitle.trim()
                        ? songArtist.trim()
                          ? `${songTitle.trim()} · ${songArtist.trim()}`
                          : songTitle.trim()
                        : `Enlace de ${detectedPlatform?.name ?? 'música'}`}
                    </Txt>
                    {detectedMusicUrl ? (
                      <Txt variant="caption" color={c.secondary} numberOfLines={1}>
                        {detectedPlatform?.name ?? 'Enlace directo'} · Toca para abrir
                      </Txt>
                    ) : null}
                  </View>
                  {detectedMusicUrl ? <ExternalLink size={14} color={c.secondary} /> : null}
                </PressableScale>
              ) : null}
            </View>

            <Field
              label="Instagram"
              value={instagram}
              onChangeText={setInstagram}
              maxLength={PROFILE_LIMITS.socialHandle}
              placeholder="@usuario o instagram.com/usuario"
              autoCapitalize="none"
              autoCorrect={false}
              right={<UserCheck size={16} color={instagram.trim() ? c.tint : c.tertiary} />}
            />

            <Field
              label="TikTok"
              value={tiktok}
              onChangeText={setTiktok}
              maxLength={PROFILE_LIMITS.socialHandle}
              placeholder="@usuario o tiktok.com/@usuario"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Field
              label="X (Twitter)"
              value={xHandle}
              onChangeText={setXHandle}
              maxLength={PROFILE_LIMITS.socialHandle}
              placeholder="@usuario o x.com/usuario"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        )}

        <View style={styles.saveWrap}>
          <Button
            title="Guardar perfil"
            variant="flash"
            loading={saving}
            loadingLabel="Guardando cambios..."
            onPress={() => void handleSave()}
          />
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabsWrap: { paddingHorizontal: space.xl, paddingBottom: space.md },
  scroll: { paddingHorizontal: space.xl, gap: space.lg },
  section: { gap: space.lg },
  avatarCard: { padding: space.md },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  iconPill: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldGroup: { gap: space.xs },
  label: { marginLeft: 4, letterSpacing: 0.4, fontWeight: '600' },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 4 },
  helperText: { marginLeft: 4, marginTop: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  previewCard: { overflow: 'hidden' },
  previewBanner: { height: 74, width: '100%' },
  previewBody: { alignItems: 'center', paddingBottom: space.lg, paddingHorizontal: space.lg, gap: 2 },
  previewAvatarWrap: { marginTop: -36, marginBottom: space.xs },
  horizontalRow: { gap: space.sm, paddingVertical: 4 },
  bannerChoice: {
    width: 88,
    padding: 6,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 6,
  },
  bannerSwatch: { width: '100%', height: 34, borderRadius: radius.sm },
  frameChoice: {
    width: 82,
    paddingVertical: space.sm,
    paddingHorizontal: space.xs,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 6,
  },
  hintCard: { padding: space.md, gap: 6 },
  hintHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: 4,
  },
  saveWrap: { marginTop: space.md },
});
