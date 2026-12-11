import { router } from 'expo-router';
import {
  CalendarDays,
  ChevronLeft,
  Inbox,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Users,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAcademic } from '@/application/academic-store';
import { useChat } from '@/application/chat-store';
import { useDirectory } from '@/application/directory-store';
import { useEvents } from '@/application/events-store';
import { usePromotions } from '@/application/promotions-store';
import { useSession } from '@/application/session-store';
import { useStories } from '@/application/stories-store';
import { useAdminData } from '@/application/use-admin-data';
import { useFlashWindow } from '@/application/use-flash-window';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useResponsive } from '@/application/use-responsive';
import { AdminEventsPanel } from '@/components/admin/admin-events-panel';
import { AdminFeedbackPanel } from '@/components/admin/admin-feedback-panel';
import { AdminModerationPanel } from '@/components/admin/admin-moderation-panel';
import { AdminOverview } from '@/components/admin/admin-overview';
import { AdminPromotionsPanel } from '@/components/admin/admin-promotions-panel';
import { AdminUsersPanel } from '@/components/admin/admin-users-panel';
import { Chip, FlashlyGlyph, PressableScale, SheetHeader, Txt } from '@/components/ui';
import { computeAdminMetrics, computeCareerBreakdown } from '@/domain/admin-dashboard';
import { upcomingEvents } from '@/domain/event';
import { countPendingFeedback } from '@/domain/feedback';
import { radius, space, usePalette } from '@/constants/theme';
import { services } from '@/infrastructure/container';

type AdminTab = 'overview' | 'events' | 'promotions' | 'moderation' | 'feedback' | 'users';

/**
 * Centro de Control Administrativo de Flashly adaptable a PC (barra lateral ancha),
 * Tablet y Celular. Administra eventos, avisos, convenios, reportes, contenido y usuarios.
 */
export default function Admin() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { isDesktop, iconSize, isLargeFont, textMultiplier } = useResponsive();
  const ready = useSession((s) => s.ready);
  const student = useSession((s) => s.student);
  const isAdmin = student?.isAdmin === true;

  const [tab, setTab] = useState<AdminTab>('overview');
  const now = useNow(30_000);
  const { window } = useFlashWindow(60_000);

  const people = useDirectory((s) => s.people);
  const events = upcomingEvents(useEvents((s) => s.events), now);
  const promotions = usePromotions((s) => s.items);
  const stories = useStories((s) => s.stories);
  const academicPosts = useAcademic((s) => s.posts);
  const chatMessages = useChat((s) => s.messages);
  const { reports, moments, feedbacks, resolveReport, deleteReport, removeAdminMoment, replyFeedback, deleteFeedback } = useAdminData(isAdmin);

  useEffect(() => {
    if (!ready || isAdmin) return;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [isAdmin, ready]);

  // En Web expande el contenedor #root a escritorio/tablet al entrar a /admin y lo restaura al salir.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !isAdmin) return;
    document.documentElement.dataset.wide = 'true';
    return () => {
      delete document.documentElement.dataset.wide;
    };
  }, [isAdmin]);

  const metrics = useMemo(
    () =>
      computeAdminMetrics({
        people,
        moments,
        stories,
        events,
        promotions,
        academicPosts,
        chatMessages,
        reports,
        todayDayId: window.id,
      }),
    [academicPosts, chatMessages, events, moments, people, promotions, reports, stories, window.id],
  );

  const careers = useMemo(() => computeCareerBreakdown(people), [people]);
  const pendingFeedbackCount = useMemo(() => countPendingFeedback(feedbacks), [feedbacks]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  if (!isAdmin) return null;

  const navGlyph = iconSize(18);
  const navItems: {
    id: AdminTab;
    label: string;
    badge?: number;
    badgeAlert?: boolean;
    icon: (active: boolean) => React.ReactNode;
  }[] = [
    {
      id: 'overview',
      label: 'Resumen',
      icon: (active) => <LayoutDashboard size={navGlyph} color={active ? c.onTint : c.secondary} />,
    },
    {
      id: 'events',
      label: 'Eventos y Avisos',
      badge: metrics.upcomingEventsCount,
      icon: (active) => <CalendarDays size={navGlyph} color={active ? c.onTint : c.secondary} />,
    },
    {
      id: 'promotions',
      label: 'Convenios QR',
      badge: metrics.promotionsCount,
      icon: (active) => <Tag size={navGlyph} color={active ? c.onTint : c.secondary} />,
    },
    {
      id: 'moderation',
      label: 'Moderación',
      badge: metrics.pendingReportsCount,
      badgeAlert: metrics.pendingReportsCount > 0,
      icon: (active) => <ShieldAlert size={navGlyph} color={active ? c.onTint : metrics.pendingReportsCount > 0 ? c.danger : c.secondary} />,
    },
    {
      id: 'feedback',
      label: 'Buzón',
      badge: pendingFeedbackCount,
      badgeAlert: pendingFeedbackCount > 0,
      icon: (active) => <Inbox size={navGlyph} color={active ? c.onTint : pendingFeedbackCount > 0 ? c.tint : c.secondary} />,
    },
    {
      id: 'users',
      label: 'Usuarios',
      badge: metrics.totalUsers,
      icon: (active) => <Users size={navGlyph} color={active ? c.onTint : c.secondary} />,
    },
  ];

  const activeTitle = navItems.find((item) => item.id === tab)?.label ?? t.admin.header;
  const goBackToApp = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/today');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {isDesktop ? (
        <View style={[styles.desktopShell, { paddingTop: insets.top }]}>
          {/* Barra lateral fija en PC */}
          <View style={[styles.sidebar, { backgroundColor: c.card, borderRightColor: c.separator, paddingBottom: Math.max(insets.bottom, space.lg) }]}>
            <View style={styles.sidebarBrand}>
              <FlashlyGlyph size={28} />
              <View style={{ flex: 1 }}>
                <Txt variant="headline" style={{ fontWeight: '800' }}>
                  Flashly Admin
                </Txt>
                <Txt variant="caption" color={c.secondary} numberOfLines={1}>
                  {services.mode === 'demo' ? 'Modo Demo · Local' : 'Nube Producción'}
                </Txt>
              </View>
            </View>

            <View style={[styles.adminIdentity, { backgroundColor: c.fill, borderColor: c.separator }]}>
              <ShieldCheck size={16} color={c.accentText} />
              <View style={{ flex: 1 }}>
                <Txt variant="caption" style={{ fontWeight: '700' }} numberOfLines={1}>
                  {student?.name}
                </Txt>
                <Txt variant="caption" color={c.secondary} style={{ fontSize: 11 }}>
                  Control total del campus
                </Txt>
              </View>
            </View>

            <View style={styles.navStack}>
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <PressableScale
                    key={item.id}
                    onPress={() => setTab(item.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${item.label}${item.badge !== undefined ? `, ${item.badge}` : ''}`}
                    style={[
                      styles.sideNavItem,
                      {
                        backgroundColor: active ? c.tint : 'transparent',
                        borderColor: active ? c.tint : 'transparent',
                      },
                    ]}>
                    <View style={{ flexShrink: 0 }}>{item.icon(active)}</View>
                    <Txt
                      variant="subhead"
                      color={active ? c.onTint : c.label}
                      style={{ fontWeight: active ? '700' : '600', flex: 1, minWidth: 0 }}
                      numberOfLines={isLargeFont ? 2 : 1}>
                      {item.label}
                    </Txt>
                    {item.badge !== undefined && item.badge > 0 ? (
                      <View
                        style={[
                          styles.badgePill,
                          {
                            backgroundColor: active
                              ? 'rgba(0,0,0,0.2)'
                              : item.badgeAlert
                                ? c.danger
                                : c.fill,
                          },
                        ]}>
                        <Txt
                          variant="caption"
                          color={active || item.badgeAlert ? '#FFFFFF' : c.secondary}
                          style={{ fontWeight: '700', fontSize: 11 }}>
                          {item.badge}
                        </Txt>
                      </View>
                    ) : null}
                  </PressableScale>
                );
              })}
            </View>

            <View style={{ marginTop: 'auto', gap: space.xs }}>
              <PressableScale
                onPress={() => router.push('/settings')}
                accessibilityLabel="Abrir configuración y accesibilidad"
                style={[styles.sideFooterBtn, { backgroundColor: c.fill }]}>
                <Settings size={iconSize(16)} color={c.label} />
                <Txt variant="footnote" style={{ fontWeight: '600', flex: 1, minWidth: 0 }}>
                  Accesibilidad y ajustes
                </Txt>
              </PressableScale>
              <PressableScale
                onPress={goBackToApp}
                accessibilityLabel="Volver a la vista estudiante"
                style={[styles.sideFooterBtn, { backgroundColor: c.fill }]}>
                <ChevronLeft size={iconSize(16)} color={c.tint} />
                <Txt variant="footnote" color={c.tint} style={{ fontWeight: '700', flex: 1, minWidth: 0 }}>
                  Volver a Flashly
                </Txt>
              </PressableScale>
            </View>
          </View>

          {/* Área de trabajo principal en PC */}
          <ScrollView
            style={{ flex: 1, minWidth: 0 }}
            contentContainerStyle={{ padding: space.xxl, paddingBottom: insets.bottom + space.xxxl, gap: space.xl }}
            keyboardShouldPersistTaps="handled">
            <View style={styles.desktopTopBar}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt variant="largeTitle" accessibilityRole="header">
                  {activeTitle}
                </Txt>
                <Txt variant="footnote" color={c.secondary}>
                  Panel de control integral UTSV · PC, tablet y móvil
                </Txt>
              </View>
              <Chip
                label={metrics.pendingReportsCount > 0 ? `${metrics.pendingReportsCount} REPORTE(S)` : 'CAMPUS AL DÍA'}
                color={metrics.pendingReportsCount > 0 ? 'rgba(239,68,68,0.16)' : c.accentFill}
                textColor={metrics.pendingReportsCount > 0 ? c.danger : c.accentText}
              />
            </View>

            {tab === 'overview' ? (
              <AdminOverview metrics={metrics} careers={careers} reports={reports} onNavigateTab={setTab} />
            ) : null}
            {tab === 'events' ? <AdminEventsPanel /> : null}
            {tab === 'promotions' ? <AdminPromotionsPanel /> : null}
            {tab === 'moderation' ? (
              <AdminModerationPanel
                reports={reports}
                moments={moments}
                onResolveReport={resolveReport}
                onDeleteReport={deleteReport}
                onRemoveMoment={removeAdminMoment}
              />
            ) : null}
            {tab === 'feedback' ? (
              <AdminFeedbackPanel
                items={feedbacks}
                onReply={replyFeedback}
                onDelete={deleteFeedback}
              />
            ) : null}
            {tab === 'users' ? <AdminUsersPanel /> : null}
          </ScrollView>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <SheetHeader
            title="Panel de Control"
            subtitle={services.mode === 'demo' ? 'Modo Demo · Control total' : 'Admin UTSV · En vivo'}
            onClose={goBackToApp}
            closeLabel={t.common.close}
          />
          <View style={[styles.mobileTabsBar, { borderBottomColor: c.separator, backgroundColor: c.background }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobileTabsScroll}>
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <PressableScale
                    key={item.id}
                    onPress={() => setTab(item.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.mobileTabChip,
                      {
                        minHeight: Math.round(38 * (1 + (textMultiplier - 1) * 0.4)),
                        backgroundColor: active ? c.tint : c.fill,
                        borderColor: item.badgeAlert && !active ? c.danger : 'transparent',
                        borderWidth: item.badgeAlert && !active ? 1.5 : 0,
                      },
                    ]}>
                    <View style={{ flexShrink: 0 }}>{item.icon(active)}</View>
                    <Txt
                      variant="footnote"
                      color={active ? c.onTint : c.label}
                      style={{ fontWeight: active ? '700' : '600', flexShrink: 1 }}>
                      {item.label}
                      {item.badge !== undefined && item.badge > 0 ? ` (${item.badge})` : ''}
                    </Txt>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: space.lg, gap: space.xl, paddingBottom: insets.bottom + space.xxl }}
            keyboardShouldPersistTaps="handled">
            {tab === 'overview' ? (
              <AdminOverview metrics={metrics} careers={careers} reports={reports} onNavigateTab={setTab} />
            ) : null}
            {tab === 'events' ? <AdminEventsPanel /> : null}
            {tab === 'promotions' ? <AdminPromotionsPanel /> : null}
            {tab === 'moderation' ? (
              <AdminModerationPanel
                reports={reports}
                moments={moments}
                onResolveReport={resolveReport}
                onDeleteReport={deleteReport}
                onRemoveMoment={removeAdminMoment}
              />
            ) : null}
            {tab === 'feedback' ? (
              <AdminFeedbackPanel
                items={feedbacks}
                onReply={replyFeedback}
                onDelete={deleteFeedback}
              />
            ) : null}
            {tab === 'users' ? <AdminUsersPanel /> : null}
          </ScrollView>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  desktopShell: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 256,
    borderRightWidth: StyleSheet.hairlineWidth,
    padding: space.lg,
    gap: space.md,
  },
  sidebarBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingBottom: space.xs,
  },
  adminIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  navStack: {
    gap: 6,
    marginTop: space.xs,
  },
  sideNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  sideFooterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  desktopTopBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  mobileTabsBar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: space.sm,
  },
  mobileTabsScroll: {
    paddingHorizontal: space.lg,
    gap: space.xs,
  },
  mobileTabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    minHeight: 38,
    borderRadius: radius.pill,
  },
});
