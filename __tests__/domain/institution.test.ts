import {
  DEFAULT_INSTITUTION,
  getActiveInstitution,
  getAllowedDomains,
  getInstitutionRoleByEmail,
  isStudentDomainEmail,
  isTeacherDomainEmail,
  matchesInstitutionDomain,
  PLATFORM_ORIGIN,
  UTSV_INSTITUTION,
  type InstitutionConfig,
} from '@/domain/institution';
import { FLASHLY_PROVENANCE, verifyOriginSeal } from '@/domain/provenance';

const SECOND_SCHOOL: InstitutionConfig = {
  id: 'tec-sur',
  name: 'Instituto Tecnológico del Sur',
  shortName: 'TecSur',
  studentDomains: ['estudiantes.tecsur.edu.mx'],
  teacherDomains: ['tecsur.edu.mx'],
  timeZone: 'America/Mexico_City',
  careers: ['sistemas', 'industrial'],
  places: ['Biblioteca', 'Cafetería', 'Laboratorios'],
};

describe('configuración multi-institución parametrizable (S3 base)', () => {
  it('resuelve la institución por defecto (UTSV) y sus dominios autorizados', () => {
    expect(DEFAULT_INSTITUTION.id).toBe('utsv');
    expect(getActiveInstitution('desconocida').id).toBe('utsv');
    expect(getAllowedDomains(UTSV_INSTITUTION)).toEqual(['alumnos.utsv.edu.mx', 'utsv.edu.mx']);
  });

  it('clasifica correctamente estudiante, docente y externo para UTSV', () => {
    expect(isStudentDomainEmail('22301234@alumnos.utsv.edu.mx')).toBe(true);
    expect(isTeacherDomainEmail('22301234@alumnos.utsv.edu.mx')).toBe(false);
    expect(isTeacherDomainEmail('docente@utsv.edu.mx')).toBe(true);
    expect(getInstitutionRoleByEmail('22301234@alumnos.utsv.edu.mx')).toBe('student');
    expect(getInstitutionRoleByEmail('docente@utsv.edu.mx')).toBe('teacher');
    expect(getInstitutionRoleByEmail('externo@gmail.com')).toBe('external');
  });

  it('aisla dominios entre distintas instituciones educativas', () => {
    expect(matchesInstitutionDomain('ana@estudiantes.tecsur.edu.mx', SECOND_SCHOOL)).toBe(true);
    expect(matchesInstitutionDomain('profe@tecsur.edu.mx', SECOND_SCHOOL)).toBe(true);
    // Un correo de UTSV no puede autenticarse en la segunda escuela y viceversa
    expect(matchesInstitutionDomain('22301234@alumnos.utsv.edu.mx', SECOND_SCHOOL)).toBe(false);
    expect(matchesInstitutionDomain('ana@estudiantes.tecsur.edu.mx', UTSV_INSTITUTION)).toBe(false);
    // Rechaza subdominios falsificados o dominios parecidos
    expect(matchesInstitutionDomain('atacante@evil-tecsur.edu.mx', SECOND_SCHOOL)).toBe(false);
  });

  it('conserva integridad del sello de procedencia y autoría de Flashly', () => {
    expect(verifyOriginSeal()).toBe('Flashly::JoseJaminGarciaGarcia::JaminGarcia-Dev::2026');
    expect(FLASHLY_PROVENANCE.handle).toBe('JaminGarcia-Dev');
    expect(PLATFORM_ORIGIN).toBe(FLASHLY_PROVENANCE.checksum);
    expect(PLATFORM_ORIGIN).toMatch(/^flsh-[0-9a-f]{8}$/);
  });
});
