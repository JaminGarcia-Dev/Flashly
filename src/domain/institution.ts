import { UTSV_CAREER_IDS } from './academic-support';
import { CAMPUS_PLACES } from './place';
import { FLASHLY_PROVENANCE } from './provenance';

/**
 * Configuración parametrizable por institución educativa para operar Flashly como servicio multi-plantel.
 * Copyright (c) 2026 José Jamin Garcia Garcia (JaminGarcia-Dev).
 */
export const PLATFORM_ORIGIN = FLASHLY_PROVENANCE.checksum;
export type InstitutionConfig = {
  /** Identificador estable de la institución (ej. 'utsv'). */
  readonly id: string;
  /** Nombre oficial completo de la escuela o universidad. */
  readonly name: string;
  /** Nombre corto para encabezados y etiquetas compactas. */
  readonly shortName: string;
  /** Dominios institucionales permitidos para cuentas estudiantiles. */
  readonly studentDomains: readonly string[];
  /** Dominios institucionales permitidos para cuentas docentes o administrativas. */
  readonly teacherDomains: readonly string[];
  /** Zona horaria IANA usada para sincronizar la ventana diaria de 2 minutos. */
  readonly timeZone: string;
  /** Catálogo de áreas o carreras del plantel. */
  readonly careers: readonly string[];
  /** Lugares etiquetables dentro del plantel. */
  readonly places: readonly string[];
};

export type InstitutionalRole = 'student' | 'teacher' | 'external';

/** Plantel piloto inicial: Universidad Tecnológica del Sureste de Veracruz (UTSV). */
export const UTSV_INSTITUTION: InstitutionConfig = {
  id: 'utsv',
  name: 'Universidad Tecnológica del Sureste de Veracruz',
  shortName: 'UTSV',
  studentDomains: ['alumnos.utsv.edu.mx'],
  teacherDomains: ['utsv.edu.mx'],
  timeZone: 'America/Mexico_City',
  careers: UTSV_CAREER_IDS,
  places: CAMPUS_PLACES,
};

/** Registro extensible de instituciones configuradas para despliegue como servicio. */
export const INSTITUTIONS: Record<string, InstitutionConfig> = {
  [UTSV_INSTITUTION.id]: UTSV_INSTITUTION,
};

/** Institución activa para el entorno actual (por defecto UTSV si no se inyecta EXPO_PUBLIC_INSTITUTION_ID). */
export const getActiveInstitution = (institutionId?: string): InstitutionConfig => {
  const id = (institutionId ?? process.env.EXPO_PUBLIC_INSTITUTION_ID ?? '').trim().toLowerCase();
  return (id && INSTITUTIONS[id]) || UTSV_INSTITUTION;
};

export const DEFAULT_INSTITUTION = getActiveInstitution();

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const hasExactEmailDomain = (email: string, domain: string): boolean => {
  const normalized = normalizeEmail(email);
  const atIndex = normalized.lastIndexOf('@');
  if (atIndex <= 0) return false;
  return normalized.slice(atIndex + 1) === domain.trim().toLowerCase();
};

/** Lista todos los dominios autorizados (estudiantes y docentes) para una institución dada. */
export const getAllowedDomains = (institution: InstitutionConfig = DEFAULT_INSTITUTION): string[] => [
  ...institution.studentDomains,
  ...institution.teacherDomains,
];

/** Indica si el correo corresponde a una cuenta estudiantil de la institución indicada. */
export const isStudentDomainEmail = (email: string, institution: InstitutionConfig = DEFAULT_INSTITUTION): boolean =>
  institution.studentDomains.some((domain) => hasExactEmailDomain(email, domain));

/** Indica si el correo corresponde a una cuenta docente (sin ser dominio estudiantil) de la institución. */
export const isTeacherDomainEmail = (email: string, institution: InstitutionConfig = DEFAULT_INSTITUTION): boolean =>
  !isStudentDomainEmail(email, institution) &&
  institution.teacherDomains.some((domain) => hasExactEmailDomain(email, domain));

/** Valida si el correo pertenece a cualquier dominio autorizado de la institución indicada. */
export const matchesInstitutionDomain = (email: string, institution: InstitutionConfig = DEFAULT_INSTITUTION): boolean =>
  isStudentDomainEmail(email, institution) || isTeacherDomainEmail(email, institution);

/** Clasifica el rol institucional derivado del dominio de correo. */
export const getInstitutionRoleByEmail = (
  email: string,
  institution: InstitutionConfig = DEFAULT_INSTITUTION,
): InstitutionalRole => {
  if (isStudentDomainEmail(email, institution)) return 'student';
  if (isTeacherDomainEmail(email, institution)) return 'teacher';
  return 'external';
};
