import {
  Activity,
  BellRing,
  CalendarDays,
  Download,
  Flag,
  GraduationCap,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Tag,
  Users,
  Zap,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Platform, Share, StyleSheet, View } from 'react-native';

import { useNotifications } from '@/application/notifications-store';
import { usePreferences } from '@/application/preferences-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useFlashWindow } from '@/application/use-flash-window';
import { useLang } from '@/application/use-lang';
import { useReminders } from '@/application/use-reminders';
import { useResponsive } from '@/application/use-responsive';
import { clock, mmss } from '@/components/time-format';
import { Button, Card, Chip, ChoiceChip, Field, PressableScale, Txt } from '@/components/ui';
import { brand, radius, space, system, usePalette } from '@/constants/theme';
import { buildAdminAuditExport, type AdminMetrics, type CareerStat } from '@/domain/admin-dashboard';
import type { ContentReport } from '@/domain/ports';
import { services } from '@/infrastructure/container';

type AdminTab = 'overview' | 'events' | 'promotions' | 'moderation' | 'feedback' | 'users';

type AdminOverviewProps = {
  metrics: AdminMetrics;
  careers: CareerStat[];
  reports: ContentReport[];
  onNavigateTab: (tab: AdminTab) => void;
};

type BroadcastRoute = '/(tabs)/today' | '/(tabs)/discover' | '/academic-support' | '/promotions';

const BROADCAST_ROUTES: { value: BroadcastRoute; label: string }[] = [
  { value: '/(tabs)/discover', label: 'Descubrir' },
  { value: '/(tabs)/today', label: 'Hoy' },
  { value: '/academic-support', label: 'Apoyo Escolar' },
  { value: '/promotions', label: 'Convenios' },
];

/** Resumen operativo global de Flashly + aviso rápido al campus + estado de ventana Flash. */
export const AdminOverview = ({ metrics, careers, reports, onNavigateTab }: AdminOverviewProps) => {
  const c = usePalette();
  const { t } = useLang();
  const { isDesktop, isWide, isCompact, isLargeFont, isExtraLargeFont, iconSize, textMultiplier } = useResponsive();
  const student = useSession((s) => s.student);
  const windowOverride = useSession((s) => s.windowOverride);
  const calmMode = usePreferences((s) => s.calmMode);
  const highContrast = usePreferences((s) => s.colorVisionMode === 'high_contrast');
  const { window, phase, remaining } = useFlashWindow(1000);

  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeRoute, setNoticeRoute] = useState<BroadcastRoute>('/(tabs)/discover');
  const [sendingNotice, setSendingNotice] = useState(false);

  const kpiGlyph = iconSize(18);
  const kpis = [
    {
      label: 'Usuarios UTSV',
      value: metrics.totalUsers,
      hint: `${metrics.adminUsers} admin · ${metrics.publishedTodayUsers} activos hoy`,
      color: system.blue,
      icon: <Users size={kpiGlyph} color="#FFFFFF" />,
      tab: 'users' as AdminTab,
    },
    {
      label: 'Reportes pendientes',
      value: metrics.pendingReportsCount,
      hint: `${metrics.totalReportsCount} históricos registrados`,
      color: metrics.pendingReportsCount > 0 ? c.danger : system.gray,
      icon: <Flag size={kpiGlyph} color="#FFFFFF" />,
      tab: 'moderation' as AdminTab,
    },
    {
      label: 'Momentos + Historias',
      value: metrics.momentsCount + metrics.storiesCount,
      hint: `${metrics.momentsCount} momentos · ${metrics.storiesCount} historias 24h`,
      color: system.teal,
      icon: <Sparkles size={kpiGlyph} color="#FFFFFF" />,
      tab: 'moderation' as AdminTab,
    },
    {
      label: 'Eventos y Avisos',
      value: metrics.upcomingEventsCount,
      hint: `${metrics.activeNoticesCount} avisos escolares vigentes`,
      color: brand.azure,
      icon: <CalendarDays size={kpiGlyph} color="#FFFFFF" />,
      tab: 'events' as AdminTab,
    },
    {
      label: 'Convenios QR',
      value: metrics.promotionsCount,
      hint: 'Beneficios activos en el campus',
      color: system.purple,
      icon: <Tag size={kpiGlyph} color="#FFFFFF" />,
      tab: 'promotions' as AdminTab,
    },
    {
      label: 'Apoyo Escolar + Chat',
      value: metrics.academicOpenCount + metrics.chatMessagesCount,
      hint: `${metrics.academicOpenCount} dudas abiertas · ${metrics.chatMessagesCount} msgs chat`,
      color: system.green,
      icon: <GraduationCap size={kpiGlyph} color="#FFFFFF" />,
      tab: 'moderation' as AdminTab,
    },
  ];

  const handleBroadcast = async () => {
    if (!student) return;
    const cleanTitle = noticeTitle.trim();
    const cleanBody = noticeBody.trim();
    if (cleanTitle.length < 3) {
      toast.error('Escribe un título de al menos 3 letras para el comunicado.');
      return;
    }
    setSendingNotice(true);
    try {
      await useNotifications.getState().notify({
        kind: 'announcement',
        actorId: student.uid,
        actorName: student.name,
        actorAvatar: student.photoUrl,
        title: cleanTitle,
        body: cleanBody || 'Consulta los detalles en Flashly UTSV.',
        targetRoute: noticeRoute,
      });
      toast.success('Comunicado global enviado a todo el campus.');
      setNoticeTitle('');
      setNoticeBody('');
    } catch {
      toast.error('No se pudo emitir el comunicado.');
    } finally {
      setSendingNotice(false);
    }
  };

  const handleExportAudit = async () => {
    const payload = buildAdminAuditExport({
      mode: services.mode,
      generatedAt: Date.now(),
      metrics,
      careers,
      reports,
    });
    const json = JSON.stringify(payload, null, 2);

    if (Platform.OS === 'web' && typeof document !== 'undefined' && typeof URL !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `flashly-admin-resumen-${window.id}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      toast.success('Reporte administrativo JSON descargado.');
      return;
    }

    await Share.share({
      title: `Resumen Admin Flashly (${window.id})`,
      message: json,
    }).catch(() => undefined);
  };

  const maxCareerCount = Math.max(1, careers[0]?.count ?? 1);
  const kpiWidth =
    isCompact || (!isWide && isExtraLargeFont)
      ? '100%'
      : isDesktop && !isExtraLargeFont
        ? '31.8%'
        : '48%';
  const kpiIconBox = Math.round(34 * (1 + (textMultiplier - 1) * 0.35));

  return (
    <View style={{ gap: space.xl, width: '100%', minWidth: 0 }}>
      {/* Rejilla de KPIs */}
      <View style={styles.kpiGrid}>
        {kpis.map((item) => (
          <PressableScale
            key={item.label}
            onPress={() => onNavigateTab(item.tab)}
            accessibilityLabel={`${item.label}: ${item.value}. ${item.hint}`}
            style={[
              styles.kpiCard,
              {
                width: kpiWidth,
                flexGrow: 1,
                minWidth: 0,
                backgroundColor: c.card,
                borderColor: c.separator,
              },
            ]}>
            <View style={styles.kpiTop}>
              <View style={[styles.kpiIcon, { width: kpiIconBox, height: kpiIconBox, backgroundColor: item.color }]}>{item.icon}</View>
              <Chip label="Abrir" color={c.fill} textColor={c.secondary} />
            </View>
            <Txt variant="title1" style={{ fontWeight: '800', fontVariant: ['tabular-nums'] }}>
              {item.value}
            </Txt>
            <Txt variant="subhead" style={{ fontWeight: '700' }} numberOfLines={isLargeFont ? 2 : 1}>
              {item.label}
            </Txt>
            <Txt variant="caption" color={c.secondary} numberOfLines={isLargeFont ? 3 : 2}>
              {item.hint}
            </Txt>
          </PressableScale>
        ))}
      </View>

      {/* Bloque doble en PC / Tablet: Comunicado Global + Estado del Motor Flash */}
      <View style={[styles.twoCols, isWide && styles.twoColsWide]}>
        <Card style={[styles.panelCard, isWide && styles.colHalf]}>
          <View style={styles.panelHead}>
            <View style={[styles.kpiIcon, { width: kpiIconBox, height: kpiIconBox, backgroundColor: brand.azure }]}>
              <BellRing size={kpiGlyph} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="title3" style={{ fontWeight: '800' }}>
                Enviar alerta / comunicado global
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                Aparece al instante en Notificaciones de toda la comunidad
              </Txt>
            </View>
          </View>

          <Field
            label="Título del comunicado *"
            value={noticeTitle}
            onChangeText={setNoticeTitle}
            placeholder="Ej. Hoy cierre anticipado de ventanilla"
            maxLength={120}
          />
          <Field
            label="Mensaje *"
            value={noticeBody}
            onChangeText={setNoticeBody}
            placeholder="Instrucciones breves para alumnos y maestros..."
            maxLength={260}
            multiline
          />
          <View style={{ gap: 6 }}>
            <Txt variant="caption" color={c.secondary} style={{ fontWeight: '700' }}>
              DESTINO AL TOCAR LA ALERTA
            </Txt>
            <View style={styles.chipWrap}>
              {BROADCAST_ROUTES.map((r) => (
                <ChoiceChip
                  key={r.value}
                  label={r.label}
                  selected={noticeRoute === r.value}
                  onPress={() => setNoticeRoute(r.value)}
                />
              ))}
            </View>
          </View>
          <Button
            title={sendingNotice ? 'Enviando...' : 'Emitir comunicado al campus'}
            variant="primary"
            loading={sendingNotice}
            onPress={() => void handleBroadcast()}
          />
        </Card>

        <View style={[styles.rightStack, isWide && styles.colHalf]}>
          <Card style={styles.panelCard}>
            <View style={styles.panelHead}>
              <View style={[styles.kpiIcon, { width: kpiIconBox, height: kpiIconBox, backgroundColor: c.tint }]}>
                <Activity size={kpiGlyph} color={c.onTint} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt variant="title3" style={{ fontWeight: '800' }}>
                  Ventana Flash y Sistema
                </Txt>
                <Txt variant="caption" color={c.secondary}>
                  Entorno: {services.mode === 'demo' ? 'Modo Demo en memoria' : 'Firebase Producción'} · Foto: {services.photoProvider}
                </Txt>
              </View>
            </View>

            <View style={[styles.windowBanner, { backgroundColor: c.fill, borderColor: c.separator }]}>
              <Txt variant="subhead" style={{ fontWeight: '700' }}>
                {phase === 'open'
                  ? `⚡ Flash en vivo (${mmss(remaining)} restantes)`
                  : phase === 'waiting'
                    ? `En espera · hora sorpresa programada`
                    : `Ventana cerrada · fue a las ${clock(window.start)}`}
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                Fecha del servidor local: {window.id} {windowOverride ? '· Prueba manual activa' : ''}
              </Txt>
            </View>

            <View style={[styles.btnRow, isLargeFont && styles.btnCol]}>
              <Button
                title={t.admin.openNow}
                variant="flash"
                compact
                icon={<Zap size={iconSize(16)} color={calmMode || highContrast ? c.onTint : '#000000'} />}
                onPress={() =>
                  useReminders
                    .getState()
                    .openWindowNow()
                    .then(() => toast.info(t.admin.openNowDone))
                    .catch(() => toast.error(t.errors.generic))
                }
                style={windowOverride && !isLargeFont && !isCompact ? styles.btnSplit : styles.btnFull}
              />
              {windowOverride ? (
                <Button
                  title={t.admin.resetWindow}
                  variant="secondary"
                  compact
                  icon={<RotateCcw size={iconSize(16)} color={c.label} />}
                  onPress={() =>
                    useReminders
                      .getState()
                      .resetWindow()
                      .then(() => toast.success(t.admin.resetDone))
                      .catch(() => toast.error(t.errors.generic))
                  }
                  style={!isLargeFont && !isCompact ? styles.btnSplit : styles.btnFull}
                />
              ) : null}
            </View>

            <Button
              title="Descargar resumen JSON del campus"
              variant="secondary"
              compact
              icon={<Download size={iconSize(16)} color={c.tint} />}
              onPress={() => void handleExportAudit()}
              style={styles.btnFull}
            />
          </Card>

          <Card style={styles.panelCard}>
            <View style={styles.panelHead}>
              <View style={[styles.kpiIcon, { width: kpiIconBox, height: kpiIconBox, backgroundColor: system.indigo }]}>
                <MessageSquare size={kpiGlyph} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt variant="headline" style={{ fontWeight: '800' }}>
                  Comunidad por carrera
                </Txt>
                <Txt variant="caption" color={c.secondary}>
                  Distribución actual de cuentas verificadas
                </Txt>
              </View>
            </View>
            <View style={{ gap: space.sm }}>
              {careers.slice(0, 5).map((row) => (
                <View key={row.career} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Txt variant="caption" style={{ fontWeight: '600', flex: 1 }} numberOfLines={1}>
                      {row.label}
                    </Txt>
                    <Txt variant="caption" color={c.accentText} style={{ fontWeight: '700' }}>
                      {row.count}
                    </Txt>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: c.fill }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.max(8, Math.round((row.count / maxCareerCount) * 100))}%`,
                          backgroundColor: c.tint,
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
              {careers.length === 0 ? (
                <Txt variant="footnote" color={c.secondary}>
                  Aún no hay usuarios cargados en el directorio.
                </Txt>
              ) : null}
            </View>
          </Card>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
  },
  kpiCard: {
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  kpiTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.xs,
    marginBottom: 4,
  },
  kpiIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  twoCols: {
    gap: space.lg,
    width: '100%',
    minWidth: 0,
  },
  twoColsWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  colHalf: {
    flex: 1,
    minWidth: 0,
  },
  rightStack: {
    gap: space.lg,
    minWidth: 0,
  },
  panelCard: {
    gap: space.md,
    minWidth: 0,
    width: '100%',
  },
  panelHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  windowBanner: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    width: '100%',
    minWidth: 0,
  },
  btnCol: {
    flexDirection: 'column',
  },
  btnSplit: {
    flex: 1,
    minWidth: 160,
    maxWidth: '100%',
  },
  btnFull: {
    width: '100%',
    maxWidth: '100%',
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
});
