import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from 'expo-audio';
import { Alert, Linking } from 'react-native';

/**
 * Verifica y solicita permiso de micrófono para notas de voz.
 * Si el usuario ya lo había bloqueado en Android/iOS, ofrece abrir Ajustes directamente.
 */
export async function ensureMicrophonePermission(): Promise<boolean> {
  const current = await getRecordingPermissionsAsync().catch(() => null);
  if (current?.granted) return true;

  const requested = await requestRecordingPermissionsAsync().catch(() => null);
  if (requested?.granted) return true;

  Alert.alert(
    'Permiso necesario',
    'Flashly necesita acceso al micrófono para grabar notas de voz. Actívalo en los ajustes de la app.',
    [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Abrir ajustes', onPress: () => void Linking.openSettings().catch(() => undefined) },
    ],
  );
  return false;
}
