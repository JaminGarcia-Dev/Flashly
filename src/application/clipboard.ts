import { Platform } from 'react-native';

/**
 * Copia texto al portapapeles de forma segura en Web/PWA (iOS Safari, Android Chrome, Desktop).
 * En móvil nativo sin módulo extra retorna `false` sin lanzar error.
 */
export const copyText = async (value: string): Promise<boolean> => {
  const text = value.trim();
  if (!text) return false;
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Continúa al respaldo con textarea temporal (necesario en iOS Safari tras async gap).
  }

  if (typeof document === 'undefined') return false;
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'true');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    area.style.pointerEvents = 'none';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
};
