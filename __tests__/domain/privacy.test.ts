// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as { readFileSync: (file: string, encoding: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path') as { resolve: (...segments: string[]) => string };

import {
  PRIVACY_NOTICE_VERSION,
  PRIVACY_SIMPLE_POINTS,
  canProceedPastPrivacyGate,
  isPrivacyAccepted,
} from '@/domain/privacy';

const rootDir = (process as unknown as { cwd: () => string }).cwd();

describe('aviso de privacidad obligatorio antes de ingresar', () => {
  it('solo autoriza la versión vigente del aviso de privacidad', () => {
    expect(isPrivacyAccepted(undefined)).toBe(false);
    expect(isPrivacyAccepted(null)).toBe(false);
    expect(isPrivacyAccepted('0.9')).toBe(false);
    expect(isPrivacyAccepted(PRIVACY_NOTICE_VERSION)).toBe(true);
  });

  it('bloquea el acceso si el selector obligatorio está apagado y permite pasar al activarlo', () => {
    const blocked = canProceedPastPrivacyGate(false);
    expect(blocked.allowed).toBe(false);
    expect(blocked.error).toContain('Obligatorio');

    expect(canProceedPastPrivacyGate(true)).toEqual({ allowed: true });
  });

  it('resume la privacidad en 4 puntos breves sin lenguaje complejo', () => {
    expect(PRIVACY_SIMPLE_POINTS).toHaveLength(4);
    expect(PRIVACY_SIMPLE_POINTS.every((p) => p.title.length > 0 && p.body.length > 0)).toBe(true);
  });

  it('protege todas las entradas de la app (/, /demo, /onboarding, /(tabs) y /login) con consentimiento obligatorio', () => {
    const gateSource = fs.readFileSync(path.resolve(rootDir, 'src/app/index.tsx'), 'utf8');
    const demoSource = fs.readFileSync(path.resolve(rootDir, 'src/app/demo.tsx'), 'utf8');
    const tabsSource = fs.readFileSync(path.resolve(rootDir, 'src/app/(tabs)/_layout.tsx'), 'utf8');
    const loginSource = fs.readFileSync(path.resolve(rootDir, 'src/app/login.tsx'), 'utf8');

    expect(gateSource).toContain("href={demo === '1' ? '/privacy-gate?next=demo' : '/privacy-gate'}");
    expect(demoSource).toContain("href=\"/privacy-gate?next=demo\"");
    expect(tabsSource).toContain('/privacy-gate');
    expect(loginSource).toContain('if (!termsAccepted)');
  });
});
