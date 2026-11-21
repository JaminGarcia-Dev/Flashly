import { Appearance, Platform } from 'react-native';
import { create } from 'zustand';

import { loadFontFamily } from '@/constants/fonts';
import type { Lang } from '@/constants/strings';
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
  /** Reduce animaciones de rebote y transiciones físicas para mayor comodidad visual. */
  reduceMotion: boolean;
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
  setReduceMotion: (reduceMotion: boolean) => void;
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
export const usePreferences = create<PreferencesState & PreferencesActions>()((set, get) => ({
  hydrated: false,
  theme: 'system',
  lang: 'es',
  largeText: false,
  reduceMotion: false,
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
      savedAccent,
      savedBubble,
      savedFontStyle,
      savedLook,
      savedStealth,
      savedNotifPrefs,
      savedReduceMotion,
    ] = await Promise.all([
      services.store.get<ThemeChoice | null>(PREFERENCES.theme, null),
      services.store.get<Lang>(PREFERENCES.lang, 'es'),
      services.store.get<boolean>(PREFERENCES.largeFonts, false),
      services.store.get<AccentPreset | null>(PREFERENCES.accent, 'volt'),
      services.store.get<ChatBubbleStyleId | null>(PREFERENCES.chatBubbleStyle, 'classic'),
      services.store.get<FontStyleId | null>(PREFERENCES.fontStyle, 'inter'),
      services.store.get<Partial<Look> | null>(PREFERENCES.look, null),
      services.store.get<boolean>(PREFERENCES.stealthStories, true),
      services.store.get<Partial<NotificationPrefs> | null>(PREFERENCES.notificationPrefs, null),
      services.store.get<boolean>(PREFERENCES.reduceMotion, false),
    ]);
    // Versiones anteriores guardaban null para "sistema".
    const theme: ThemeChoice = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'system';
    applyTheme(theme);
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
      largeText: largeText === true,
      reduceMotion: savedReduceMotion === true,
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
    set({ largeText });
    void services.store.set(PREFERENCES.largeFonts, largeText);
  },

  setReduceMotion: (reduceMotion) => {
    set({ reduceMotion });
    void services.store.set(PREFERENCES.reduceMotion, reduceMotion);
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
