/**
 * Modelo de Dominio: Consentimiento y Aviso de Privacidad Obligatorio UTSV
 * Versión vigente que toda persona debe aceptar explícitamente antes de ingresar a Flashly.
 */

export const PRIVACY_NOTICE_VERSION = '1.0';

export type PrivacyHighlight = {
  id: string;
  emoji: string;
  title: string;
  body: string;
};

/** Puntos clave en lenguaje ultra sencillo ("a prueba de tontos") antes de ingresar. */
export const PRIVACY_SIMPLE_POINTS: readonly PrivacyHighlight[] = [
  {
    id: 'campus-only',
    emoji: '🎓',
    title: 'Solo comunidad UTSV verificada',
    body: 'Nadie externo ni anónimo sin correo institucional puede ver ni entrar.',
  },
  {
    id: 'ephemeral',
    emoji: '⏳',
    title: 'Fotos e historias duran 24 horas',
    body: 'Los Momentos e Historias caducan en 24 h; tus notificaciones vivas máx. 48 h.',
  },
  {
    id: 'no-tracking',
    emoji: '🛡️',
    title: 'Cero rastreo GPS y cero anuncios',
    body: 'Nunca rastreamos tu ubicación real ni vendemos ni compartimos tus datos.',
  },
  {
    id: 'your-control',
    emoji: '🗑️',
    title: 'Tú borras todo cuando quieras',
    body: 'Puedes borrar fotos, mensajes, descargar tu copia JSON o eliminar tu cuenta.',
  },
] as const;

export const isPrivacyAccepted = (acceptedVersion?: string | null): boolean =>
  acceptedVersion === PRIVACY_NOTICE_VERSION;

export const canProceedPastPrivacyGate = (
  selectorChecked: boolean,
): { allowed: boolean; error?: string } => {
  if (!selectorChecked) {
    return {
      allowed: false,
      error: 'Obligatorio: marca primero el selector de "Acepto el Aviso de Privacidad" para poder entrar.',
    };
  }
  return { allowed: true };
};
