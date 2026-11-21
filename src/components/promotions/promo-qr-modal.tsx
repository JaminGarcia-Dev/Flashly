import { QrCode, X } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Button, Chip, IconButton, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import { buildPromoQrPayload, buildQrSvgPath } from '@/domain/promo-qr';
import type { Promotion } from '@/domain/promotion';
import type { Student } from '@/domain/student';

export { buildPromoQrPayload, buildQrSvgPath };

type PromoQrModalProps = {
  promo: Promotion | null;
  student: Student | null;
  onClose: () => void;
};

/** Modal con código QR escaneable para canjear un convenio o promoción en caja. */
export const PromoQrModal = ({ promo, student, onClose }: PromoQrModalProps) => {
  const c = usePalette();
  const qrSize = 204;

  const svgData = useMemo(() => {
    if (!promo) return null;
    return buildQrSvgPath(buildPromoQrPayload(promo, student), qrSize);
  }, [promo, student]);

  return (
    <Modal visible={Boolean(promo)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar QR" />
        {promo && svgData ? (
          <View style={[styles.sheet, { backgroundColor: c.card, borderColor: c.separator }]}>
            <View style={styles.header}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, flex: 1 }}>
                <QrCode size={20} color={c.tint} />
                <Txt variant="headline" numberOfLines={1}>
                  Canjear con código QR
                </Txt>
              </View>
              <IconButton icon={<X size={18} color={c.label} />} label="Cerrar" variant="fill" size={32} onPress={onClose} />
            </View>

            <View style={{ alignItems: 'center', gap: 4 }}>
              <Txt variant="caption" color={c.secondary} style={{ textTransform: 'uppercase' }}>
                {promo.businessName}
              </Txt>
              <Txt variant="title3" center style={{ fontWeight: '800' }}>
                {promo.title}
              </Txt>
              <Chip label={promo.discountBadge} color={c.accentFill} textColor={c.accentText} />
            </View>

            {/* Tarjeta blanca pura con margen silencioso para lectura instantánea por cualquier escáner */}
            <View style={styles.qrFrame} accessibilityLabel={`Código QR del cupón ${promo.couponCode}`}>
              <Svg width={qrSize} height={qrSize} viewBox={`0 0 ${qrSize} ${qrSize}`}>
                <Path d={svgData.path} fill="#000000" />
              </Svg>
            </View>

            <View style={[styles.codeBox, { backgroundColor: c.fill, borderColor: c.separator }]}>
              <Txt variant="caption" color={c.secondary}>
                CÓDIGO DE CUPÓN
              </Txt>
              <Txt variant="title2" style={{ fontWeight: '900', letterSpacing: 1.5 }}>
                {promo.couponCode}
              </Txt>
              <Txt variant="caption" color={c.secondary} center>
                Vigencia: {promo.isPermanent ? 'Para siempre' : promo.validUntil} · {promo.location}
              </Txt>
            </View>

            {student ? (
              <Txt variant="caption" color={c.secondary} center>
                Titular verificado: {student.name}
              </Txt>
            ) : null}

            <Button title="Listo" onPress={onClose} />
          </View>
        ) : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: space.xl,
    gap: space.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrFrame: {
    alignSelf: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
  },
  codeBox: {
    alignItems: 'center',
    gap: 4,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
