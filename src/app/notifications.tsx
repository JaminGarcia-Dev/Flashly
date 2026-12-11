import { router } from 'expo-router';
import {
  Bell,
  ChevronLeft,
  Flame,
  GraduationCap,
  Heart,
  Mail,
  Megaphone,
  MessageCircle,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUnreadChat } from '@/application/chat-store';
import { useUnreadDirectMessagesCount } from '@/application/direct-messages-store';
import { useDirectory } from '@/application/directory-store';
import { useFeed } from '@/application/feed-store';
import { useActiveNotifications, useNotifications } from '@/application/notifications-store';
import { useSession } from '@/application/session-store';
import { useFlashWindow } from '@/application/use-flash-window';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useResponsive } from '@/application/use-responsive';
import { timeAgo } from '@/components/time-format';
import { Avatar, Card, Chip, IconButton, PressableScale, Txt } from '@/components/ui';
import { space, usePalette } from '@/constants/theme';
import { matchCareerFromGroup, UTSV_CAREERS } from '@/domain/academic-support';
import { REACTION_META, summarizeReactions } from '@/domain/moment';
import type { AppNotification, NotificationKind } from '@/domain/notification';
import { STORY_REACTION_META, type StoryReactionType } from '@/domain/story';

const notificationVisual = (
  kind: NotificationKind,
  c: ReturnType<typeof usePalette>,
): { bg: string; icon: React.ReactNode } => {
  switch (kind) {
    case 'story_reaction':
      return { bg: 'rgba(255, 61, 0, 0.16)', icon: <Sparkles size={18} color="#FF3D00" /> };
    case 'story_comment':
      return { bg: c.tintFill, icon: <MessageCircle size={18} color={c.tint} /> };
    case 'moment_reaction':
      return { bg: 'rgba(255, 42, 85, 0.16)', icon: <Heart size={18} color="#FF2A55" /> };
    case 'moment_comment':
      return { bg: c.tintFill, icon: <MessageCircle size={18} color={c.tint} /> };
    case 'academic_post':
      return { bg: c.accentFill, icon: <GraduationCap size={18} color={c.accentText} /> };
    case 'feedback_reply':
      return { bg: 'rgba(16, 185, 129, 0.16)', icon: <MessageCircle size={18} color="#10B981" /> };
    case 'announcement':
    default:
      return { bg: 'rgba(255, 197, 61, 0.22)', icon: <Megaphone size={18} color="#D99B00" /> };
  }
};

const reactionBadgeLabel = (reaction?: string): string | null => {
  if (!reaction) return null;
  if (reaction in STORY_REACTION_META) {
    const meta = STORY_REACTION_META[reaction as StoryReactionType];
    return `${meta.emoji} ${meta.label}`;
  }
  if (reaction in REACTION_META) {
    return REACTION_META[reaction as keyof typeof REACTION_META].label;
  }
  return null;
};

export default function NotificationsScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, shellStyle } = useResponsive();
  const { t } = useLang();
  const now = useNow(60_000);
  const student = useSession((s) => s.student);
  const uid = student?.uid ?? '';
  const myCareer = student?.career ?? matchCareerFromGroup(student?.group);
  const own = useFeed((s) => s.own);
  const people = useDirectory((s) => s.people);
  const following = useDirectory((s) => s.following);
  const followers = useDirectory((s) => s.followers);
  const unreadChat = useUnreadChat(uid);
  const unreadDMs = useUnreadDirectMessagesCount();
  const items = useActiveNotifications();
  const [initialReadAt] = useState(() => useNotifications.getState().lastReadAt);
  const { phase } = useFlashWindow();

  useEffect(() => {
    if (uid) useNotifications.getState().markAllRead(uid);
  }, [uid, items.length]);

  const reactions = own ? summarizeReactions(own.reactions, own.likes) : [];
  const totalReactions = reactions.reduce((acc, r) => acc + r.count, 0);
  const peerReactors = own
    ? own.likes
        .filter((id) => id !== uid)
        .map((id) => people.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
    : [];

  const handleOpenNotification = (item: AppNotification) => {
    useNotifications.getState().markNotificationSeen(item.id);
    const target = item.targetRoute;
    if (!target) return;
    router.push(target as never);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={[styles.header, shellStyle(920), { paddingHorizontal: horizontalPadding, paddingTop: insets.top + space.sm, borderBottomColor: c.separator }]}>
        <IconButton icon={<ChevronLeft size={24} color={c.label} />} label="Volver" variant="plain" size={40} onPress={() => router.back()} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="title3" style={{ fontWeight: '800' }}>
            Notificaciones
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            Solo actividad vigente · se limpia en máx 48 h
          </Txt>
        </View>
      </View>

      <ScrollView contentContainerStyle={[shellStyle(920), { padding: horizontalPadding, gap: space.md, paddingBottom: insets.bottom + space.xxl }]}>
        {/* Estado del Flash diario */}
        <PressableScale
          onPress={() => router.push(own ? '/(tabs)/today' : '/capture')}
          scaleTo={0.98}>
          <Card style={styles.rowCard}>
            <View style={[styles.iconCircle, { backgroundColor: own ? c.accentFill : c.tintFill }]}>
              <Flame size={20} color={own ? c.accentText : c.tint} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="headline">
                {own ? 'Tu racha de hoy está activa' : phase === 'open' ? 'El Flash está abierto ahora' : 'Aún puedes publicar tu momento de hoy'}
              </Txt>
              <Txt variant="footnote" color={c.secondary}>
                {own ? 'Sigue publicando cada día para subir de insignia.' : 'Comparte tu foto dual para ver el campus hoy.'}
              </Txt>
            </View>
          </Card>
        </PressableScale>

        {/* Mensajes directos nuevos */}
        {unreadDMs > 0 ? (
          <PressableScale onPress={() => router.push('/messages')} scaleTo={0.98}>
            <Card style={styles.rowCard}>
              <View style={[styles.iconCircle, { backgroundColor: c.accentFill }]}>
                <Mail size={20} color={c.accentText} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="headline">
                  {unreadDMs} {unreadDMs === 1 ? 'chat directo sin leer' : 'chats directos sin leer'}
                </Txt>
                <Txt variant="footnote" color={c.secondary}>
                  Toca para responder tus mensajes privados.
                </Txt>
              </View>
            </Card>
          </PressableScale>
        ) : null}

        {/* Mensajes en chat global */}
        {unreadChat > 0 ? (
          <PressableScale onPress={() => router.push('/campus-chat')} scaleTo={0.98}>
            <Card style={styles.rowCard}>
              <View style={[styles.iconCircle, { backgroundColor: c.tintFill }]}>
                <MessageCircle size={20} color={c.tint} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="headline">
                  {unreadChat} {unreadChat === 1 ? 'mensaje nuevo' : 'mensajes nuevos'} en Chat Global
                </Txt>
                <Txt variant="footnote" color={c.secondary}>
                  Toca para unirte a la conversación del campus.
                </Txt>
              </View>
            </Card>
          </PressableScale>
        ) : null}

        {/* Estado de carrera elegida para alertas de Apoyo Escolar */}
        <PressableScale onPress={() => router.push(myCareer ? '/academic-support' : '/edit-profile')} scaleTo={0.98}>
          <Card style={styles.rowCard}>
            <View style={[styles.iconCircle, { backgroundColor: c.fill }]}>
              <GraduationCap size={20} color={myCareer ? c.accentText : c.secondary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="headline">
                {myCareer ? `Alertas activas: ${UTSV_CAREERS[myCareer].shortName}` : 'Elige tu carrera para alertas de apoyo'}
              </Txt>
              <Txt variant="footnote" color={c.secondary}>
                {myCareer
                  ? 'Te avisamos cuando alguien pida apoyo escolar en tu área.'
                  : 'Configura tu carrera en editar perfil o Apoyo Escolar para recibir avisos filtrados.'}
              </Txt>
            </View>
          </Card>
        </PressableScale>

        {/* Feed persistente de interacciones, anuncios escolares y apoyo de carrera */}
        {items.length > 0 ? (
          <View style={{ gap: space.sm }}>
            <Txt variant="footnote" color={c.secondary} style={{ fontWeight: '700', marginTop: space.xs }}>
              ACTIVIDAD RECIENTE
            </Txt>
            {items.map((item) => {
              const visual = notificationVisual(item.kind, c);
              const badge = reactionBadgeLabel(item.reaction);
              const isFresh = item.createdAt > initialReadAt;
              return (
                <PressableScale key={item.id} onPress={() => handleOpenNotification(item)} scaleTo={0.985}>
                  <Card
                    style={[
                      styles.rowCard,
                      isFresh && { borderColor: c.accentText, borderWidth: 1 },
                    ]}>
                    {item.actorAvatar || item.actorName ? (
                      <View>
                        <Avatar name={item.actorName} uri={item.actorAvatar} size={40} />
                        <View style={[styles.miniKindBadge, { backgroundColor: c.card, borderColor: c.separator }]}>
                          <View style={[styles.miniKindInner, { backgroundColor: visual.bg }]}>{visual.icon}</View>
                        </View>
                      </View>
                    ) : (
                      <View style={[styles.iconCircle, { backgroundColor: visual.bg }]}>{visual.icon}</View>
                    )}

                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={styles.titleRow}>
                        <Txt variant="headline" style={{ flex: 1, minWidth: 0 }} numberOfLines={2}>
                          {item.title}
                        </Txt>
                        {isFresh ? <View style={[styles.unreadDot, { backgroundColor: c.accentText }]} /> : null}
                        <IconButton
                          icon={<X size={15} color={c.tertiary} />}
                          label={`Quitar notificación: ${item.title}`}
                          variant="plain"
                          size={28}
                          onPress={() => void useNotifications.getState().dismissNotification(item.id)}
                        />
                      </View>
                      {item.body ? (
                        <Txt variant="footnote" color={c.secondary} numberOfLines={3}>
                          {item.body}
                        </Txt>
                      ) : null}
                      <View style={styles.metaRow}>
                        {badge ? <Chip label={badge} color={c.fill} /> : null}
                        {item.kind === 'academic_post' && item.career && UTSV_CAREERS[item.career] ? (
                          <Chip
                            label={`${UTSV_CAREERS[item.career].badge} ${UTSV_CAREERS[item.career].shortName}`}
                            color={c.accentFill}
                            textColor={c.accentText}
                          />
                        ) : null}
                        <Txt variant="caption" color={c.tertiary}>
                          {timeAgo(t.time, item.createdAt, now)}
                        </Txt>
                      </View>
                    </View>
                  </Card>
                </PressableScale>
              );
            })}
          </View>
        ) : null}

        {/* Reacciones en tu momento */}
        {own && totalReactions > 0 ? (
          <Card style={styles.rowCard}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,42,85,0.16)' }]}>
              <Heart size={20} color="#FF2A55" />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt variant="headline">
                {totalReactions} {totalReactions === 1 ? 'reacción en tu momento' : 'reacciones en tu momento'}
              </Txt>
              <View style={styles.chips}>
                {reactions.map((entry) => (
                  <Chip key={entry.type} label={`${REACTION_META[entry.type].label} (${entry.count})`} color={c.fill} />
                ))}
              </View>
              {peerReactors.length > 0 ? (
                <View style={styles.avatarRow}>
                  {peerReactors.slice(0, 4).map((peer) => (
                    <Avatar key={peer.id} name={peer.name} uri={peer.photoUrl} size={26} />
                  ))}
                  <Txt variant="caption" color={c.secondary}>
                    {peerReactors.map((p) => p.name.split(' ')[0]).slice(0, 3).join(', ')}
                  </Txt>
                </View>
              ) : null}
            </View>
          </Card>
        ) : null}

        {/* Seguidores y conexiones */}
        <PressableScale onPress={() => router.push('/find-friends')} scaleTo={0.98}>
          <Card style={styles.rowCard}>
            <View style={[styles.iconCircle, { backgroundColor: c.fill }]}>
              <UserPlus size={20} color={c.label} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="headline">Comunidad y seguidores</Txt>
              <Txt variant="footnote" color={c.secondary}>
                Tienes {followers} {followers === 1 ? 'seguidor' : 'seguidores'} y sigues a {following.length}. Toca para buscar amigos.
              </Txt>
            </View>
          </Card>
        </PressableScale>

        {items.length === 0 && !own && unreadChat === 0 && unreadDMs === 0 ? (
          <View style={styles.emptyNote}>
            <Bell size={22} color={c.tertiary} />
            <Txt variant="subhead" color={c.secondary} center>
              Aquí verás likes y comentarios de tus historias y publicaciones diarias, anuncios escolares y apoyo en tu carrera.
            </Txt>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniKindBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniKindInner: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  emptyNote: {
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
  },
});
