import * as Font from 'expo-font';

import type { FontStyleId } from '@/domain/personalization';

/** Tipografía base requerida antes de ocultar la pantalla de carga (rutas fuera de node_modules para Cloudflare Pages). */
export const PRIMARY_FONT_ASSETS = {
  Inter_400Regular: require('../../assets/fonts/Inter_400Regular.ttf'),
  Inter_500Medium: require('../../assets/fonts/Inter_500Medium.ttf'),
  Inter_600SemiBold: require('../../assets/fonts/Inter_600SemiBold.ttf'),
  Inter_700Bold: require('../../assets/fonts/Inter_700Bold.ttf'),
  Inter_800ExtraBold: require('../../assets/fonts/Inter_800ExtraBold.ttf'),
};

/** 13 tipografías opcionales agrupadas por familia para cargar bajo demanda sin penalizar el arranque inicial. */
export const EXTRA_FONT_FAMILIES: Record<Exclude<FontStyleId, 'inter'>, Record<string, number>> = {
  plus_jakarta: {
    PlusJakartaSans_400Regular: require('../../assets/fonts/PlusJakartaSans_400Regular.ttf'),
    PlusJakartaSans_500Medium: require('../../assets/fonts/PlusJakartaSans_500Medium.ttf'),
    PlusJakartaSans_600SemiBold: require('../../assets/fonts/PlusJakartaSans_600SemiBold.ttf'),
    PlusJakartaSans_700Bold: require('../../assets/fonts/PlusJakartaSans_700Bold.ttf'),
    PlusJakartaSans_800ExtraBold: require('../../assets/fonts/PlusJakartaSans_800ExtraBold.ttf'),
  },
  poppins: {
    Poppins_400Regular: require('../../assets/fonts/Poppins_400Regular.ttf'),
    Poppins_500Medium: require('../../assets/fonts/Poppins_500Medium.ttf'),
    Poppins_600SemiBold: require('../../assets/fonts/Poppins_600SemiBold.ttf'),
    Poppins_700Bold: require('../../assets/fonts/Poppins_700Bold.ttf'),
    Poppins_800ExtraBold: require('../../assets/fonts/Poppins_800ExtraBold.ttf'),
  },
  montserrat: {
    Montserrat_400Regular: require('../../assets/fonts/Montserrat_400Regular.ttf'),
    Montserrat_500Medium: require('../../assets/fonts/Montserrat_500Medium.ttf'),
    Montserrat_600SemiBold: require('../../assets/fonts/Montserrat_600SemiBold.ttf'),
    Montserrat_700Bold: require('../../assets/fonts/Montserrat_700Bold.ttf'),
    Montserrat_800ExtraBold: require('../../assets/fonts/Montserrat_800ExtraBold.ttf'),
  },
  dm_sans: {
    DMSans_400Regular: require('../../assets/fonts/DMSans_400Regular.ttf'),
    DMSans_500Medium: require('../../assets/fonts/DMSans_500Medium.ttf'),
    DMSans_600SemiBold: require('../../assets/fonts/DMSans_600SemiBold.ttf'),
    DMSans_700Bold: require('../../assets/fonts/DMSans_700Bold.ttf'),
    DMSans_800ExtraBold: require('../../assets/fonts/DMSans_800ExtraBold.ttf'),
  },
  outfit: {
    Outfit_400Regular: require('../../assets/fonts/Outfit_400Regular.ttf'),
    Outfit_500Medium: require('../../assets/fonts/Outfit_500Medium.ttf'),
    Outfit_600SemiBold: require('../../assets/fonts/Outfit_600SemiBold.ttf'),
    Outfit_700Bold: require('../../assets/fonts/Outfit_700Bold.ttf'),
    Outfit_800ExtraBold: require('../../assets/fonts/Outfit_800ExtraBold.ttf'),
  },
  nunito: {
    Nunito_400Regular: require('../../assets/fonts/Nunito_400Regular.ttf'),
    Nunito_500Medium: require('../../assets/fonts/Nunito_500Medium.ttf'),
    Nunito_600SemiBold: require('../../assets/fonts/Nunito_600SemiBold.ttf'),
    Nunito_700Bold: require('../../assets/fonts/Nunito_700Bold.ttf'),
    Nunito_800ExtraBold: require('../../assets/fonts/Nunito_800ExtraBold.ttf'),
  },
  manrope: {
    Manrope_400Regular: require('../../assets/fonts/Manrope_400Regular.ttf'),
    Manrope_500Medium: require('../../assets/fonts/Manrope_500Medium.ttf'),
    Manrope_600SemiBold: require('../../assets/fonts/Manrope_600SemiBold.ttf'),
    Manrope_700Bold: require('../../assets/fonts/Manrope_700Bold.ttf'),
    Manrope_800ExtraBold: require('../../assets/fonts/Manrope_800ExtraBold.ttf'),
  },
  bricolage: {
    BricolageGrotesque_400Regular: require('../../assets/fonts/BricolageGrotesque_400Regular.ttf'),
    BricolageGrotesque_500Medium: require('../../assets/fonts/BricolageGrotesque_500Medium.ttf'),
    BricolageGrotesque_600SemiBold: require('../../assets/fonts/BricolageGrotesque_600SemiBold.ttf'),
    BricolageGrotesque_700Bold: require('../../assets/fonts/BricolageGrotesque_700Bold.ttf'),
    BricolageGrotesque_800ExtraBold: require('../../assets/fonts/BricolageGrotesque_800ExtraBold.ttf'),
  },
  space_grotesk: {
    SpaceGrotesk_400Regular: require('../../assets/fonts/SpaceGrotesk_400Regular.ttf'),
    SpaceGrotesk_500Medium: require('../../assets/fonts/SpaceGrotesk_500Medium.ttf'),
    SpaceGrotesk_600SemiBold: require('../../assets/fonts/SpaceGrotesk_600SemiBold.ttf'),
    SpaceGrotesk_700Bold: require('../../assets/fonts/SpaceGrotesk_700Bold.ttf'),
  },
  rubik: {
    Rubik_400Regular: require('../../assets/fonts/Rubik_400Regular.ttf'),
    Rubik_500Medium: require('../../assets/fonts/Rubik_500Medium.ttf'),
    Rubik_600SemiBold: require('../../assets/fonts/Rubik_600SemiBold.ttf'),
    Rubik_700Bold: require('../../assets/fonts/Rubik_700Bold.ttf'),
    Rubik_800ExtraBold: require('../../assets/fonts/Rubik_800ExtraBold.ttf'),
  },
  playfair: {
    PlayfairDisplay_400Regular: require('../../assets/fonts/PlayfairDisplay_400Regular.ttf'),
    PlayfairDisplay_500Medium: require('../../assets/fonts/PlayfairDisplay_500Medium.ttf'),
    PlayfairDisplay_600SemiBold: require('../../assets/fonts/PlayfairDisplay_600SemiBold.ttf'),
    PlayfairDisplay_700Bold: require('../../assets/fonts/PlayfairDisplay_700Bold.ttf'),
    PlayfairDisplay_800ExtraBold: require('../../assets/fonts/PlayfairDisplay_800ExtraBold.ttf'),
  },
  lora: {
    Lora_400Regular: require('../../assets/fonts/Lora_400Regular.ttf'),
    Lora_500Medium: require('../../assets/fonts/Lora_500Medium.ttf'),
    Lora_600SemiBold: require('../../assets/fonts/Lora_600SemiBold.ttf'),
    Lora_700Bold: require('../../assets/fonts/Lora_700Bold.ttf'),
  },
  space_mono: {
    SpaceMono_400Regular: require('../../assets/fonts/SpaceMono_400Regular.ttf'),
    SpaceMono_700Bold: require('../../assets/fonts/SpaceMono_700Bold.ttf'),
  },
};

export const EXTRA_FONT_ASSETS: Record<string, number> = Object.assign({}, ...Object.values(EXTRA_FONT_FAMILIES));

const familyPromises = new Map<FontStyleId, Promise<void>>();
let extraLoadPromise: Promise<void> | null = null;

/** Carga únicamente la familia tipográfica elegida por el usuario (evita descargar ~10 MB al arranque). */
export const loadFontFamily = (fontStyle: FontStyleId, onDone?: () => void): Promise<void> => {
  if (fontStyle === 'inter') {
    onDone?.();
    return Promise.resolve();
  }
  const existing = familyPromises.get(fontStyle);
  if (existing) return existing;

  const assets = EXTRA_FONT_FAMILIES[fontStyle];
  if (!assets) return Promise.resolve();

  const promise = Font.loadAsync(assets)
    .then(() => {
      onDone?.();
    })
    .catch(() => {
      onDone?.();
    });
  familyPromises.set(fontStyle, promise);
  return promise;
};

/** Precarga todas las fuentes adicionales una sola vez cuando el usuario abre el selector de tipografías. */
export const preloadExtraFonts = (onDone?: () => void): Promise<void> => {
  if (!extraLoadPromise) {
    extraLoadPromise = Font.loadAsync(EXTRA_FONT_ASSETS)
      .then(() => {
        onDone?.();
      })
      .catch(() => {
        onDone?.();
      });
  }
  return extraLoadPromise;
};
