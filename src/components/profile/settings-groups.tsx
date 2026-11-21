import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  Ban, Bell, Check, Compass, Crown, Download, EyeOff, Languages, LayoutGrid, LogOut, MessageSquare,
  Moon, Palette, Shield, ShieldCheck, Sparkles, Square, Trash2, Type, Users,
} from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Linking, Platform, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';

import { actionSheet } from '@/application/action-sheet-store';
import { useDirectory } from '@/application/directory-store';
import { ACCENT_KEYS, usePreferences, type ThemeChoice } from '@/application/preferences-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useTour } from '@/application/tour-store';
import { useLang } from '@/application/use-lang';
import { useReminders } from '@/application/use-reminders';
import { getCardSurfaceStyle, getChatBubbleTheme } from '@/components/appearance/surface-styles';
import { SecurityTrustCard } from '@/components/security-trust-card';
import { preloadExtraFonts } from '@/constants/fonts';
import type { Lang } from '@/constants/strings';
import { ACCENTS, brand, gradientStory, radius, space, system, usePalette } from '@/constants/theme';
import { services } from '@/infrastructure/container';
import {
  BUBBLE_SHAPES,
  CARD_STYLES,
  CHAT_BUBBLE_STYLES,
  FONT_STYLE_KEYS,
  FONT_STYLES,
  STORY_RINGS,
  type BubbleShapeId,
  type CardStyleId,
  type ChatBubbleStyleId,
  type FontStyleId,
  type StoryRingId,
} from '@/domain/personalization';
import { buildSafeStudentExport } from '@/domain/url-security';

import { Avatar, Group, PressableScale, Row, SegmentedControl, Txt } from '../ui';

/** Fila con un control segmentado debajo del título (Tema, Idioma). */
const ChoiceRow = ({ icon, iconColor, title, children }: { icon: React.ReactNode; iconColor: string; title: string; children: React.ReactNode }) => (
  <View style={styles.choiceRow}>
    <View style={styles.choiceTitle}>
      <View style={[styles.rowIcon, { backgroundColor: iconColor }]}>{icon}</View>
      <Txt>{title}</Txt>
    </View>
    {children}
  </View>
);

export const AppearanceGroup = () => {
  const c = usePalette();
  const { t } = useLang();
  const theme = usePreferences((s) => s.theme);
  const lang = usePreferences((s) => s.lang);
  const largeText = usePreferences((s) => s.largeText);
  const reduceMotion = usePreferences((s) => s.reduceMotion);
  const accent = usePreferences((s) => s.accent);
  const chatBubbleStyle = usePreferences((s) => s.chatBubbleStyle);
  const bubbleShape = usePreferences((s) => s.bubbleShape);
  const storyRing = usePreferences((s) => s.storyRing);
  const cardStyle = usePreferences((s) => s.cardStyle);
  const fontStyle = usePreferences((s) => s.fontStyle);
  const { setTheme, setLang, setLargeText, setReduceMotion, setAccent, setChatBubbleStyle, setBubbleShape, setStoryRing, setCardStyle, setFontStyle } =
    usePreferences.getState();

  useEffect(() => {
    void preloadExtraFonts(() => usePreferences.getState().bumpFontsReady());
  }, []);

  const student = useSession((s) => s.student);
  const shape = BUBBLE_SHAPES[bubbleShape] ?? BUBBLE_SHAPES.soft;
  const activeFont = FONT_STYLES[fontStyle] ?? FONT_STYLES.inter;
  const accentSwatch = ACCENTS[accent].swatch;
  const bubbleTheme = getChatBubbleTheme(chatBubbleStyle, accentSwatch, c);
  const previewCardSurface = getCardSurfaceStyle(cardStyle, c);

  return (
    <>
      <View style={[{ gap: 6 }]}>
        <Txt variant="footnote" color={c.secondary} style={{ marginHorizontal: space.lg }}>
          VISTA PREVIA EN VIVO
        </Txt>
        <View
          style={[
            {
              borderRadius: radius.lg,
              borderCurve: 'continuous',
              padding: space.md,
              gap: space.md,
            },
            previewCardSurface,
          ]}>
          {/* Fila superior: Aro de historia + etiqueta de tarjeta */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              {storyRing === 'rainbow' ? (
                <LinearGradient
                  colors={[...gradientStory]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 46, height: 46, borderRadius: 23, padding: 2.5, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: '100%', height: '100%', borderRadius: 20, backgroundColor: c.background, padding: 1.5, alignItems: 'center', justifyContent: 'center' }}>
                    <Avatar name={student?.name ?? 'Flashly'} uri={student?.photoUrl} size={36} />
                  </View>
                </LinearGradient>
              ) : (
                <View
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 23,
                    padding: 2,
                    borderWidth: 2,
                    borderColor: storyRing === 'mono' ? c.label : accentSwatch,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Avatar name={student?.name ?? 'Flashly'} uri={student?.photoUrl} size={36} />
                </View>
              )}
              <View>
                <Txt variant="subhead" style={{ fontWeight: '700' }}>
                  {student?.name?.split(' ')[0] ?? 'Tu perfil'}
                </Txt>
                <Txt variant="caption" color={c.secondary}>
                  Aro: {STORY_RINGS[storyRing].name} · Letra: {activeFont.name}
                </Txt>
              </View>
            </View>
          </View>

          {/* Burbujas de ejemplo */}
          <View style={{ gap: 6 }}>
            <View
              style={{
                alignSelf: 'flex-start',
                backgroundColor: c.fill,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: shape.radius,
                borderBottomLeftRadius: shape.small,
              }}>
              <Txt variant="footnote">¿Listo para el proyecto de hoy?</Txt>
            </View>
            <View style={{ alignSelf: 'flex-end' }}>
              {bubbleTheme.gradientColors ? (
                <LinearGradient
                  colors={[...bubbleTheme.gradientColors]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: shape.radius,
                    borderBottomRightRadius: shape.small,
                  }}>
                  <Txt variant="footnote" color="#FFFFFF" style={{ fontWeight: '600' }}>
                    ¡Sí, ya voy para el edificio!
                  </Txt>
                </LinearGradient>
              ) : (
                <View
                  style={[
                    {
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: shape.radius,
                      borderBottomRightRadius: shape.small,
                    },
                    bubbleTheme.bubbleStyle,
                  ]}>
                  <Txt variant="footnote" color={bubbleTheme.textColor} style={{ fontWeight: '600' }}>
                    ¡Sí, ya voy para el edificio!
                  </Txt>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>

      <Group title={t.profile.appearance}>
      <ChoiceRow icon={<Moon size={18} color="#FFFFFF" />} iconColor={system.indigo} title={t.profile.theme}>
        <SegmentedControl<ThemeChoice>
          options={[
            { value: 'system', label: t.profile.themeSystem },
            { value: 'light', label: t.profile.themeLight },
            { value: 'dark', label: t.profile.themeDark },
          ]}
          value={theme}
          onChange={setTheme}
        />
      </ChoiceRow>
      <ChoiceRow icon={<Palette size={18} color="#FFFFFF" />} iconColor={system.teal} title={`Color de acento · ${ACCENTS[accent]?.name ?? ''}`}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.accentScroll}>
          {ACCENT_KEYS.map((key) => {
            const item = ACCENTS[key];
            const isSelected = accent === key;
            const checkColor = key === 'mono' && c.scheme === 'dark' ? '#FFFFFF' : key === 'mono' ? '#FFFFFF' : '#000000';
            return (
              <PressableScale
                key={key}
                onPress={() => setAccent(key)}
                haptic="medium"
                style={[
                  styles.accentSwatch,
                  { backgroundColor: item.swatch },
                  isSelected && styles.accentSwatchSelected,
                ]}
                accessibilityLabel={item.name}>
                {isSelected ? <Check size={16} color={checkColor} strokeWidth={3} /> : null}
              </PressableScale>
            );
          })}
        </ScrollView>
      </ChoiceRow>
      <ChoiceRow icon={<Type size={18} color="#FFFFFF" />} iconColor={system.indigo} title={`Tipografía · ${activeFont.name}`}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fontScroll}>
          {FONT_STYLE_KEYS.map((key: FontStyleId) => {
            const item = FONT_STYLES[key];
            const isSelected = fontStyle === key;
            return (
              <PressableScale
                key={key}
                onPress={() => setFontStyle(key)}
                haptic="selection"
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${item.name}: ${item.vibe}`}
                style={[
                  styles.fontCard,
                  {
                    backgroundColor: isSelected ? c.accentFill : c.fill,
                    borderColor: isSelected ? c.accentBorder : c.separator,
                  },
                ]}>
                <Txt
                  variant="title3"
                  style={{
                    fontFamily: item.faces.bold,
                    color: isSelected ? c.accentText : c.label,
                    fontSize: 19,
                    lineHeight: 24,
                  }}>
                  Aa
                </Txt>
                <Txt
                  variant="caption"
                  numberOfLines={1}
                  style={{
                    fontFamily: item.faces.semibold,
                    color: isSelected ? c.accentText : c.label,
                  }}>
                  {item.name}
                </Txt>
                <Txt
                  variant="caption"
                  numberOfLines={1}
                  style={{
                    fontFamily: item.faces.regular,
                    color: c.secondary,
                    fontSize: 10,
                    lineHeight: 13,
                  }}>
                  {item.vibe}
                </Txt>
              </PressableScale>
            );
          })}
        </ScrollView>
      </ChoiceRow>
      <ChoiceRow icon={<MessageSquare size={18} color="#FFFFFF" />} iconColor={system.pink} title="Burbujas de chat">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillScroll}>
          {(Object.keys(CHAT_BUBBLE_STYLES) as ChatBubbleStyleId[]).map((key) => {
            const item = CHAT_BUBBLE_STYLES[key];
            const isSelected = chatBubbleStyle === key;
            const grad = getChatBubbleTheme(key, accentSwatch, c).gradientColors;
            return (
              <PressableScale
                key={key}
                onPress={() => setChatBubbleStyle(key)}
                style={[
                  styles.bubbleOption,
                  {
                    backgroundColor: isSelected ? c.accentFill : c.fill,
                    borderColor: isSelected ? c.accentBorder : c.separator,
                  },
                ]}>
                {grad ? (
                  <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bubblePreviewDot} />
                ) : (
                  <View
                    style={[
                      styles.bubblePreviewDot,
                      {
                        backgroundColor:
                          key === 'neon'
                            ? c.accentFill
                            : key === 'minimal' || key === 'outline'
                              ? 'transparent'
                              : ACCENTS[accent]?.swatch ?? brand.violet,
                        borderWidth: key === 'neon' || key === 'outline' ? 1.5 : 0,
                        borderColor: key === 'neon' ? c.accentBorder : c.label,
                      },
                    ]}
                  />
                )}
                <Txt variant="caption" style={{ color: isSelected ? c.accentText : c.label, fontWeight: isSelected ? '700' : '500' }}>
                  {item.name}
                </Txt>
              </PressableScale>
            );
          })}
        </ScrollView>
      </ChoiceRow>
      <ChoiceRow icon={<Square size={18} color="#FFFFFF" />} iconColor={system.purple} title="Forma de burbujas">
        <SegmentedControl<BubbleShapeId>
          options={(Object.keys(BUBBLE_SHAPES) as BubbleShapeId[]).map((k) => ({ value: k, label: BUBBLE_SHAPES[k].name }))}
          value={bubbleShape}
          onChange={setBubbleShape}
        />
      </ChoiceRow>
      <ChoiceRow icon={<Sparkles size={18} color="#FFFFFF" />} iconColor={system.yellow} title="Aro de historias">
        <SegmentedControl<StoryRingId>
          options={(Object.keys(STORY_RINGS) as StoryRingId[]).map((k) => ({ value: k, label: STORY_RINGS[k].name }))}
          value={storyRing}
          onChange={setStoryRing}
        />
      </ChoiceRow>
      <ChoiceRow icon={<LayoutGrid size={18} color="#FFFFFF" />} iconColor={system.green} title="Tarjetas (Hoy, Descubrir, Personas)">
        <SegmentedControl<CardStyleId>
          options={(Object.keys(CARD_STYLES) as CardStyleId[]).map((k) => ({ value: k, label: CARD_STYLES[k].name }))}
          value={cardStyle}
          onChange={setCardStyle}
        />
      </ChoiceRow>
      <ChoiceRow icon={<Languages size={18} color="#FFFFFF" />} iconColor={system.blue} title={t.profile.language}>
        <SegmentedControl<Lang>
          options={[
            { value: 'es', label: 'Español' },
            { value: 'en', label: 'English' },
          ]}
          value={lang}
          onChange={setLang}
        />
      </ChoiceRow>
      <Row
        icon={<Type size={18} color="#FFFFFF" />}
        iconColor={system.orange}
        title={t.profile.largeText}
        right={<Switch value={largeText} onValueChange={setLargeText} trackColor={{ true: c.accentText }} accessibilityLabel={t.profile.largeText} />}
      />
      <Row
        icon={<Sparkles size={18} color="#FFFFFF" />}
        iconColor={system.gray}
        title="Movimiento reducido"
        subtitle="Suaviza animaciones de rebote en botones y tarjetas"
        right={
          <Switch
            value={reduceMotion}
            onValueChange={setReduceMotion}
            trackColor={{ true: c.accentText }}
            accessibilityLabel="Movimiento reducido"
          />
        }
      />
    </Group>
    </>
  );
};

export const NotificationsGroup = () => {
  const c = usePalette();
  const { t } = useLang();
  const enabled = useReminders((s) => s.enabled);
  const notificationPrefs = usePreferences((s) => s.notificationPrefs);
  const setNotificationPref = usePreferences((s) => s.setNotificationPref);

  const toggle = async (value: boolean) => {
    const ok = await useReminders.getState().setEnabled(value).catch(() => false);
    if (ok) return;
    actionSheet.confirm({
      title: t.profile.permissionTitle,
      message: t.profile.permissionBody,
      confirmLabel: t.common.openSettings,
      cancelLabel: t.common.cancel,
      destructive: false,
      onConfirm: () => {
        void Linking.openSettings().catch(() => undefined);
      },
    });
  };

  return (
    <Group title={t.profile.notifications} footer="Elige qué canales te notifican y si deseas ocultar el texto en banners para mayor privacidad.">
      <Row
        icon={<Bell size={18} color="#FFFFFF" />}
        iconColor={system.red}
        title={t.profile.dailyReminder}
        right={<Switch value={enabled} onValueChange={toggle} trackColor={{ true: c.accentText }} accessibilityLabel={t.profile.dailyReminder} />}
      />
      <Row
        icon={<MessageSquare size={18} color="#FFFFFF" />}
        iconColor={system.blue}
        title="Mensajes directos"
        right={
          <Switch
            value={notificationPrefs.dms}
            onValueChange={(v) => setNotificationPref('dms', v)}
            trackColor={{ true: c.accentText }}
            accessibilityLabel="Alertas de mensajes directos"
          />
        }
      />
      <Row
        icon={<Users size={18} color="#FFFFFF" />}
        iconColor={system.teal}
        title="Chat Global del campus"
        right={
          <Switch
            value={notificationPrefs.campusChat}
            onValueChange={(v) => setNotificationPref('campusChat', v)}
            trackColor={{ true: c.accentText }}
            accessibilityLabel="Alertas del Chat Global"
          />
        }
      />
      <Row
        icon={<Sparkles size={18} color="#FFFFFF" />}
        iconColor={system.purple}
        title="Apoyo escolar, avisos y reacciones"
        right={
          <Switch
            value={notificationPrefs.community}
            onValueChange={(v) => setNotificationPref('community', v)}
            trackColor={{ true: c.accentText }}
            accessibilityLabel="Alertas de apoyo escolar y comunidad"
          />
        }
      />
      <Row
        icon={<EyeOff size={18} color="#FFFFFF" />}
        iconColor={system.indigo}
        title="Ocultar vista previa del contenido"
        subtitle="Muestra «Nuevo mensaje» en vez del texto real"
        right={
          <Switch
            value={notificationPrefs.hidePreview}
            onValueChange={(v) => setNotificationPref('hidePreview', v)}
            trackColor={{ true: c.accentText }}
            accessibilityLabel="Ocultar vista previa del contenido"
          />
        }
      />
    </Group>
  );
};

export const AccountGroup = () => {
  const c = usePalette();
  const { t } = useLang();
  const student = useSession((s) => s.student);
  const isAdmin = student?.isAdmin === true;
  const blockedIds = useDirectory((s) => s.blocked);
  const people = useDirectory((s) => s.people);
  const toggleBlock = useDirectory((s) => s.toggleBlock);
  const stealthStories = usePreferences((s) => s.stealthStories);
  const setStealthStories = usePreferences((s) => s.setStealthStories);
  const signOut = useSession((s) => s.signOut);
  const deleteAccount = useSession((s) => s.deleteAccount);

  const confirmSignOut = () =>
    actionSheet.confirm({
      title: t.profile.signOutTitle,
      message: t.profile.signOutBody,
      confirmLabel: t.profile.signOut,
      cancelLabel: t.common.cancel,
      destructive: true,
      onConfirm: () => {
        void signOut().then(() => router.replace('/login'));
      },
    });

  const exportMyData = async () => {
    if (!student) return;
    const payload = buildSafeStudentExport(student);
    const json = JSON.stringify(payload, null, 2);

    if (Platform.OS === 'web' && typeof document !== 'undefined' && typeof URL !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'flashly-utsv-perfil.json';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      toast.success('Copia de tu perfil descargada.');
      return;
    }

    await Share.share({
      title: 'Mi perfil de Flashly',
      message: json,
    }).catch(() => undefined);
  };

  const confirmDeleteAccount = () =>
    actionSheet.confirm({
      title: 'Eliminar mi cuenta',
      message: 'Esta acción eliminará tu perfil, tu foto de perfil, tus datos privados y tu acceso a Flashly de forma permanente.',
      confirmLabel: 'Eliminar definitivamente',
      cancelLabel: t.common.cancel,
      destructive: true,
      onConfirm: () => {
        const avatarUrl = student?.photoUrl;
        void deleteAccount()
          .then(() => {
            if (avatarUrl?.startsWith('https://')) {
              void services.photos.deleteByUrl?.(avatarUrl)?.catch(() => undefined);
            }
            router.replace('/login');
          })
          .catch((err) => toast.error(err instanceof Error ? err.message : 'Intenta cerrar sesión y volver a entrar.'));
      },
    });

  return (
    <>
      <SecurityTrustCard compact />
      {blockedIds.length > 0 && student ? (
        <Group
          title={`Usuarios bloqueados (${blockedIds.length})`}
          footer="Los usuarios bloqueados no pueden enviarte mensajes y sus publicaciones permanecen ocultas.">
          {blockedIds.map((blockedUid) => {
            const match = people.find((p) => p.id === blockedUid);
            const label = match?.name ?? 'Usuario bloqueado';
            return (
              <Row
                key={blockedUid}
                icon={<Ban size={18} color="#FFFFFF" />}
                iconColor={system.red}
                title={label}
                subtitle={match?.group ?? 'Bloqueado'}
                right={
                  <PressableScale
                    onPress={() =>
                      void toggleBlock(student.uid, blockedUid)
                        .then(() => toast.success(`${label} desbloqueado.`))
                        .catch(() => toast.error('No se pudo desbloquear'))
                    }
                    style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: c.fill }}>
                    <Txt variant="caption" color={c.accentText} style={{ fontWeight: '700' }}>
                      Desbloquear
                    </Txt>
                  </PressableScale>
                }
              />
            );
          })}
        </Group>
      ) : null}
      {isAdmin ? (
        <Group title="Flashly Pro Legend · Administrador" footer="Beneficios Pro Legend incluidos: modo incógnito en historias, avatar GIF, adjuntos de hasta 150 MB y protección semanal de racha.">
          <Row
            icon={<EyeOff size={18} color="#FFFFFF" />}
            iconColor={system.purple}
            title="Modo incógnito en historias"
            right={
              <Switch
                value={stealthStories}
                onValueChange={setStealthStories}
                trackColor={{ true: c.accentText }}
                accessibilityLabel="Modo incógnito en historias"
              />
            }
          />
          <Row icon={<Crown size={18} color="#FFFFFF" />} iconColor={system.orange} title="Ver beneficios Pro Legend" onPress={() => router.push('/memberships')} />
          <Row icon={<ShieldCheck size={18} color="#FFFFFF" />} iconColor={system.indigo} title={t.profile.admin} onPress={() => router.push('/admin')} />
        </Group>
      ) : null}
      <Group title={t.profile.account}>
        <Row
          icon={<Compass size={18} color="#FFFFFF" />}
          iconColor={system.teal}
          title={t.tour.replayTitle}
          onPress={() => {
            useTour.getState().replay();
            router.back();
            router.navigate('/(tabs)/today');
          }}
        />
        <Row icon={<Shield size={18} color="#FFFFFF" />} iconColor={system.green} title={t.profile.privacy} onPress={() => router.push('/terms')} />
        <Row icon={<Download size={18} color="#FFFFFF" />} iconColor={system.blue} title="Exportar mi perfil (JSON)" onPress={() => void exportMyData()} />
        <Row icon={<LogOut size={18} color="#FFFFFF" />} iconColor={system.gray} title={t.profile.signOut} destructive onPress={confirmSignOut} />
        <Row icon={<Trash2 size={18} color="#FFFFFF" />} iconColor={system.red} title="Eliminar mi cuenta" destructive onPress={confirmDeleteAccount} />
      </Group>
    </>
  );
};

const styles = StyleSheet.create({
  choiceRow: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.md },
  choiceTitle: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowIcon: { width: 30, height: 30, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  accentScroll: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 6, paddingHorizontal: 4 },
  fontScroll: { flexDirection: 'row', alignItems: 'stretch', gap: space.sm, paddingVertical: 4 },
  fontCard: {
    width: 122,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    gap: 2,
  },
  pillScroll: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: 4 },
  bubbleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  bubblePreviewDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  accentSwatch: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  accentSwatchSelected: {
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.08 }],
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
});
