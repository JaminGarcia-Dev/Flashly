import qrGenerator from 'qrcode-generator';

import type { Promotion } from '@/domain/promotion';
import type { Student } from '@/domain/student';

/** Construye una ruta SVG única de alto rendimiento con todos los módulos oscuros del código QR. */
export const buildQrSvgPath = (value: string, size: number): { path: string; moduleCount: number } => {
  const qr = qrGenerator(0, 'M');
  qr.addData(value, 'Byte');
  qr.make();
  const count = qr.getModuleCount();
  const cell = size / count;
  const segments: string[] = [];
  for (let r = 0; r < count; r += 1) {
    for (let c = 0; c < count; c += 1) {
      if (qr.isDark(r, c)) {
        const x = (c * cell).toFixed(2);
        const y = (r * cell).toFixed(2);
        const w = (cell + 0.08).toFixed(2);
        segments.push(`M${x},${y}h${w}v${w}h-${w}z`);
      }
    }
  }
  return { path: segments.join(''), moduleCount: count };
};

/** Genera el payload JSON de exhibición para canje en caja sin exponer el correo institucional del alumno. */
export const buildPromoQrPayload = (promo: Promotion, student?: Student | null): string =>
  JSON.stringify({
    app: 'Flashly',
    cupon: promo.couponCode,
    promoId: promo.id,
    negocio: promo.businessName,
    beneficio: promo.discountBadge,
    vigencia: promo.isPermanent ? 'Para siempre' : promo.validUntil,
    verificado: Boolean(student?.verified ?? student),
  });
