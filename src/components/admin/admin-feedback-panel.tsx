import { CheckCircle2, MessageSquare, Send, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { useNotifications } from '@/application/notifications-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useResponsive } from '@/application/use-responsive';
import { timeAgo } from '@/components/time-format';
import { Button, Card, Chip, ChoiceChip, IconButton, SearchField, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import {
  ADMIN_QUICK_REPLIES,
  FEEDBACK_CATEGORIES,
  formatFeedbackSummaryText,
  type FeedbackCategory,
  type FeedbackStatus,
  type FeedbackSubmission,
} from '@/domain/feedback';

type AdminFeedbackFilter = 'all' | FeedbackStatus;

type AdminFeedbackPanelProps = {
  items: FeedbackSubmission[];
  onReply: (
    item: FeedbackSubmission,
    replyText: string,
    adminName: string,
    status?: FeedbackStatus,
  ) => Promise<void>;
  onDelete: (feedbackId: string) => Promise<void>;
};

const STATUS_BADGES: Record<FeedbackStatus, { label: string; color: string; bg: string }> = {
  pending: { label: 'PENDIENTE', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.16)' },
  replied: { label: 'RESPONDIDO', color: '#0066FF', bg: 'rgba(0, 102, 255, 0.16)' },
  resolved: { label: 'RESUELTO', color: '#10B981', bg: 'rgba(16, 185, 129, 0.16)' },
};

/** Gestión del Buzón KISS dentro del Panel de Administración (PC, Tablet y Celular). */
export const AdminFeedbackPanel = ({ items, onReply, onDelete }: AdminFeedbackPanelProps) => {
  const c = usePalette();
  const { t } = useLang();
  const now = useNow(60_000);
  const { isCompact, isExtraLargeFont } = useResponsive();
  const student = useSession((s) => s.student);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminFeedbackFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<FeedbackCategory | 'all'>('all');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.authorName.toLowerCase().includes(q) ||
        formatFeedbackSummaryText(item).toLowerCase().includes(q) ||
        (item.authorCareer?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [categoryFilter, items, query, statusFilter]);

  const sendReply = async (item: FeedbackSubmission, customText?: string, nextStatus: FeedbackStatus = 'replied') => {
    const text = (customText ?? drafts[item.id] ?? item.adminReply ?? '').trim();
    if (!text) {
      toast.error('Escribe una respuesta o toca una respuesta rápida.');
      return;
    }
    setBusyId(item.id);
    try {
      const adminName = student?.name || 'Admin UTSV';
      await onReply(item, text, adminName, nextStatus);
      await useNotifications.getState().notify({
        kind: 'feedback_reply',
        recipientId: item.authorId,
        targetId: item.id,
        actorId: student?.uid || 'admin',
        actorName: adminName,
        actorAvatar: student?.photoUrl,
        title: '💬 Respuesta oficial a tu Buzón UTSV',
        body: text,
        targetRoute: '/feedback',
      });
      setDrafts((prev) => ({ ...prev, [item.id]: '' }));
      toast.success('Respuesta enviada al estudiante.');
    } catch {
      toast.error('No se pudo enviar la respuesta.');
    } finally {
      setBusyId(null);
    }
  };

  const cardWidth = isCompact && isExtraLargeFont ? '100%' : '100%';

  return (
    <View style={{ gap: space.lg }}>
      <Card style={{ gap: space.md }}>
        <View style={{ gap: 2 }}>
          <Txt variant="title3" style={{ fontWeight: '800' }}>
            Buzón de Quejas y Sugerencias ({filtered.length})
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            Responde con 1 toque o texto personalizado. Cada respuesta notifica al estudiante automáticamente (vigencia máx. 48 h).
          </Txt>
        </View>

        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Buscar por mensaje, alumno o carrera..."
          clearLabel="Borrar búsqueda"
        />

        <View style={styles.chipsRow}>
          <ChoiceChip label="Todos" selected={statusFilter === 'all'} onPress={() => setStatusFilter('all')} />
          <ChoiceChip label="Pendientes" selected={statusFilter === 'pending'} onPress={() => setStatusFilter('pending')} />
          <ChoiceChip label="Respondidos" selected={statusFilter === 'replied'} onPress={() => setStatusFilter('replied')} />
          <ChoiceChip label="Resueltos" selected={statusFilter === 'resolved'} onPress={() => setStatusFilter('resolved')} />
        </View>

        <View style={styles.chipsRow}>
          <ChoiceChip label="Todas categorías" selected={categoryFilter === 'all'} onPress={() => setCategoryFilter('all')} />
          {(Object.keys(FEEDBACK_CATEGORIES) as FeedbackCategory[]).map((catId) => {
            const meta = FEEDBACK_CATEGORIES[catId];
            return (
              <ChoiceChip
                key={catId}
                label={`${meta.emoji} ${meta.label}`}
                selected={categoryFilter === catId}
                onPress={() => setCategoryFilter(categoryFilter === catId ? 'all' : catId)}
              />
            );
          })}
        </View>
      </Card>

      {filtered.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: space.xxl, gap: space.xs }}>
          <MessageSquare size={28} color={c.secondary} />
          <Txt variant="subhead" color={c.secondary}>
            No hay elementos en el buzón para este filtro.
          </Txt>
        </Card>
      ) : (
        filtered.map((item) => {
          const cat = FEEDBACK_CATEGORIES[item.category] ?? FEEDBACK_CATEGORIES.suggestion;
          const badge = STATUS_BADGES[item.status] ?? STATUS_BADGES.pending;
          const draft = drafts[item.id] ?? '';
          const busy = busyId === item.id;
          return (
            <Card key={item.id} style={{ width: cardWidth, gap: space.md, borderColor: c.separator }}>
              <View style={styles.topRow}>
                <View style={styles.chipsRow}>
                  <Chip label={`${cat.emoji} ${cat.label}`} color={c.fill} />
                  <Chip label={badge.label} color={badge.bg} textColor={badge.color} />
                </View>
                <IconButton
                  icon={<Trash2 size={17} color={c.danger} />}
                  label="Eliminar envío del buzón"
                  size={34}
                  onPress={() => {
                    void onDelete(item.id)
                      .then(() => useNotifications.getState().purgeByTarget(item.id, 'feedback_reply'))
                      .then(() => toast.success('Registro eliminado del buzón.'));
                  }}
                />
              </View>

              <View style={{ gap: 2 }}>
                <Txt variant="headline" style={{ fontWeight: '800' }}>
                  {item.authorName}
                  {item.authorCareer ? ` · ${item.authorCareer}` : ''}
                  {item.authorSemester ? ` · ${item.authorSemester}` : ''}
                </Txt>
                <Txt variant="caption" color={c.tertiary}>
                  {timeAgo(t.time, item.createdAt, now)}
                </Txt>
              </View>

              <Txt variant="body" style={{ fontWeight: '600' }}>
                {formatFeedbackSummaryText(item)}
              </Txt>

              {item.adminReply ? (
                <View style={[styles.existingReply, { backgroundColor: c.tintFill, borderColor: c.tint }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={15} color={c.tint} />
                    <Txt variant="caption" color={c.tint} style={{ fontWeight: '800' }}>
                      Última respuesta ({item.repliedBy ?? 'Admin'})
                    </Txt>
                  </View>
                  <Txt variant="footnote">{item.adminReply}</Txt>
                </View>
              ) : null}

              <View style={{ gap: space.xs }}>
                <Txt variant="caption" color={c.secondary} style={{ fontWeight: '700' }}>
                  RESPUESTAS RÁPIDAS (1 TOQUE)
                </Txt>
                <View style={styles.chipsRow}>
                  {ADMIN_QUICK_REPLIES.map((quick) => (
                    <ChoiceChip
                      key={quick}
                      label={quick}
                      selected={draft === quick}
                      onPress={() => setDrafts((prev) => ({ ...prev, [item.id]: quick }))}
                    />
                  ))}
                </View>
              </View>

              <TextInput
                style={[styles.replyInput, { backgroundColor: c.fill, color: c.label, borderColor: c.separator }]}
                placeholder="Escribe una respuesta oficial..."
                placeholderTextColor={c.tertiary}
                value={draft}
                onChangeText={(val) => setDrafts((prev) => ({ ...prev, [item.id]: val }))}
                maxLength={500}
                multiline
              />

              <View style={styles.actionRow}>
                <Button
                  title="Responder al estudiante"
                  compact
                  loading={busy}
                  disabled={!draft.trim()}
                  icon={<Send size={15} color={c.onTint} />}
                  onPress={() => void sendReply(item, draft, 'replied')}
                />
                {item.status !== 'resolved' ? (
                  <Button
                    title="Marcar resuelto"
                    variant="secondary"
                    compact
                    loading={busy}
                    icon={<CheckCircle2 size={15} color="#10B981" />}
                    onPress={() =>
                      void sendReply(
                        item,
                        draft.trim() || item.adminReply || 'Tu caso fue marcado como resuelto por Administración UTSV.',
                        'resolved',
                      )
                    }
                  />
                ) : null}
              </View>
            </Card>
          );
        })
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  existingReply: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
  },
  replyInput: {
    minHeight: 68,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: space.md,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
});
