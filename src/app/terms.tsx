import { router } from 'expo-router';
import { Clock, Database, EyeOff, FileText, Lock, Shield, ShieldCheck, Sparkles } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useResponsive } from '@/application/use-responsive';
import { Card, SheetHeader, Txt } from '@/components/ui';
import { brand, radius, space, usePalette } from '@/constants/theme';

export default function TermsAndPrivacyModal() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { shellStyle } = useResponsive();

  return (
    <View style={[styles.screen, { backgroundColor: c.background }]}>
      <SheetHeader
        title="Privacidad y Términos"
        subtitle="Comunidad UTSV · Versión 1.0"
        onClose={() => router.back()}
        closeLabel="Cerrar"
        variant="close"
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          shellStyle(860),
          { paddingBottom: insets.bottom + space.xxxl },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Banner Hero Gen-Z */}
        <Card style={styles.heroCard}>
          <View style={styles.badgeRow}>
            <View style={[styles.pill, { backgroundColor: brand.volt }]}>
              <Sparkles size={14} color="#000000" />
              <Txt variant="caption" color="#000000" style={styles.pillText}>
                TL;DR EN 30 SEGUNDOS
              </Txt>
            </View>
          </View>
          <Txt variant="title2" style={{ fontWeight: '800' }}>
            Tus fotos son tuyas, tu campus es seguro.
          </Txt>
          <Txt variant="subhead" color={c.secondary}>
            Sin filtros, sin anuncios, sin venta de datos y con vigencia de 24 horas en tus publicaciones.
          </Txt>
        </Card>

        {/* 4 Pilares de Privacidad */}
        <View style={styles.grid}>
          <Card style={styles.pillarCard}>
            <View style={[styles.iconBox, { backgroundColor: c.fill }]}>
              <Clock size={20} color={brand.volt} />
            </View>
            <Txt variant="headline">Vigencia de 24h</Txt>
            <Txt variant="footnote" color={c.secondary}>
              Las fotos e historias expiran a las 24 horas y dejan de mostrarse; también puedes borrarlas al instante desde la app.
            </Txt>
          </Card>

          <Card style={styles.pillarCard}>
            <View style={[styles.iconBox, { backgroundColor: c.fill }]}>
              <ShieldCheck size={20} color={brand.volt} />
            </View>
            <Txt variant="headline">Solo UTSV</Txt>
            <Txt variant="footnote" color={c.secondary}>
              Únicamente alumnos y docentes con correo institucional activo pueden acceder. Cero extraños.
            </Txt>
          </Card>

          <Card style={styles.pillarCard}>
            <View style={[styles.iconBox, { backgroundColor: c.fill }]}>
              <EyeOff size={20} color={brand.volt} />
            </View>
            <Txt variant="headline">Cero Anuncios</Txt>
            <Txt variant="footnote" color={c.secondary}>
              No vendemos datos a terceros ni insertamos publicidad comercial o rastreadores.
            </Txt>
          </Card>

          <Card style={styles.pillarCard}>
            <View style={[styles.iconBox, { backgroundColor: c.fill }]}>
              <Lock size={20} color={brand.volt} />
            </View>
            <Txt variant="headline">Regla del Feed</Txt>
            <Txt variant="footnote" color={c.secondary}>
              Para ver el momento de los demás primero debes compartir el tuyo. Convivencia mutua.
            </Txt>
          </Card>
        </View>

        {/* Sección Detallada: Privacidad */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Shield size={20} color={c.tint} />
            <Txt variant="title3">1. Privacidad y cuidado de tus datos</Txt>
          </View>
          <Card style={styles.bodyCard}>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Datos que usamos:</Txt> Tu nombre, grupo o carrera, correo institucional para confirmar que perteneces a la UTSV y el contenido que decidas publicar.
            </Txt>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Sin rastreo por GPS:</Txt> Las etiquetas de campus (como Cafetería o Biblioteca) las eliges tú de forma manual; nunca rastreamos tu ubicación real.
            </Txt>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Control sobre tu información:</Txt> Puedes consultar, corregir, descargar una copia de tus datos o eliminar tu cuenta completa cuando lo desees desde tu perfil.
            </Txt>
          </Card>
        </View>

        {/* Sección Detallada: Términos y Normas */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <FileText size={20} color={c.tint} />
            <Txt variant="title3">2. Términos de Convivencia en el Campus</Txt>
          </View>
          <Card style={styles.bodyCard}>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Consentimiento obligatorio:</Txt> Prohibido tomar o subir fotos de compañeros sin su permiso, o en espacios privados (baños, vestidores).
            </Txt>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Cero acoso o bullying:</Txt> Flashly es un espacio seguro para conectar. Cualquier conducta ofensiva conlleva suspensión inmediata y reporte correspondiente en el campus.
            </Txt>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Protección automática de contenido:</Txt> Contamos con filtros automáticos de seguridad para prevenir la publicación de imágenes explícitas o inapropiadas.
            </Txt>
          </Card>
        </View>

        {/* Sección Detallada: Respaldo y Contacto */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ShieldCheck size={20} color={c.tint} />
            <Txt variant="title3">3. Respaldo, descargas y contacto</Txt>
          </View>
          <Card style={styles.bodyCard}>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Infraestructura segura:</Txt> Tu información viaja de forma cifrada y se resguarda con proveedores confiables en la nube únicamente para el funcionamiento de la app. Nunca vendemos tus datos.
            </Txt>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Descarga y eliminación de cuenta:</Txt> Puedes obtener una copia de tus datos o borrar tu cuenta de manera permanente desde Perfil → Ajustes → Cuenta.
            </Txt>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Contacto y soporte:</Txt> Para dudas de privacidad, soporte o reportes de contenido escribe a Jamingarciadev@gmail.com.
            </Txt>
          </Card>
        </View>

        {/* Sección Detallada: Protección de tu cuenta */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Database size={20} color={c.tint} />
            <Txt variant="title3">4. ¿Cómo protegemos tu cuenta?</Txt>
          </View>
          <Card style={styles.bodyCard}>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Comunidad verificada:</Txt> Cada inicio de sesión y acción importante se valida en nuestros servidores para asegurar que solo participen cuentas verificadas de la UTSV.
            </Txt>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Privacidad en mensajes y datos personales:</Txt> Tu correo y datos internos permanecen privados y nadie ajeno a una conversación puede acceder a tus mensajes directos.
            </Txt>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Tú decides sobre tu contenido:</Txt> Solo tú puedes modificar tu perfil o eliminar tus fotos y mensajes publicados, con apoyo de moderación cuando exista un reporte.
            </Txt>
            <Txt variant="body" color={c.secondary}>
              • <Txt variant="body" color={c.label} style={{ fontWeight: '700' }}>Navegación y archivos cuidados:</Txt> Validamos enlaces y archivos adjuntos de forma automática para proteger la app y tu dispositivo ante enlaces sospechosos o archivos no permitidos.
            </Txt>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: space.lg, gap: space.xl },
  heroCard: { gap: space.sm, padding: space.xl },
  badgeRow: { flexDirection: 'row', marginBottom: 4 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  pillText: { fontWeight: '800', letterSpacing: 0.5 },
  grid: { gap: space.md },
  pillarCard: { gap: space.xs, padding: space.lg },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  section: { gap: space.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginLeft: 4 },
  bodyCard: { gap: space.md, padding: space.lg },
});
