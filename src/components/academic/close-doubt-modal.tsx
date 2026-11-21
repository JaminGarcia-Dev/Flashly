import { Award, CheckCircle2, Search, Sparkles, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAcademic } from '@/application/academic-store';
import { useDirectory } from '@/application/directory-store';
import { toast } from '@/application/toast-store';
import { useResponsive } from '@/application/use-responsive';
import { Avatar, Button, Card, Chip, IconButton, PressableScale, Txt, VerifiedBadge } from '@/components/ui';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';
import { brand, radius, space, system, usePalette } from '@/constants/theme';
import { ACADEMIC_REWARD_POINTS, type AcademicComment, type AcademicPost } from '@/domain/academic-support';
import type { Student } from '@/domain/student';
import { services } from '@/infrastructure/container';

type CloseDoubtModalProps = {
  post: AcademicPost;
  student: Student;
  onClose: () => void;
};

type HelperCandidate = {
  uid: string;
  name: string;
  avatar?: string;
  group?: string;
  isAdmin?: boolean;
  repliedHere: boolean;
};

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/**
 * Encuesta de cierre de duda en Apoyo Escolar:
 * pregunta si se resolvió, permite elegir qué compañero ayudó, otorga recompensa y elimina/resuelve el post.
 */
export const CloseDoubtModal = ({ post, student, onClose }: CloseDoubtModalProps) => {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { modalTopPadding } = useResponsive();
  const kb = useAndroidKeyboardPadding(insets.bottom, { isModal: true });
  const people = useDirectory((s) => s.people);

  const [resolved, setResolved] = useState<boolean | null>(null);
  const [comments, setComments] = useState<AcademicComment[]>([]);
  const [search, setSearch] = useState('');
  const [selectedHelper, setSelectedHelper] = useState<HelperCandidate | null>(null);
  const [selfResolved, setSelfResolved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return services.academic.observeComments(
      post.id,
      (list) => setComments(list),
      () => undefined,
    );
  }, [post.id]);

  const candidates = useMemo<HelperCandidate[]>(() => {
    const byId = new Map<string, HelperCandidate>();
    for (const comment of comments) {
      if (!comment.authorId || comment.authorId === student.uid) continue;
      if (!byId.has(comment.authorId)) {
        const peer = people.find((p) => p.id === comment.authorId);
        byId.set(comment.authorId, {
          uid: comment.authorId,
          name: comment.authorName || peer?.name || 'Compañero UTSV',
          avatar: comment.authorAvatar ?? peer?.photoUrl,
          group: peer?.group,
          isAdmin: peer?.isAdmin === true,
          repliedHere: true,
        });
      }
    }
    for (const person of people) {
      if (!person.id || person.id === student.uid || !person.name.trim()) continue;
      if (!byId.has(person.id)) {
        byId.set(person.id, {
          uid: person.id,
          name: person.name,
          avatar: person.photoUrl,
          group: person.group,
          isAdmin: person.isAdmin === true,
          repliedHere: false,
        });
      }
    }

    const q = normalize(search);
    const list = [...byId.values()].filter(
      (item) => !q || normalize(item.name).includes(q) || normalize(item.group ?? '').includes(q),
    );
    return list.sort((a, b) => Number(b.repliedHere) - Number(a.repliedHere) || a.name.localeCompare(b.name));
  }, [comments, people, student.uid, search]);

  const submitClose = async (deleteAfter: boolean) => {
    if (submitting || resolved === null) return;
    if (resolved && !selectedHelper && !selfResolved) {
      toast.info('Selecciona qué compañero te ayudó o elige "La resolví por mi cuenta".');
      return;
    }

    setSubmitting(true);
    try {
      await useAcademic.getState().closePost({
        post,
        solved: resolved,
        deleteAfter,
        helper: resolved && selectedHelper ? { uid: selectedHelper.uid, name: selectedHelper.name } : undefined,
        actor: student,
      });

      if (resolved && selectedHelper) {
        toast.success(`🏆 Recompensa (+${ACADEMIC_REWARD_POINTS} pts) enviada a ${selectedHelper.name}`);
      } else if (deleteAfter) {
        toast.success('Duda cerrada y eliminada del muro');
      } else {
        toast.success('Duda marcada como resuelta');
      }
      onClose();
    } catch {
      toast.error('No se pudo completar el cierre de la duda');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View onLayout={kb.onLayout} style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[
            styles.container,
            {
              backgroundColor: c.background,
              paddingTop: modalTopPadding,
              paddingBottom: kb.paddingBottom,
            },
          ]}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Txt variant="title3" style={{ fontWeight: '800' }}>
                Cerrar duda
              </Txt>
              <Txt variant="footnote" color={c.secondary} numberOfLines={1}>
                {post.title}
              </Txt>
            </View>
            <IconButton icon={<X size={20} color={c.label} />} label="Cerrar" variant="fill" size={38} onPress={onClose} />
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
            {/* Pregunta 1 */}
            <View style={styles.section}>
              <Txt variant="headline">1. ¿Tu duda fue resuelta?</Txt>
              <View style={styles.choiceRow}>
                <PressableScale
                  onPress={() => setResolved(true)}
                  style={[
                    styles.choiceCard,
                    {
                      backgroundColor: resolved === true ? 'rgba(16, 185, 129, 0.14)' : c.card,
                      borderColor: resolved === true ? system.green : c.separator,
                    },
                  ]}>
                  <CheckCircle2 size={20} color={resolved === true ? system.green : c.secondary} />
                  <Txt variant="subhead" style={{ fontWeight: '700', color: resolved === true ? system.green : c.label }}>
                    Sí, fue resuelta
                  </Txt>
                </PressableScale>

                <PressableScale
                  onPress={() => {
                    setResolved(false);
                    setSelectedHelper(null);
                    setSelfResolved(false);
                  }}
                  style={[
                    styles.choiceCard,
                    {
                      backgroundColor: resolved === false ? c.fill : c.card,
                      borderColor: resolved === false ? c.label : c.separator,
                    },
                  ]}>
                  <Trash2 size={20} color={resolved === false ? c.label : c.secondary} />
                  <Txt variant="subhead" style={{ fontWeight: '700', color: resolved === false ? c.label : c.secondary }}>
                    No, cerrarla igual
                  </Txt>
                </PressableScale>
              </View>
            </View>

            {/* Pregunta 2: Solo si se resolvió */}
            {resolved === true ? (
              <View style={styles.section}>
                <Txt variant="headline">2. ¿Por qué usuario fue resuelta?</Txt>
                <Txt variant="footnote" color={c.secondary}>
                  Elige al compañero de tu lista para darle su recompensa de Mentor UTSV.
                </Txt>

                <PressableScale
                  onPress={() => {
                    setSelfResolved(true);
                    setSelectedHelper(null);
                  }}
                  style={[
                    styles.selfOption,
                    {
                      backgroundColor: selfResolved ? c.accentFill : c.card,
                      borderColor: selfResolved ? c.accentText : c.separator,
                    },
                  ]}>
                  <Sparkles size={16} color={selfResolved ? c.accentText : c.secondary} />
                  <Txt variant="subhead" style={{ fontWeight: '600', color: selfResolved ? c.accentText : c.label, flex: 1 }}>
                    Nadie / La resolví por mi cuenta
                  </Txt>
                </PressableScale>

                <View style={[styles.searchBox, { backgroundColor: c.card, borderColor: c.separator }]}>
                  <Search size={16} color={c.secondary} />
                  <TextInput
                    style={[styles.searchInput, { color: c.label }]}
                    placeholder="Buscar compañero por nombre o grupo..."
                    placeholderTextColor={c.tertiary}
                    value={search}
                    onChangeText={setSearch}
                  />
                </View>

                <View style={[styles.userList, { backgroundColor: c.card, borderColor: c.separator }]}>
                  {candidates.length === 0 ? (
                    <View style={styles.emptyUsers}>
                      <Txt variant="footnote" color={c.secondary} center>
                        No encontramos compañeros con ese nombre.
                      </Txt>
                    </View>
                  ) : (
                    candidates.slice(0, 30).map((person, index) => {
                      const active = selectedHelper?.uid === person.uid;
                      return (
                        <PressableScale
                          key={person.uid}
                          onPress={() => {
                            setSelectedHelper(person);
                            setSelfResolved(false);
                          }}
                          style={[
                            styles.userRow,
                            active && { backgroundColor: c.accentFill },
                            index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.separator },
                          ]}>
                          <Avatar name={person.name} uri={person.avatar} size={36} />
                          <View style={{ flex: 1, gap: 2 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                              <Txt variant="subhead" style={{ fontWeight: '700' }} numberOfLines={1}>
                                {person.name}
                              </Txt>
                              {person.isAdmin ? <VerifiedBadge size={14} /> : null}
                            </View>
                            {person.group ? (
                              <Txt variant="caption" color={c.secondary} numberOfLines={1}>
                                {person.group}
                              </Txt>
                            ) : null}
                          </View>
                          {person.repliedHere ? (
                            <Chip label="Respondió" color="rgba(16, 185, 129, 0.16)" textColor={system.green} />
                          ) : null}
                          {active ? <CheckCircle2 size={18} color={c.accentText} /> : null}
                        </PressableScale>
                      );
                    })
                  )}
                </View>

                {selectedHelper ? (
                  <Card style={[styles.rewardCard, { backgroundColor: 'rgba(212, 255, 0, 0.12)', borderColor: brand.volt }]}>
                    <Award size={22} color={c.scheme === 'dark' ? brand.volt : c.accentText} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt variant="subhead" style={{ fontWeight: '800' }}>
                        Recompensa para {selectedHelper.name}
                      </Txt>
                      <Txt variant="caption" color={c.secondary}>
                        Se acreditarán +{ACADEMIC_REWARD_POINTS} pts Mentor UTSV y una insignia/notificación de reconocimiento.
                      </Txt>
                    </View>
                  </Card>
                ) : null}
              </View>
            ) : null}

            {/* Botones de acción */}
            {resolved !== null ? (
              <View style={styles.actions}>
                <Button
                  title={submitting ? 'Procesando...' : 'Cerrar y borrar duda'}
                  variant="primary"
                  loading={submitting}
                  icon={<Trash2 size={16} color={c.onTint} />}
                  onPress={() => void submitClose(true)}
                />
                {resolved ? (
                  <Button
                    title="Marcar como RESUELTA y conservar"
                    variant="secondary"
                    disabled={submitting}
                    onPress={() => void submitClose(false)}
                  />
                ) : null}
              </View>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingBottom: space.md,
  },
  scroll: {
    padding: space.xl,
    gap: space.xl,
    paddingBottom: space.xxxl,
  },
  section: {
    gap: space.sm,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: space.sm,
  },
  choiceCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  selfOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    height: 42,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  userList: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  emptyUsers: {
    padding: space.lg,
  },
  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
  },
  actions: {
    gap: space.sm,
    marginTop: space.sm,
  },
});
