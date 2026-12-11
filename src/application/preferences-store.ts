import { Appearance, Platform } from 'react-native';
import { create } from 'zustand';

import { loadFontFamily } from '@/constants/fonts';
import type { Lang } from '@/constants/strings';
import {
  ACCESSIBILITY_PRESETS,
  type AccessibilityPresetId,
  type ColorVisionMode,
  type TextScalePreset,
} from '@/domain/accessibility';
import { DEFAULT_NOTIFICATION_PREFS, type NotificationPrefs } from '@/domain/notification';
import {
  FONT_STYLE_KEYS,
  type BubbleShapeId,
  type CardStyleId,
  type ChatBubbleStyleId,
  type FontStyleId,
  type StoryRingId,
} from '@/domain/personalization';
import { services } from '@/infrastructure/container';

import { PREFERENCES } from './preference-keys';

export { DEFAULT_NOTIFICATION_PREFS, type NotificationPrefs };

export type ThemeChoice = 'system' | 'light' | 'dark';
export type AccentPreset =
  | 'volt' | 'cyan' | 'magenta' | 'emerald' | 'orange' | 'utsv' | 'violet' | 'gold'
  | 'rose' | 'sky' | 'lime' | 'indigo' | 'teal' | 'mono';

export const ACCENT_KEYS: readonly AccentPreset[] = [
  'volt', 'cyan', 'magenta', 'emerald', 'orange', 'utsv', 'violet', 'gold',
  'rose', 'sky', 'lime', 'indigo', 'teal', 'mono',
];
const BUBBLE_KEYS: readonly ChatBubbleStyleId[] = ['classic', 'gradient', 'neon', 'minimal', 'sunset', 'ocean', 'aurora', 'outline'];
const SHAPE_KEYS: readonly BubbleShapeId[] = ['round', 'soft', 'square'];
const RING_KEYS: readonly StoryRingId[] = ['accent', 'rainbow', 'mono'];
const CARD_KEYS: readonly CardStyleId[] = ['filled', 'outline', 'glass'];

type Look = { bubbleShape: BubbleShapeId; storyRing: StoryRingId; cardStyle: CardStyleId };

type PreferencesState = {
  hydrated: boolean;
  theme: ThemeChoice;
  lang: Lang;
  largeText: boolean;
  textScale: TextScalePreset;
  colorVisionMode: ColorVisionMode;
  /** Modo Calma TEA: reduce estímulos visuales, neones y movimiento brusco. */
  calmMode: boolean;
  /** Reduce animaciones de rebote y transiciones físicas para mayor comodidad visual. */
  reduceMotion: boolean;
  /** Muestra botones rápidos para escuchar avisos, momentos y dudas en voz alta. */
  voiceReadAloud: boolean;
  /** Enfatiza descripciones para lectores de pantalla y guías de foco por teclado. */
  screenReaderHints: boolean;
  accent: AccentPreset;
  chatBubbleStyle: ChatBubbleStyleId;
  /** Forma de las burbujas de chat. */
  bubbleShape: BubbleShapeId;
  /** Aro de las historias. */
  storyRing: StoryRingId;
  /** Estilo de tarjetas en Descubrir y Personas. */
  cardStyle: CardStyleId;
  /** Tipografía activa en toda la aplicación. */
  fontStyle: FontStyleId;
  /** Modo incógnito en historias (disponible en Flashly Pro Legend para administradores). */
  stealthStories: boolean;
  /** Preferencias por canal y privacidad de vista previa en alertas. */
  notificationPrefs: NotificationPrefs;
  /** Se incrementa al terminar la carga en segundo plano de las tipografías extra. */
  fontsReadyVersion: number;
};

type PreferencesActions = {
  hydrate: () => Promise<void>;
  setTheme: (theme: ThemeChoice) => void;
  setLang: (lang: Lang) => void;
  setLargeText: (largeText: boolean) => void;
  setTextScale: (textScale: TextScalePreset) => void;
  setColorVisionMode: (mode: ColorVisionMode) => void;
  setCalmMode: (calmMode: boolean) => void;
  setReduceMotion: (reduceMotion: boolean) => void;
  setVoiceReadAloud: (enabled: boolean) => void;
  setScreenReaderHints: (enabled: boolean) => void;
  applyAccessibilityPreset: (presetId: AccessibilityPresetId) => void;
  setAccent: (accent: AccentPreset) => void;
  setChatBubbleStyle: (style: ChatBubbleStyleId) => void;
  setBubbleShape: (shape: BubbleShapeId) => void;
  setStoryRing: (ring: StoryRingId) => void;
  setCardStyle: (style: CardStyleId) => void;
  setFontStyle: (fontStyle: FontStyleId) => void;
  setStealthStories: (stealth: boolean) => void;
  setNotificationPref: <K extends keyof NotificationPrefs>(key: K, value: NotificationPrefs[K]) => void;
  bumpFontsReady: () => void;
};

/** En Android e iOS cambia el tema nativo; en Web/PWA sincroniza colorScheme y el fondo del documento. */
const applyTheme = (theme: ThemeChoice) => {
  try {
    Appearance.setColorScheme?.(theme === 'system' ? 'unspecified' : theme);
  } catch {
    // Plataforma sin soporte nativo: continuamos con el ajuste Web/store.
  }
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    try {
      const systemDark =
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
          : true;
      const isDark = theme === 'dark' || (theme === 'system' && systemDark);
      const bg = isDark ? '#000000' : '#F2F2F7';
      const outerBg = isDark ? '#050507' : '#E5E7EB';
      document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
      document.documentElement.style.backgroundColor = bg;
      if (document.body) document.body.style.backgroundColor = window.innerWidth >= 768 ? outerBg : bg;
      const rootEl = document.getElementById('root');
      if (rootEl) rootEl.style.backgroundColor = bg;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', bg);
    } catch {
      // Ignora si el DOM no está disponible en SSR/tests.
    }
  }
};

const DEFAULT_LOOK: Look = { bubbleShape: 'soft', storyRing: 'accent', cardStyle: 'filled' };

const saveLook = (look: Look) => void services.store.set(PREFERENCES.look, look);

/**
 * Preferencias de visualización en un solo estado global:
 * al cambiar una, todas las pantallas se actualizan al instante y se guarda en el teléfono.
 */
const TEXT_SCALE_KEYS: readonly TextScalePreset[] = ['normal', 'large', 'xlarge'];
const COLOR_VISION_KEYS: readonly ColorVisionMode[] = ['default', 'high_contrast', 'colorblind_safe'];

const syncWebAccessibilityAttrs = (attrs: {
  calmMode?: boolean;
  colorVisionMode?: ColorVisionMode;
  screenReaderHints?: boolean;
}) => {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  try {
    const root = document.documentElement;
    if (attrs.calmMode !== undefined) {
      if (attrs.calmMode) root.setAttribute('data-calm', 'true');
      else root.removeAttribute('data-calm');
    }
    if (attrs.colorVisionMode !== undefined) {
      root.setAttribute('data-vision', attrs.colorVisionMode);
    }
    if (attrs.screenReaderHints !== undefined) {
      if (attrs.screenReaderHints) root.setAttribute('data-focus-rings', 'true');
      else root.removeAttribute('data-focus-rings');
    }
  } catch {
    // Sin DOM en SSR/tests.
  }
};

export const usePreferences = create<PreferencesState & PreferencesActions>()((set, get) => ({
  hydrated: false,
  theme: 'system',
  lang: 'es',
  largeText: false,
  textScale: 'normal',
  colorVisionMode: 'default',
  calmMode: false,
  reduceMotion: false,
  voiceReadAloud: false,
  screenReaderHints: false,
  accent: 'volt',
  chatBubbleStyle: 'classic',
  fontStyle: 'inter',
  stealthStories: true,
  notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
  fontsReadyVersion: 0,
  ...DEFAULT_LOOK,

  hydrate: async () => {
    const [
      savedTheme,
      lang,
      largeText,
      savedTextScale,
      savedColorVision,
      savedCalmMode,
      savedAccent,
      savedBubble,
      savedFontStyle,
      savedLook,
      savedStealth,
      savedNotifPrefs,
      savedReduceMotion,
      savedVoiceReadAloud,
      savedScreenReaderHints,
    ] = await Promise.all([
      services.store.get<ThemeChoice | null>(PREFERENCES.theme, null),
      services.store.get<Lang>(PREFERENCES.lang, 'es'),
      services.store.get<boolean>(PREFERENCES.largeFonts, false),
      services.store.get<TextScalePreset | null>(PREFERENCES.textScale, null),
      services.store.get<ColorVisionMode | null>(PREFERENCES.colorVisionMode, 'default'),
      services.store.get<boolean>(PREFERENCES.calmMode, false),
      services.store.get<AccentPreset | null>(PREFERENCES.accent, 'volt'),
      services.store.get<ChatBubbleStyleId | null>(PREFERENCES.chatBubbleStyle, 'classic'),
      services.store.get<FontStyleId | null>(PREFERENCES.fontStyle, 'inter'),
      services.store.get<Partial<Look> | null>(PREFERENCES.look, null),
      services.store.get<boolean>(PREFERENCES.stealthStories, true),
      services.store.get<Partial<NotificationPrefs> | null>(PREFERENCES.notificationPrefs, null),
      services.store.get<boolean>(PREFERENCES.reduceMotion, false),
      services.store.get<boolean>(PREFERENCES.voiceReadAloud, false),
      services.store.get<boolean>(PREFERENCES.screenReaderHints, false),
    ]);
    // Versiones anteriores guardaban null para "sistema".
    const theme: ThemeChoice = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'system';
    applyTheme(theme);
    const textScale: TextScalePreset =
      savedTextScale && TEXT_SCALE_KEYS.includes(savedTextScale)
        ? savedTextScale
        : largeText === true
          ? 'large'
          : 'normal';
    const colorVisionMode: ColorVisionMode =
      savedColorVision && COLOR_VISION_KEYS.includes(savedColorVision) ? savedColorVision : 'default';
    const calmMode = savedCalmMode === true;
    const screenReaderHints = savedScreenReaderHints === true;
    syncWebAccessibilityAttrs({ calmMode, colorVisionMode, screenReaderHints });

    const accent: AccentPreset = savedAccent && ACCENT_KEYS.includes(savedAccent) ? savedAccent : 'volt';
    const chatBubbleStyle: ChatBubbleStyleId = savedBubble && BUBBLE_KEYS.includes(savedBubble) ? savedBubble : 'classic';
    const fontStyle: FontStyleId = savedFontStyle && FONT_STYLE_KEYS.includes(savedFontStyle) ? savedFontStyle : 'inter';
    const bubbleShape = savedLook?.bubbleShape && SHAPE_KEYS.includes(savedLook.bubbleShape) ? savedLook.bubbleShape : DEFAULT_LOOK.bubbleShape;
    const storyRing = savedLook?.storyRing && RING_KEYS.includes(savedLook.storyRing) ? savedLook.storyRing : DEFAULT_LOOK.storyRing;
    const cardStyle = savedLook?.cardStyle && CARD_KEYS.includes(savedLook.cardStyle) ? savedLook.cardStyle : DEFAULT_LOOK.cardStyle;
    const notificationPrefs: NotificationPrefs = {
      dms: savedNotifPrefs?.dms !== false,
      campusChat: savedNotifPrefs?.campusChat !== false,
      community: savedNotifPrefs?.community !== false,
      hidePreview: savedNotifPrefs?.hidePreview === true,
    };
    set({
      theme,
      lang: lang === 'en' ? 'en' : 'es',
      largeText: textScale !== 'normal',
      textScale,
      colorVisionMode,
      calmMode,
      reduceMotion: savedReduceMotion === true || calmMode,
      voiceReadAloud: savedVoiceReadAloud === true,
      screenReaderHints,
      accent,
      chatBubbleStyle,
      fontStyle,
      bubbleShape,
      storyRing,
      cardStyle,
      stealthStories: savedStealth !== false,
      notificationPrefs,
      hydrated: true,
    });
  },

  setTheme: (theme) => {
    applyTheme(theme);
    set({ theme });
    void services.store.set(PREFERENCES.theme, theme);
  },

  setLang: (lang) => {
    set({ lang });
    void services.store.set(PREFERENCES.lang, lang);
  },

  setLargeText: (largeText) => {
    const textScale: TextScalePreset = largeText ? 'large' : 'normal';
    set({ largeText, textScale });
    void services.store.set(PREFERENCES.largeFonts, largeText);
    void services.store.set(PREFERENCES.textScale, textScale);
  },

  setTextScale: (textScale) => {
    const largeText = textScale !== 'normal';
    set({ textScale, largeText });
    void services.store.set(PREFERENCES.textScale, textScale);
    void services.store.set(PREFERENCES.largeFonts, largeText);
  },

  setColorVisionMode: (colorVisionMode) => {
    syncWebAccessibilityAttrs({ colorVisionMode });
    set({ colorVisionMode });
    void services.store.set(PREFERENCES.colorVisionMode, colorVisionMode);
  },

  setCalmMode: (calmMode) => {
    syncWebAccessibilityAttrs({ calmMode });
    set((state) => ({
      calmMode,
      reduceMotion: calmMode ? true : state.reduceMotion,
    }));
    void services.store.set(PREFERENCES.calmMode, calmMode);
    if (calmMode) {
      void services.store.set(PREFERENCES.reduceMotion, true);
    }
  },

  setReduceMotion: (reduceMotion) => {
    set({ reduceMotion });
    void services.store.set(PREFERENCES.reduceMotion, reduceMotion);
  },

  setVoiceReadAloud: (voiceReadAloud) => {
    set({ voiceReadAloud });
    void services.store.set(PREFERENCES.voiceReadAloud, voiceReadAloud);
  },

  setScreenReaderHints: (screenReaderHints) => {
    syncWebAccessibilityAttrs({ screenReaderHints });
    set({ screenReaderHints });
    void services.store.set(PREFERENCES.screenReaderHints, screenReaderHints);
  },

  applyAccessibilityPreset: (presetId) => {
    const preset = ACCESSIBILITY_PRESETS[presetId];
    if (!preset) return;
    const s = preset.settings;
    const largeText = s.textScale !== 'normal';
    syncWebAccessibilityAttrs({
      calmMode: s.calmMode,
      colorVisionMode: s.colorVisionMode,
      screenReaderHints: s.screenReaderHints,
    });
    set({
      ...s,
      largeText,
    });
    void Promise.all([
      services.store.set(PREFERENCES.textScale, s.textScale),
      services.store.set(PREFERENCES.largeFonts, largeText),
      services.store.set(PREFERENCES.colorVisionMode, s.colorVisionMode),
      services.store.set(PREFERENCES.calmMode, s.calmMode),
      services.store.set(PREFERENCES.reduceMotion, s.reduceMotion),
      services.store.set(PREFERENCES.voiceReadAloud, s.voiceReadAloud),
      services.store.set(PREFERENCES.screenReaderHints, s.screenReaderHints),
    ]);
  },

  setAccent: (accent) => {
    set({ accent });
    void services.store.set(PREFERENCES.accent, accent);
  },

  setChatBubbleStyle: (chatBubbleStyle) => {
    set({ chatBubbleStyle });
    void services.store.set(PREFERENCES.chatBubbleStyle, chatBubbleStyle);
  },

  setBubbleShape: (bubbleShape) => {
    set({ bubbleShape });
    const { storyRing, cardStyle } = get();
    saveLook({ bubbleShape, storyRing, cardStyle });
  },

  setStoryRing: (storyRing) => {
    set({ storyRing });
    const { bubbleShape, cardStyle } = get();
    saveLook({ bubbleShape, storyRing, cardStyle });
  },

  setCardStyle: (cardStyle) => {
    set({ cardStyle });
    const { bubbleShape, storyRing } = get();
    saveLook({ bubbleShape, storyRing, cardStyle });
  },

  setFontStyle: (fontStyle) => {
    set({ fontStyle });
    void services.store.set(PREFERENCES.fontStyle, fontStyle);
    if (fontStyle !== 'inter') {
      void loadFontFamily(fontStyle, () => get().bumpFontsReady());
    }
  },

  setStealthStories: (stealthStories) => {
    set({ stealthStories });
    void services.store.set(PREFERENCES.stealthStories, stealthStories);
  },

  setNotificationPref: (key, value) => {
    const next = { ...get().notificationPrefs, [key]: value };
    set({ notificationPrefs: next });
    void services.store.set(PREFERENCES.notificationPrefs, next);
    void services.auth.saveNotificationPrefs?.(next);
  },

  bumpFontsReady: () => set((state) => ({ fontsReadyVersion: state.fontsReadyVersion + 1 })),
}));
