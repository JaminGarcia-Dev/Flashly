import { DomainError } from '@/domain/domain-error';
import type { MediaKind } from '@/domain/ports';
import type { Student } from '@/domain/student';

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F\s]/;
const SOCIAL_HANDLE_RE = /^[a-zA-Z0-9._-]{1,60}$/;

const DANGEROUS_EXTENSIONS = new Set([
  'html',
  'htm',
  'xhtml',
  'svg',
  'js',
  'mjs',
  'cjs',
  'jsx',
  'ts',
  'tsx',
  'exe',
  'dll',
  'bat',
  'cmd',
  'ps1',
  'vbs',
  'sh',
  'apk',
  'ipa',
  'jar',
  'php',
  'phtml',
]);

const DANGEROUS_MIME_FRAGMENTS = [
  'text/html',
  'application/xhtml',
  'image/svg',
  'javascript',
  'ecmascript',
  'x-msdownload',
  'x-sh',
  'vnd.android.package-archive',
];

export const MAX_UPLOAD_BYTES: Record<MediaKind, number> = {
  image: 10 * 1024 * 1024,
  audio: 25 * 1024 * 1024,
  video: 25 * 1024 * 1024,
  file: 25 * 1024 * 1024,
};

const SOCIAL_HOST_ALLOWLIST: Record<'instagram' | 'tiktok' | 'x', readonly string[]> = {
  instagram: ['instagram.com'],
  tiktok: ['tiktok.com'],
  x: ['x.com', 'twitter.com'],
};

const hostMatchesAllowlist = (hostname: string, allowlist: readonly string[]): boolean => {
  const lower = hostname.toLowerCase();
  return allowlist.some((domain) => lower === domain || lower.endsWith(`.${domain}`));
};

/**
 * Valida y normaliza una URL externa antes de guardarla o abrirla.
 * Solo permite `https://`, bloquea credenciales embebidas y esquemas peligrosos (`javascript:`, `data:`, `file:`).
 */
export const sanitizeExternalUrl = (raw?: string | null, allowedHosts?: readonly string[]): string | null => {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHARS_RE.test(trimmed)) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (!parsed.hostname || parsed.username || parsed.password) return null;
  if (allowedHosts && !hostMatchesAllowlist(parsed.hostname, allowedHosts)) return null;

  return parsed.toString();
};

/** Normaliza enlaces de redes sociales permitiendo únicamente el dominio oficial de cada red o un usuario válido. */
export const sanitizeSocialProfileUrl = (network: 'instagram' | 'tiktok' | 'x', raw: string): string | null => {
  const value = raw.trim();
  if (!value) return null;

  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    return sanitizeExternalUrl(value, SOCIAL_HOST_ALLOWLIST[network]);
  }

  const handle = value.replace(/^@+/, '').trim();
  if (!SOCIAL_HANDLE_RE.test(handle)) return null;
  if (network === 'instagram') return `https://instagram.com/${handle}`;
  if (network === 'tiktok') return `https://www.tiktok.com/@${handle}`;
  return `https://x.com/${handle}`;
};

/** Valida extensión, tipo MIME y peso antes de subir archivos o medios a almacenamiento externo. */
export const validateAttachmentUpload = ({
  fileName,
  mimeType,
  sizeBytes,
  kind,
  maxBytesOverride,
}: {
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  kind: MediaKind;
  maxBytesOverride?: number;
}): void => {
  const ext = fileName?.split('.').pop()?.trim().toLowerCase() ?? '';
  if (ext && DANGEROUS_EXTENSIONS.has(ext)) {
    throw new DomainError('Tipo de archivo bloqueado por seguridad.', 'upload-rejected');
  }

  const lowerMime = (mimeType ?? '').toLowerCase();
  if (lowerMime && DANGEROUS_MIME_FRAGMENTS.some((frag) => lowerMime.includes(frag))) {
    throw new DomainError('Formato de archivo no permitido por seguridad.', 'upload-rejected');
  }

  const maxBytes = typeof maxBytesOverride === 'number' && maxBytesOverride > 0 ? maxBytesOverride : MAX_UPLOAD_BYTES[kind];
  if (typeof sizeBytes === 'number' && sizeBytes > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw new DomainError(`El archivo supera el límite permitido de ${maxMb} MB.`, 'upload-rejected');
  }
};

/** Genera una copia exportable del perfil del estudiante omitiendo tokens internos del dispositivo. */
export const buildSafeStudentExport = (student: Student) => {
  const { expoPushToken: _omittedToken, ...safeProfile } = student;
  return {
    exportedAt: new Date().toISOString(),
    app: 'Flashly UTSV',
    profile: safeProfile,
  };
};
