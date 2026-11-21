import { router } from 'expo-router';
import { ChevronRight, Clock, Database, Lock, ShieldCheck, UserCheck } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { brand, radius, space, system, usePalette } from '@/constants/theme';

import { Card, PressableScale, Txt } from './ui';

type SecurityTrustCardProps = {
  compact?: boolean;
  showTermsLink?: boolean;
};

type Pillar = {
  icon: typeof ShieldCheck;
  color: string;
  title: string;
  detail: string;
};

const PILLARS: Pillar[] = [
  {
    icon: UserCheck,
    color: brand.mint,
    title: 'Solo comunidad UTSV verificada',
    detail: 'Únicamente alumnos y docentes con correo institucional verificado (@alumnos.utsv.edu.mx o @utsv.edu.mx) pueden entrar y publicar.',
  },
  {
    icon: Database,
    color: brand.azure,
    title: 'Datos y mensajes privados',
    detail: 'Tu correo no es visible para los demás y tus mensajes directos solo los pueden leer tú y la persona con quien conversas.',
  },
  {
    icon: Clock,
    color: brand.coral,
    title: 'Caducidad 24h y contenido cuidado',
    detail: 'Momentos e Historias se borran automáticamente en 24 horas y filtramos archivos o enlaces sospechosos para cuidar tu dispositivo.',
  },
  {
    icon: Lock,
    color: system.indigo,
    title: 'Tú tienes el control',
    detail: 'Solo tú puedes borrar tus fotos o mensajes. Además, puedes descargar una copia de tu información o eliminar tu cuenta cuando quieras.',
  },
];

/**
 * Resumen visual de privacidad y seguridad UTSV.
 * Comunica con lenguaje claro cómo se protegen la cuenta y los datos del estudiante sin exponer detalles internos.
 */
export const SecurityTrustCard = ({ compact = false, showTermsLink = true }: SecurityTrustCardProps) => {
  const c = usePalette();
  const visiblePillars = PILLARS;

  return (
    <Card style={[styles.card, { borderColor: c.separator, backgroundColor: c.card }]}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: `${brand.mint}20` }]}>
          <ShieldCheck size={16} color={brand.mint} />
          <Txt variant="caption" color={brand.mint} style={styles.badgeText}>
            ESPACIO SEGURO UTSV
          </Txt>
        </View>
        <Txt variant={compact ? 'headline' : 'title3'} style={styles.heading}>
          Privacidad y protección de datos
        </Txt>
        <Txt variant="footnote" color={c.secondary}>
          Tu acceso, tus publicaciones y tus mensajes se validan directamente en nuestros servidores para mantener segura a la comunidad.
        </Txt>
      </View>

      <View style={styles.list}>
        {visiblePillars.map(({ icon: Icon, color, title, detail }) => (
          <View key={title} style={[styles.row, { backgroundColor: c.fill }]}>
            <View style={[styles.iconWrap, { backgroundColor: `${color}1F` }]}>
              <Icon size={16} color={color} />
            </View>
            <View style={styles.rowText}>
              <Txt variant="subhead" style={styles.rowTitle}>
                {title}
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                {detail}
              </Txt>
            </View>
          </View>
        ))}
      </View>

      {showTermsLink ? (
        <PressableScale
          onPress={() => router.push('/terms')}
          accessibilityRole="button"
          accessibilityLabel="Conocer Política de Privacidad y Normas"
          style={[styles.footerLink, { borderColor: c.separator }]}>
          <Txt variant="footnote" color={c.tint} style={styles.footerLinkText}>
            Conoce nuestra Política de Privacidad y Normas
          </Txt>
          <ChevronRight size={15} color={c.tint} />
        </PressableScale>
      ) : null}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: space.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  header: {
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: space.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  heading: {
    fontWeight: '700',
  },
  list: {
    gap: space.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontWeight: '700',
  },
  footerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerLinkText: {
    fontWeight: '600',
  },
});
