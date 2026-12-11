import { router } from 'expo-router';
import { CheckCircle2, Clock3, MessageSquarePlus, Send, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNotifications } from '@/application/notifications-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useNow } from '@/application/use-now';
import { useResponsive } from '@/application/use-responsive';
import { timeAgo } from '@/components/time-format';
import { Button, Card, Chip, ChoiceChip, IconButton, PressableScale, SheetHeader, SpeakButton, Txt } from '@/components/ui';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';
import { useLang } from '@/application/use-lang';
import { radius, space, usePalette } from '@/constants/theme';
import { UTSV_CAREERS } from '@/domain/academic-support';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_CATEGORY_IDS,
  FEEDBACK_QUICK_PRESETS,
  feedbackDraftSchema,
  formatFeedbackSummaryText,
  type FeedbackCategory,
  type FeedbackStatus,
  type FeedbackSubmission,
} from '@/domain/feedback';
import { formatSemesterLabel } from '@/domain/student';
import { parseOrThrow } from '@/domain/validation';
import { services } from '@/infrastructure/container';

const STATUS_STYLE: Record<FeedbackStatus, { label: string; color: string; bg: string }> = {
  pending: { label: 'En revisión', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' },
  replied: { label: 'Respondido', color: '#0066FF', bg: 'rgba(0, 102, 255, 0.14)' },
  resolved: { label: 'Resuelto', color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)' },
};

/**
 * Buzón de Quejas y Sugerencias KISS ("anti-tontos"):
 * 1) Elige categoría visual -> 2) Elige opción rápida o escribe nota corta -> Enviar.
 */
export default function FeedbackScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const now = useNow(60_000);
  const { horizontalPadding, isCompact, isExtraLargeFont, shellStyle } = useResponsive();
  const kb = useAndroidKeyboardPadding(insets.bottom, { isModal: true });
  const student = useSession((s) => s.student);

  const [category, setCategory] = useState<FeedbackCategory>('suggestion');
  const [presetTopic, setPresetTopic] = useState<string | undefined>(FEEDBACK_QUICK_PRESETS.suggestion[0]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [submissions, setSubmissions] = useState<FeedbackSubmission[]>([]);

  useEffect(() => {
    if (!student?.uid) return;
    return services.feedback.observeOwn(
      student.uid,
      setSubmissions,
      () => undefined,
    );
  }, [student?.uid]);

  const handleSelectCategory = (next: FeedbackCategory) => {
    setCategory(next);
    setPresetTopic(FEEDBACK_QUICK_PRESETS[next][0]);
  };

  const handleSubmit = async () => {
    if (!student) {
      toast.error('Inicia sesión para enviar un comentario.');
      return;
    }
    setSending(true);
    try {
      const valid = parseOrThrow(feedbackDraftSchema, {
        category,
        presetTopic,
        message,
      });
      await services.feedback.submit({
        category: valid.category,
        presetTopic: valid.presetTopic,
        message: valid.message,
        authorId: student.uid,
        authorName: student.name || 'Estudiante UTSV',
        authorCareer: student.career ? UTSV_CAREERS[student.career]?.shortName : undefined,
        authorSemester: formatSemesterLabel(student.semester),
      });
      setMessage('');
      toast.success('¡Enviado! Revisaremos tu mensaje muy pronto.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo enviar al buzón.');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (item: FeedbackSubmission) => {
    await services.feedback.remove(item.id).catch(() => undefined);
    await useNotifications.getState().purgeByTarget(item.id, 'feedback_reply');
    toast.success('Envío eliminado del buzón.');
  };

  const cardWidth = isCompact && isExtraLargeFont ? '100%' : '48%';
  const presets = FEEDBACK_QUICK_PRESETS[category];
  const canSubmit = Boolean(presetTopic?.trim()) || message.trim().length >= 4;

  return (
    <KeyboardAvoidingView onLayout={kb.onLayout} style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SheetHeader
        title="Buzón Flashly"
        subtitle="Quejas y sugerencias en 2 toques"
        onClose={() => router.back()}
        closeLabel={t.common.close}
      />

      <ScrollView
        contentContainerStyle={[
          shellStyle(860),
          { paddingHorizontal: horizontalPadding, paddingTop: space.md, paddingBottom: insets.bottom + space.xxxl + kb.paddingBottom, gap: space.lg },
        ]}
        keyboardShouldPersistTaps="handled">
        <Card style={{ gap: space.lg }}>
          <View style={styles.introRow}>
            <View style={[styles.introIcon, { backgroundColor: c.tintFill }]}>
              <MessageSquarePlus size={20} color={c.tint} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Txt variant="headline" style={{ fontWeight: '800' }}>
                Paso 1 · ¿Sobre qué nos escribes?
              </Txt>
              <Txt variant="footnote" color={c.secondary}>
                Solo elige una tarjeta y toca Enviar. Escribir texto es totalmente opcional.
              </Txt>
            </View>
          </View>

          <View style={styles.categoryGrid}>
            {FEEDBACK_CATEGORY_IDS.map((id) => {
              const meta = FEEDBACK_CATEGORIES[id];
              const active = category === id;
              return (
                <PressableScale
                  key={id}
                  onPress={() => handleSelectCategory(id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.categoryCard,
                    {
                      width: cardWidth,
                      backgroundColor: active ? c.tintFill : c.fill,
                      borderColor: active ? meta.color : c.separator,
                    },
                  ]}>
                  <Txt variant="title2">{meta.emoji}</Txt>
                  <Txt variant="headline" style={{ fontWeight: '800' }}>
                    {meta.label}
                  </Txt>
                  <Txt variant="caption" color={c.secondary}>
                    {meta.hint}
                  </Txt>
                </PressableScale>
              );
            })}
          </View>

          <View style={{ gap: space.xs }}>
            <Txt variant="headline" style={{ fontWeight: '800' }}>
              Paso 2 · Elige un motivo rápido
            </Txt>
            <View style={styles.presetsWrap}>
              {presets.map((topic) => (
                <ChoiceChip
                  key={topic}
                  label={topic}
                  selected={presetTopic === topic}
                  onPress={() => setPresetTopic(presetTopic === topic ? undefined : topic)}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: space.xs }}>
            <Txt variant="footnote" color={c.secondary} style={{ fontWeight: '700' }}>
              DETALLE ADICIONAL (OPCIONAL)
            </Txt>
            <TextInput
              style={[styles.textArea, { backgroundColor: c.fill, color: c.label, borderColor: c.separator }]}
              placeholder="Si quieres agregar qué pantalla fue o algún detalle extra..."
              placeholderTextColor={c.tertiary}
              multiline
              maxLength={500}
              value={message}
              onChangeText={setMessage}
            />
          </View>

          <Button
            title={sending ? 'Enviando...' : 'Enviar ahora'}
            onPress={() => void handleSubmit()}
            loading={sending}
            disabled={!canSubmit}
            icon={<Send size={18} color={c.onTint} />}
          />
        </Card>

        {/* Historial personal y respuestas oficiales */}
        <View style={{ gap: space.sm }}>
          <View style={styles.sectionHead}>
            <Txt variant="title3" style={{ fontWeight: '800' }}>
              Tus envíos y respuestas ({submissions.length})
            </Txt>
            <Txt variant="caption" color={c.secondary}>
              Privado entre tú y Administración
            </Txt>
          </View>

          {submissions.length === 0 ? (
            <Card style={{ alignItems: 'center', paddingVertical: space.xl, gap: space.xs }}>
              <Clock3 size={24} color={c.secondary} />
              <Txt variant="subhead" color={c.secondary}>
                Aún no envías reportes o sugerencias.
              </Txt>
              <Txt variant="caption" color={c.tertiary} center>
                Cuando el equipo responda, verás su mensaje oficial aquí y en tus notificaciones.
              </Txt>
            </Card>
          ) : (
            submissions.map((item) => {
              const cat = FEEDBACK_CATEGORIES[item.category] ?? FEEDBACK_CATEGORIES.suggestion;
              const statusMeta = STATUS_STYLE[item.status] ?? STATUS_STYLE.pending;
              const summary = formatFeedbackSummaryText(item);
              return (
                <Card key={item.id} style={{ gap: space.sm, borderColor: item.adminReply ? c.tint : c.separator }}>
                  <View style={styles.itemTop}>
                    <View style={styles.itemBadges}>
                      <Chip label={`${cat.emoji} ${cat.label}`} color={c.fill} />
                      <Chip label={statusMeta.label} color={statusMeta.bg} textColor={statusMeta.color} />
                    </View>
                    <View style={styles.itemBadges}>
                      <SpeakButton
                        id={`fb-${item.id}`}
                        text={`${cat.label}. ${summary}. ${item.adminReply ? `Respuesta oficial: ${item.adminReply}` : 'En revisión.'}`}
                      />
                      <IconButton
                        icon={<Trash2 size={16} color={c.danger} />}
                        label="Eliminar envío"
                        size={30}
                        onPress={() => void handleDelete(item)}
                      />
                    </View>
                  </View>

                  <Txt variant="body" style={{ fontWeight: '600' }}>
                    {summary}
                  </Txt>
                  <Txt variant="caption" color={c.tertiary}>
                    Enviado {timeAgo(t.time, item.createdAt, now)}
                  </Txt>

                  {item.adminReply ? (
                    <View style={[styles.replyBox, { backgroundColor: c.tintFill, borderColor: c.tint }]}>
                      <View style={styles.replyHeader}>
                        <CheckCircle2 size={15} color={c.tint} />
                        <Txt variant="caption" color={c.tint} style={{ fontWeight: '800', flex: 1 }}>
                          Respuesta oficial{item.repliedBy ? ` · ${item.repliedBy}` : ''}
                        </Txt>
                      </View>
                      <Txt variant="subhead">{item.adminReply}</Txt>
                    </View>
                  ) : null}
                </Card>
              );
            })
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  introRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  introIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  categoryCard: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    gap: 3,
    minWidth: 0,
  },
  presetsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  textArea: {
    minHeight: 88,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: space.md,
    textAlignVertical: 'top',
    fontSize: 15,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  itemBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  replyBox: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
    marginTop: 2,
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
