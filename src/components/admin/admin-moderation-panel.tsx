import { Image } from 'expo-image';
import { Bell, CheckCircle2, Flag, GraduationCap, MessageSquare, ShieldAlert, Sparkles, Trash2, XCircle } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAcademic } from '@/application/academic-store';
import { actionSheet } from '@/application/action-sheet-store';
import { useChat } from '@/application/chat-store';
import { useDirectory } from '@/application/directory-store';
import { useFeed } from '@/application/feed-store';
import { useNotifications } from '@/application/notifications-store';
import { useSession } from '@/application/session-store';
import { useStories } from '@/application/stories-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { timeAgo } from '@/components/time-format';
import { Avatar, Button, Card, Chip, ChoiceChip, IconButton, Txt } from '@/components/ui';
import { radius, space, system, usePalette } from '@/constants/theme';
import { UTSV_CAREERS } from '@/domain/academic-support';
import type { Moment } from '@/domain/moment';
import type { ContentReport } from '@/domain/ports';

type ModerationScope = 'reports' | 'moments' | 'stories' | 'academic' | 'chat' | 'announcements';

type AdminModerationPanelProps = {
  reports: ContentReport[];
  moments: Moment[];
  onResolveReport: (reportId: string, status: 'removed' | 'dismissed', adminUid: string) => Promise<void>;
  onDeleteReport: (reportId: string) => Promise<void>;
  onRemoveMoment: (moment: Moment) => Promise<void>;
};

/**
 * Centro unificado de Moderación de Flashly:
 * Cola de reportes, Momentos de hoy, Historias 24h, Apoyo Escolar, Chat del Campus y Comunicados.
 */
export const AdminModerationPanel = ({
  reports,
  moments,
  onResolveReport,
  onDeleteReport,
  onRemoveMoment,
}: AdminModerationPanelProps) => {
  const c = usePalette();
  const { t } = useLang();
  const now = useNow(30_000);
  const adminUid = useSession((s) => s.student?.uid ?? '');
  const people = useDirectory((s) => s.people);
  const stories = useStories((s) => s.stories);
  const academicPosts = useAcademic((s) => s.posts);
  const chatMessages = useChat((s) => s.messages);
  const allNotifications = useNotifications((s) => s.items);
  const announcements = useMemo(() => allNotifications.filter((n) => n.kind === 'announcement'), [allNotifications]);

  const [scope, setScope] = useState<ModerationScope>('reports');

  const nameOf = useMemo(() => {
    const map = new Map(people.map((p) => [p.id, p.name]));
    return (uid: string) => map.get(uid) ?? uid.slice(0, 10);
  }, [people]);

  const pendingReports = reports.filter((r) => r.status === 'pending').length;

  const confirmAction = (title: string, message: string, confirmLabel: string, run: () => Promise<void>) => {
    actionSheet.confirm({
      title,
      message,
      confirmLabel,
      cancelLabel: t.common.cancel,
      destructive: true,
      onConfirm: () => {
        void run().catch(() => toast.error('No se pudo completar la acción.'));
      },
    });
  };

  const handleTakedownReport = (rep: ContentReport) => {
    confirmAction(
      'Retirar contenido reportado',
      `Se borrará el contenido (${rep.kind}) de la plataforma y el reporte quedará resuelto.`,
      'Retirar y resolver',
      async () => {
        if (rep.kind === 'moment') {
          const m = moments.find((item) => item.id === rep.targetId);
          if (m) await onRemoveMoment(m);
          else await useFeed.getState().remove({
            id: rep.targetId,
            authorId: rep.authorId,
            authorName: nameOf(rep.authorId),
            back: 0,
            front: 0,
            caption: '',
            createdAt: rep.createdAt,
            late: false,
            likes: [],
          });
        } else if (rep.kind === 'story') {
          await useStories.getState().remove(rep.targetId);
        } else if (rep.kind === 'message') {
          await useChat.getState().remove(rep.targetId);
        }
        await onResolveReport(rep.id, 'removed', adminUid);
        toast.success('Contenido retirado y reporte cerrado.');
      },
    );
  };

  return (
    <View style={{ gap: space.lg }}>
      <View style={styles.scopeBar}>
        <ChoiceChip
          label={`Reportes (${pendingReports})`}
          selected={scope === 'reports'}
          onPress={() => setScope('reports')}
          icon={<Flag size={14} color={scope === 'reports' ? c.onTint : c.danger} />}
        />
        <ChoiceChip
          label={`Momentos (${moments.length})`}
          selected={scope === 'moments'}
          onPress={() => setScope('moments')}
          icon={<Sparkles size={14} color={scope === 'moments' ? c.onTint : c.accentText} />}
        />
        <ChoiceChip
          label={`Historias (${stories.length})`}
          selected={scope === 'stories'}
          onPress={() => setScope('stories')}
        />
        <ChoiceChip
          label={`Apoyo (${academicPosts.length})`}
          selected={scope === 'academic'}
          onPress={() => setScope('academic')}
          icon={<GraduationCap size={14} color={scope === 'academic' ? c.onTint : c.tint} />}
        />
        <ChoiceChip
          label={`Chat (${chatMessages.length})`}
          selected={scope === 'chat'}
          onPress={() => setScope('chat')}
          icon={<MessageSquare size={14} color={scope === 'chat' ? c.onTint : c.tint} />}
        />
        <ChoiceChip
          label={`Alertas (${announcements.length})`}
          selected={scope === 'announcements'}
          onPress={() => setScope('announcements')}
          icon={<Bell size={14} color={scope === 'announcements' ? c.onTint : c.tint} />}
        />
      </View>

      {scope === 'reports' ? (
        <Card style={{ gap: space.md }}>
          <View style={styles.sectionHead}>
            <ShieldAlert size={20} color={pendingReports > 0 ? c.danger : c.accentText} />
            <View style={{ flex: 1 }}>
              <Txt variant="title3" style={{ fontWeight: '800' }}>
                Cola de reportes comunitarios
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                Al acumular 3 reportes únicos o un retiro manual, la publicación desaparece del campus.
              </Txt>
            </View>
          </View>

          {reports.length === 0 ? (
            <Txt variant="subhead" color={c.secondary} style={{ paddingVertical: space.lg }}>
              Sin reportes pendientes ni históricos. La comunidad está tranquila.
            </Txt>
          ) : (
            <View style={{ gap: space.sm }}>
              {reports.map((rep) => {
                const isPending = rep.status === 'pending';
                const targetMoment = rep.kind === 'moment' ? moments.find((m) => m.id === rep.targetId) : undefined;
                const targetChat = rep.kind === 'message' ? chatMessages.find((m) => m.id === rep.targetId) : undefined;
                const targetStory = rep.kind === 'story' ? stories.find((s) => s.id === rep.targetId) : undefined;
                const previewText = targetMoment?.caption || targetChat?.text || targetStory?.caption || `ID: ${rep.targetId}`;

                return (
                  <View key={rep.id} style={[styles.itemBox, { backgroundColor: c.fill, borderColor: isPending ? c.danger : c.separator }]}>
                    <View style={styles.itemRow}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={styles.tagLine}>
                          <Chip
                            label={rep.kind.toUpperCase()}
                            color={c.card}
                            textColor={c.label}
                          />
                          <Chip
                            label={rep.status === 'pending' ? 'PENDIENTE' : rep.status === 'removed' ? 'RETIRADO' : 'DESCARTADO'}
                            color={isPending ? 'rgba(239,68,68,0.16)' : c.accentFill}
                            textColor={isPending ? c.danger : c.accentText}
                          />
                          <Txt variant="caption" color={c.secondary}>
                            {timeAgo(t.time, rep.createdAt, now)}
                          </Txt>
                        </View>
                        <Txt variant="subhead" style={{ fontWeight: '700' }}>
                          Autor: {nameOf(rep.authorId)} · Reportó: {nameOf(rep.reportedBy)}
                        </Txt>
                        <Txt variant="footnote" color={c.secondary} numberOfLines={2}>
                          {previewText}
                        </Txt>
                      </View>
                    </View>

                    <View style={styles.actionsWrap}>
                      {isPending ? (
                        <>
                          <Button
                            title="Retirar contenido"
                            variant="destructive"
                            compact
                            icon={<Trash2 size={14} color={c.danger} />}
                            onPress={() => handleTakedownReport(rep)}
                          />
                          <Button
                            title="Descartar"
                            variant="secondary"
                            compact
                            icon={<XCircle size={14} color={c.label} />}
                            onPress={() =>
                              void onResolveReport(rep.id, 'dismissed', adminUid)
                                .then(() => toast.info('Reporte descartado'))
                                .catch(() => toast.error('No se pudo actualizar'))
                            }
                          />
                        </>
                      ) : (
                        <Button
                          title="Borrar registro"
                          variant="plain"
                          compact
                          icon={<Trash2 size={14} color={c.secondary} />}
                          onPress={() =>
                            void onDeleteReport(rep.id)
                              .then(() => toast.success('Registro limpio'))
                              .catch(() => toast.error('No se pudo borrar'))
                          }
                        />
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </Card>
      ) : null}

      {scope === 'moments' ? (
        <Card style={{ gap: space.md }}>
          <Txt variant="title3" style={{ fontWeight: '800' }}>
            Momentos de hoy ({moments.length})
          </Txt>
          {moments.length === 0 ? (
            <Txt variant="subhead" color={c.secondary}>
              No hay momentos activos visibles en la ventana actual.
            </Txt>
          ) : (
            <View style={{ gap: space.sm }}>
              {moments.map((m) => (
                <View key={m.id} style={[styles.itemBox, { backgroundColor: c.fill, borderColor: c.separator }]}>
                  <View style={styles.itemRow}>
                    <Image source={m.back} style={styles.thumb} contentFit="cover" />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt variant="headline" style={{ fontWeight: '700' }}>
                        {m.authorName}
                      </Txt>
                      <Txt variant="caption" color={c.secondary}>
                        {m.authorGroup ?? 'Sin grupo'} · {timeAgo(t.time, m.createdAt, now)} {m.location ? `· ${m.location}` : ''}
                      </Txt>
                      <Txt variant="footnote" color={c.secondary} numberOfLines={2}>
                        {m.caption || 'Sin descripción escrita'} · ❤️ {m.likes.length}
                      </Txt>
                    </View>
                    <IconButton
                      icon={<Trash2 size={18} color={c.danger} />}
                      label={`Eliminar momento de ${m.authorName}`}
                      variant="plain"
                      size={36}
                      onPress={() =>
                        confirmAction(
                          t.today.adminDeleteTitle,
                          `Se eliminará el momento de ${m.authorName} del feed de todo el campus.`,
                          t.common.delete,
                          async () => {
                            await onRemoveMoment(m);
                            toast.success('Momento eliminado por administración.');
                          },
                        )
                      }
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </Card>
      ) : null}

      {scope === 'stories' ? (
        <Card style={{ gap: space.md }}>
          <Txt variant="title3" style={{ fontWeight: '800' }}>
            Historias activas 24h ({stories.length})
          </Txt>
          {stories.length === 0 ? (
            <Txt variant="subhead" color={c.secondary}>
              No hay historias activas en este momento.
            </Txt>
          ) : (
            <View style={{ gap: space.sm }}>
              {stories.map((st) => (
                <View key={st.id} style={[styles.itemBox, { backgroundColor: c.fill, borderColor: c.separator }]}>
                  <View style={styles.itemRow}>
                    <Avatar name={st.authorName} uri={st.authorAvatar} size={40} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt variant="headline" style={{ fontWeight: '700' }}>
                        {st.authorName}
                      </Txt>
                      <Txt variant="caption" color={c.secondary}>
                        {timeAgo(t.time, st.createdAt, now)} · {st.views.length} vistas · {st.commentsCount ?? 0} comentarios
                      </Txt>
                      <Txt variant="footnote" color={c.secondary} numberOfLines={2}>
                        {st.caption || (st.mediaUri.startsWith('https://flashly.local/text') ? 'Historia de texto' : 'Historia con foto')}
                      </Txt>
                    </View>
                    <IconButton
                      icon={<Trash2 size={18} color={c.danger} />}
                      label={`Eliminar historia de ${st.authorName}`}
                      variant="plain"
                      size={36}
                      onPress={() =>
                        confirmAction(
                          '¿Eliminar historia?',
                          `Se quitará la historia de ${st.authorName} para todo el campus.`,
                          'Eliminar',
                          async () => {
                            await useStories.getState().remove(st.id);
                            toast.success('Historia eliminada.');
                          },
                        )
                      }
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </Card>
      ) : null}

      {scope === 'academic' ? (
        <Card style={{ gap: space.md }}>
          <Txt variant="title3" style={{ fontWeight: '800' }}>
            Moderación de Apoyo Escolar ({academicPosts.length})
          </Txt>
          {academicPosts.length === 0 ? (
            <Txt variant="subhead" color={c.secondary}>
              Aún no hay publicaciones académicas.
            </Txt>
          ) : (
            <View style={{ gap: space.sm }}>
              {academicPosts.map((post) => (
                <View key={post.id} style={[styles.itemBox, { backgroundColor: c.fill, borderColor: c.separator }]}>
                  <View style={styles.itemRow}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={styles.tagLine}>
                        <Chip label={UTSV_CAREERS[post.career]?.shortName ?? post.career} color={c.accentFill} textColor={c.accentText} />
                        <Chip label={post.solved ? 'RESUELTO' : 'ABIERTA'} color={c.card} textColor={post.solved ? system.green : c.secondary} />
                      </View>
                      <Txt variant="headline" style={{ fontWeight: '700' }}>
                        {post.title}
                      </Txt>
                      <Txt variant="footnote" color={c.secondary} numberOfLines={2}>
                        {post.authorName}: {post.description}
                      </Txt>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                      {!post.solved ? (
                        <IconButton
                          icon={<CheckCircle2 size={18} color={system.green} />}
                          label={`Marcar resuelta: ${post.title}`}
                          variant="plain"
                          size={34}
                          onPress={() =>
                            void useAcademic
                              .getState()
                              .closePost({
                                post,
                                solved: true,
                                deleteAfter: false,
                                actor: { uid: adminUid, name: 'Administración' },
                              })
                              .then(() => toast.success('Marcada como resuelta.'))
                          }
                        />
                      ) : null}
                      <IconButton
                        icon={<Trash2 size={18} color={c.danger} />}
                        label={`Eliminar publicación ${post.title}`}
                        variant="plain"
                        size={34}
                        onPress={() =>
                          confirmAction(
                            '¿Eliminar duda académica?',
                            `Se quitará "${post.title}" y sus respuestas permanentemente.`,
                            'Eliminar',
                            async () => {
                              await useAcademic.getState().deletePost(post.id);
                              toast.success('Publicación académica eliminada.');
                            },
                          )
                        }
                      />
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </Card>
      ) : null}

      {scope === 'chat' ? (
        <Card style={{ gap: space.md }}>
          <Txt variant="title3" style={{ fontWeight: '800' }}>
            Chat Global en vivo (24h · {chatMessages.length} msgs)
          </Txt>
          {chatMessages.length === 0 ? (
            <Txt variant="subhead" color={c.secondary}>
              No hay mensajes recientes en el chat del campus.
            </Txt>
          ) : (
            <View style={{ gap: space.sm }}>
              {chatMessages.slice(0, 60).map((msg) => (
                <View key={msg.id} style={[styles.itemBox, { backgroundColor: c.fill, borderColor: c.separator }]}>
                  <View style={styles.itemRow}>
                    <Avatar name={msg.authorName} uri={msg.authorPhoto} size={34} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt variant="subhead" style={{ fontWeight: '700' }}>
                        {msg.authorName} · <Txt variant="caption" color={c.secondary}>{timeAgo(t.time, msg.createdAt, now)}</Txt>
                      </Txt>
                      <Txt variant="footnote" color={c.secondary} numberOfLines={3}>
                        {msg.text}
                      </Txt>
                    </View>
                    <IconButton
                      icon={<Trash2 size={17} color={c.danger} />}
                      label={`Borrar mensaje de ${msg.authorName}`}
                      variant="plain"
                      size={34}
                      onPress={() =>
                        confirmAction(
                          t.chat.deleteTitle,
                          `Se borrará el mensaje de ${msg.authorName} para todo el campus.`,
                          t.common.delete,
                          async () => {
                            await useChat.getState().remove(msg.id);
                            toast.success(t.chat.deleted);
                          },
                        )
                      }
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </Card>
      ) : null}

      {scope === 'announcements' ? (
        <Card style={{ gap: space.md }}>
          <Txt variant="title3" style={{ fontWeight: '800' }}>
            Comunicados globales emitidos ({announcements.length})
          </Txt>
          {announcements.length === 0 ? (
            <Txt variant="subhead" color={c.secondary}>
              Aún no hay comunicados globales emitidos. Puedes enviarlos desde Resumen.
            </Txt>
          ) : (
            <View style={{ gap: space.sm }}>
              {announcements.map((item) => (
                <View key={item.id} style={[styles.itemBox, { backgroundColor: c.fill, borderColor: c.separator }]}>
                  <View style={styles.itemRow}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Txt variant="headline" style={{ fontWeight: '700' }}>
                        {item.title}
                      </Txt>
                      <Txt variant="footnote" color={c.secondary}>
                        {item.body}
                      </Txt>
                      <Txt variant="caption" color={c.secondary}>
                        Por {item.actorName} · {timeAgo(t.time, item.createdAt, now)}
                      </Txt>
                    </View>
                    <IconButton
                      icon={<Trash2 size={17} color={c.danger} />}
                      label={`Eliminar alerta ${item.title}`}
                      variant="plain"
                      size={34}
                      onPress={() =>
                        confirmAction(
                          '¿Retirar comunicado?',
                          `Se quitará "${item.title}" del historial de notificaciones.`,
                          'Eliminar',
                          async () => {
                            await useNotifications.getState().remove(item.id);
                            toast.success('Comunicado retirado.');
                          },
                        )
                      }
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </Card>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  scopeBar: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space.md, minWidth: 0 },
  itemBox: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.sm,
    minWidth: 0,
    width: '100%',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minWidth: 0,
  },
  tagLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  thumb: {
    width: 52,
    height: 64,
    borderRadius: radius.sm,
    backgroundColor: '#111827',
  },
});
