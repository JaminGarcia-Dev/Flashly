import { router } from 'expo-router';
import { Bell, CheckCircle2, ChevronLeft, FileText, Link as LinkIcon, MessageSquare, Plus, Send, Sticker, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAcademic } from '@/application/academic-store';
import { actionSheet } from '@/application/action-sheet-store';
import { useDirectory } from '@/application/directory-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useNow } from '@/application/use-now';
import { useResponsive } from '@/application/use-responsive';
import { CloseDoubtModal } from '@/components/academic/close-doubt-modal';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';
import { StampPicker } from '@/components/stamps/stamp-picker';
import { StampView } from '@/components/stamps/stamp-view';
import { timeAgo } from '@/components/time-format';
import { Avatar, Button, Card, Chip, ConfirmOverlay, IconButton, PixelCap, PressableScale, SpeakButton, Txt, VerifiedBadge } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import {
  ACADEMIC_AUDIENCE_IDS,
  ACADEMIC_AUDIENCES,
  filterAcademicPosts,
  matchCareerFromGroup,
  UTSV_CAREERS,
  type AcademicAudience,
  type AcademicComment,
  type AcademicPost,
  type UtsvCareer,
} from '@/domain/academic-support';
import { getStampIdFromText, isStampMessage, type FlashStamp } from '@/domain/flash-stamp';
import { formatSemesterLabel, type Student } from '@/domain/student';
import { services } from '@/infrastructure/container';

type AcademicCommentsModalProps = {
  post: AcademicPost;
  student: Student | null;
  adminIds: Set<string>;
  onClose: () => void;
};

const AcademicCommentsModal = ({ post, student, adminIds, onClose }: AcademicCommentsModalProps) => {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { modalTopPadding, safeBottom } = useResponsive();
  const { t } = useLang();
  const now = useNow(60_000);
  const kbComments = useAndroidKeyboardPadding(insets.bottom, { isModal: true });
  const [comments, setComments] = useState<AcademicComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [stampPickerOpen, setStampPickerOpen] = useState(false);
  const [confirmComment, setConfirmComment] = useState<AcademicComment | null>(null);
  const [deletingComment, setDeletingComment] = useState(false);

  useEffect(() => {
    return services.academic.observeComments(
      post.id,
      (list) => setComments(list),
      () => undefined,
    );
  }, [post.id]);

  const handleAddTextComment = async () => {
    if (!commentText.trim() || !student) return;
    const text = commentText.trim();
    setCommentText('');
    try {
      await useAcademic.getState().addComment(post.id, {
        authorId: student.uid,
        authorName: student.name,
        authorAvatar: student.photoUrl,
        text,
      });
      toast.success('Respuesta enviada');
    } catch {
      toast.error('No se pudo enviar la respuesta');
    }
  };

  const handleSelectStamp = async (stamp: FlashStamp) => {
    if (!student) return;
    try {
      await useAcademic.getState().addComment(post.id, {
        authorId: student.uid,
        authorName: student.name,
        authorAvatar: student.photoUrl,
        text: `stamp:${stamp.id}`,
      });
      toast.success('¡FlashStamp pegado en la respuesta!');
    } catch {
      toast.error('No se pudo enviar el sello');
    }
  };

  const handleDeleteComment = async () => {
    if (!confirmComment || deletingComment) return;
    setDeletingComment(true);
    try {
      await useAcademic.getState().deleteComment(post.id, confirmComment.id);
      setComments((prev) => prev.filter((item) => item.id !== confirmComment.id));
      setConfirmComment(null);
      toast.success('Respuesta eliminada');
    } catch {
      toast.error('No se pudo eliminar la respuesta');
    } finally {
      setDeletingComment(false);
    }
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View onLayout={kbComments.onLayout} style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[
            styles.modalContainer,
            {
              backgroundColor: c.background,
              paddingTop: modalTopPadding,
              paddingBottom: kbComments.paddingBottom,
            },
          ]}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Txt variant="title3" style={{ fontWeight: '800' }}>
                Respuestas & FlashStamps
              </Txt>
              <Txt variant="footnote" color={c.secondary} numberOfLines={1}>
                {post.title}
              </Txt>
            </View>
            <IconButton icon={<X size={20} color={c.label} />} label="Cerrar" variant="fill" size={38} onPress={onClose} />
          </View>

          <FlatList
            data={comments}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: space.lg, gap: space.md }}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', paddingVertical: space.xl, gap: space.xs }}>
                <Txt variant="headline" color={c.secondary}>
                  Aún no hay respuestas
                </Txt>
                <Txt variant="footnote" color={c.tertiary}>
                  Apoya a tu compañero con una solución o un FlashStamp universitario
                </Txt>
              </View>
            }
            renderItem={({ item }) => {
              const isStamp = isStampMessage(item.text);
              const stampId = isStamp ? getStampIdFromText(item.text) : null;
              const canDelete =
                Boolean(student?.uid) &&
                (item.authorId === student?.uid || post.authorId === student?.uid || Boolean(student?.isAdmin));
              return (
                <View style={[styles.commentCard, { backgroundColor: c.card, borderColor: c.separator }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, gap: space.xs }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
                      <Txt variant="headline" style={{ fontSize: 14, flexShrink: 1 }} numberOfLines={1}>
                        {item.authorName}
                      </Txt>
                      {adminIds.has(item.authorId) ? <VerifiedBadge size={13} /> : null}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Txt variant="caption" color={c.tertiary}>
                        {timeAgo(t.time, item.createdAt, now)}
                      </Txt>
                      {canDelete ? (
                        <IconButton
                          icon={<Trash2 size={14} color={c.danger} />}
                          label="Eliminar respuesta"
                          variant="plain"
                          size={26}
                          onPress={() => setConfirmComment(item)}
                        />
                      ) : null}
                    </View>
                  </View>
                  {isStamp && stampId ? (
                    <View style={{ alignSelf: 'flex-start', marginVertical: 4 }}>
                      <StampView stampId={stampId} size="small" />
                    </View>
                  ) : (
                    <Txt variant="body" color={c.label}>
                      {item.text}
                    </Txt>
                  )}
                </View>
              );
            }}
          />

          <View
            style={[
              styles.commentInputBar,
              {
                backgroundColor: c.card,
                borderTopColor: c.separator,
                paddingBottom: kbComments.keyboardOpen ? space.sm : Math.max(safeBottom, Platform.OS === 'android' ? 32 : space.md),
              },
            ]}>
            <IconButton
              icon={<Sticker size={20} color={c.accentText} />}
              label="FlashStamp"
              variant="plain"
              size={36}
              onPress={() => setStampPickerOpen(true)}
            />
            <TextInput
              style={[styles.chatInput, { backgroundColor: c.fill, color: c.label }]}
              placeholder="Escribe una respuesta o pega un sello..."
              placeholderTextColor={c.tertiary}
              value={commentText}
              onChangeText={setCommentText}
              onSubmitEditing={() => void handleAddTextComment()}
            />
            <IconButton
              icon={<Send size={18} color="#FFFFFF" />}
              label="Enviar"
              variant="fill"
              size={36}
              style={{ backgroundColor: c.scheme === 'dark' ? '#D4FF00' : '#000000' }}
              onPress={() => void handleAddTextComment()}
            />
          </View>
        </KeyboardAvoidingView>
      </View>

      <StampPicker
        visible={stampPickerOpen}
        onClose={() => setStampPickerOpen(false)}
        onSelectStamp={(stamp) => void handleSelectStamp(stamp)}
      />

      <ConfirmOverlay
        visible={Boolean(confirmComment)}
        title="Eliminar respuesta"
        body="¿Quieres borrar esta respuesta?"
        loading={deletingComment}
        onCancel={() => setConfirmComment(null)}
        onConfirm={() => void handleDeleteComment()}
      />
    </Modal>
  );
};

export default function AcademicSupportScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { safeTop, safeBottom, modalTopPadding, horizontalPadding, shellStyle } = useResponsive();
  const student = useSession((s) => s.student);
  const people = useDirectory((s) => s.people);
  const kbCreate = useAndroidKeyboardPadding(insets.bottom, { isModal: true });
  const posts = useAcademic((s) => s.posts);
  const myCareer = student?.career ?? matchCareerFromGroup(student?.group);
  const [selectedCareer, setSelectedCareer] = useState<UtsvCareer | 'all'>('all');
  const [selectedAudience, setSelectedAudience] = useState<AcademicAudience | 'all'>('all');
  const [postCareer, setPostCareer] = useState<UtsvCareer>(myCareer ?? 'ti-software');
  const [postAudience, setPostAudience] = useState<AcademicAudience>('general');
  const [modalVisible, setModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [attemptedCreate, setAttemptedCreate] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [savingCareerPref, setSavingCareerPref] = useState(false);
  const [activeCommentsPost, setActiveCommentsPost] = useState<AcademicPost | null>(null);
  const [closingPost, setClosingPost] = useState<AcademicPost | null>(null);

  useEffect(() => {
    return useAcademic.getState().start();
  }, []);

  const myAdminId = student?.isAdmin ? student.uid : null;
  const adminIds = useMemo(() => {
    const ids = new Set<string>();
    if (myAdminId) ids.add(myAdminId);
    for (const person of people) {
      if (person.isAdmin) ids.add(person.id);
    }
    return ids;
  }, [people, myAdminId]);

  const visiblePosts = useMemo(() => {
    const filtered = filterAcademicPosts(posts, { career: selectedCareer, audience: selectedAudience });
    return [...filtered].sort((a, b) => {
      const aPriority = !a.solved && adminIds.has(a.authorId) ? 1 : 0;
      const bPriority = !b.solved && adminIds.has(b.authorId) ? 1 : 0;
      return bPriority - aPriority || b.createdAt - a.createdAt;
    });
  }, [posts, selectedAudience, selectedCareer, adminIds]);

  const handleAdminDelete = (post: AcademicPost) => {
    actionSheet.confirm({
      title: 'Eliminar publicación',
      message: `¿Borrar "${post.title}" del muro de Apoyo Escolar?`,
      confirmLabel: 'Eliminar',
      cancelLabel: 'Cancelar',
      destructive: true,
      onConfirm: () => {
        void useAcademic
          .getState()
          .deletePost(post.id)
          .then(() => toast.success('Publicación eliminada'))
          .catch(() => toast.error('No se pudo eliminar la publicación'));
      },
    });
  };

  const handleSaveAlertCareer = async (career: UtsvCareer) => {
    if (!student || savingCareerPref) return;
    setSavingCareerPref(true);
    try {
      await useSession.getState().updateProfile({ career });
      toast.success(`Recibirás notificaciones de ${UTSV_CAREERS[career].shortName}`);
    } catch {
      toast.error('No se pudo guardar tu área de notificaciones.');
    } finally {
      setSavingCareerPref(false);
    }
  };

  const handleCreatePost = async () => {
    if (publishing) return;
    setAttemptedCreate(true);
    if (!newTitle.trim() || !newDesc.trim()) {
      toast.error('Completa el título y explica brevemente qué necesitas.');
      return;
    }
    if (!student) {
      toast.error('Inicia sesión para publicar.');
      return;
    }
    setPublishing(true);
    try {
      const semText = formatSemesterLabel(student.semester);
      const authorPronouns =
        student.pronouns && student.pronouns !== 'Prefiero no decir' ? student.pronouns : undefined;
      await useAcademic.getState().createPost({
        career: postCareer,
        type: 'duda',
        audience: postAudience,
        title: newTitle.trim(),
        description: newDesc.trim(),
        authorId: student.uid,
        authorName: student.name,
        authorAvatar: student.photoUrl,
        authorGroup: student.group || (semText ? `${semText} Cuatri` : 'UTSV'),
        ...(authorPronouns ? { authorPronouns } : {}),
      });
      setNewTitle('');
      setNewDesc('');
      setAttemptedCreate(false);
      setPostAudience('general');
      setModalVisible(false);
      toast.success('¡Solicitud de apoyo escolar publicada!');
    } catch {
      toast.error('No se pudo publicar la solicitud.');
    } finally {
      setPublishing(false);
    }
  };

  const handleSendDM = (post: AcademicPost) => {
    if (student && post.authorId === student.uid) {
      toast.info('Esta publicación es tuya.');
      return;
    }
    router.push({
      pathname: '/messages',
      params: { peerId: post.authorId, peerName: post.authorName },
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingTop: safeTop }}>
      {/* Cabecera */}
      <View style={[styles.header, shellStyle(1040), { paddingHorizontal: horizontalPadding }]}>
        <IconButton icon={<ChevronLeft size={24} color={c.label} />} label="Atrás" variant="plain" size={40} onPress={() => router.back()} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="title2">Apoyo Escolar UTSV</Txt>
          <Txt variant="footnote" color={c.secondary}>
            Dudas, proyectos e integradoras por carrera
          </Txt>
        </View>
        <Button
          title="Pedir ayuda"
          compact
          icon={<Plus size={16} color={c.onTint} />}
          onPress={() => {
            setAttemptedCreate(false);
            setModalVisible(true);
          }}
        />
      </View>

      {/* Selector Horizontal de Carreras */}
      <View style={[styles.careerBar, shellStyle(1040)]}>
        <FlatList
          data={['all', ...Object.keys(UTSV_CAREERS)] as (UtsvCareer | 'all')[]}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.careerList, { paddingHorizontal: horizontalPadding }]}
          renderItem={({ item }) => {
            const isSelected = selectedCareer === item;
            const label = item === 'all' ? 'Todas las carreras' : `${UTSV_CAREERS[item].badge} ${UTSV_CAREERS[item].shortName}`;
            return (
              <PressableScale
                onPress={() => {
                  setSelectedCareer(item);
                  if (item !== 'all') setPostCareer(item);
                }}
                style={[
                  styles.careerChip,
                  {
                    backgroundColor: isSelected ? c.tint : c.fill,
                  },
                ]}>
                <Txt
                  variant="subhead"
                  style={{
                    color: isSelected ? c.onTint : c.secondary,
                    fontWeight: isSelected ? '700' : '500',
                  }}>
                  {label}
                </Txt>
              </PressableScale>
            );
          }}
        />
      </View>

      {/* Selector Horizontal de Espacios Inclusivos */}
      <View style={[styles.careerBar, shellStyle(1040)]}>
        <FlatList
          data={['all', ...ACADEMIC_AUDIENCE_IDS] as (AcademicAudience | 'all')[]}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.careerList, { paddingHorizontal: horizontalPadding }]}
          renderItem={({ item }) => {
            const isSelected = selectedAudience === item;
            const label =
              item === 'all'
                ? '✨ Todos los espacios'
                : `${ACADEMIC_AUDIENCES[item].badge} ${ACADEMIC_AUDIENCES[item].shortLabel}`;
            return (
              <PressableScale
                onPress={() => {
                  setSelectedAudience(item);
                  if (item !== 'all') setPostAudience(item);
                }}
                style={[
                  styles.careerChip,
                  {
                    backgroundColor: isSelected ? c.accentFill : c.fill,
                    borderWidth: isSelected ? 1 : 0,
                    borderColor: isSelected ? c.accentBorder : 'transparent',
                  },
                ]}>
                <Txt
                  variant="caption"
                  style={{
                    color: isSelected ? c.accentText : c.secondary,
                    fontWeight: isSelected ? '700' : '600',
                  }}>
                  {label}
                </Txt>
              </PressableScale>
            );
          }}
        />
      </View>

      {/* Aviso de espacio seguro cuando se filtra un grupo específico */}
      {selectedAudience !== 'all' && selectedAudience !== 'general' ? (
        <View style={[shellStyle(1040), { paddingHorizontal: horizontalPadding, paddingBottom: space.xs }]}>
          <View style={[styles.alertBanner, { backgroundColor: c.fill, borderColor: ACADEMIC_AUDIENCES[selectedAudience].color }]}>
            <Txt variant="caption" color={c.label} style={{ flex: 1 }}>
              {ACADEMIC_AUDIENCES[selectedAudience].badge}{' '}
              <Txt variant="caption" style={{ fontWeight: '700' }}>
                {ACADEMIC_AUDIENCES[selectedAudience].label}:
              </Txt>{' '}
              {ACADEMIC_AUDIENCES[selectedAudience].description}
            </Txt>
          </View>
        </View>
      ) : null}

      {/* Preferencia de alertas para tu carrera */}
      <View style={[shellStyle(1040), { paddingHorizontal: horizontalPadding, paddingBottom: space.xs }]}>
        {selectedCareer !== 'all' && selectedCareer !== student?.career ? (
          <PressableScale
            disabled={savingCareerPref}
            onPress={() => void handleSaveAlertCareer(selectedCareer)}
            style={[styles.alertBanner, { backgroundColor: c.accentFill, borderColor: c.accentText }]}>
            <Bell size={15} color={c.accentText} />
            <Txt variant="caption" style={{ color: c.accentText, fontWeight: '700', flex: 1 }}>
              {savingCareerPref
                ? 'Guardando tu área...'
                : `Activar alertas de esta área (${UTSV_CAREERS[selectedCareer].shortName})`}
            </Txt>
          </PressableScale>
        ) : myCareer ? (
          <View style={[styles.alertBanner, { backgroundColor: c.fill, borderColor: c.separator }]}>
            <Bell size={14} color={c.tint} />
            <Txt variant="caption" color={c.secondary} style={{ flex: 1 }}>
              Recibes alertas de apoyo escolar para:{' '}
              <Txt variant="caption" style={{ fontWeight: '700', color: c.label }}>
                {UTSV_CAREERS[myCareer].badge} {UTSV_CAREERS[myCareer].shortName}
              </Txt>
            </Txt>
          </View>
        ) : null}
      </View>

      {/* Lista de Solicitudes de Apoyo */}
      <FlatList
        data={visiblePosts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.postList, shellStyle(1040), { paddingHorizontal: horizontalPadding, paddingBottom: safeBottom + 100 }]}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', paddingVertical: space.xxl, paddingHorizontal: space.lg, gap: space.md }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
              <MessageSquare size={32} color={c.secondary} />
            </View>
            <Txt variant="headline" style={{ textAlign: 'center' }}>
              No hay publicaciones aún
            </Txt>
            <Txt variant="subhead" color={c.secondary} style={{ textAlign: 'center', maxWidth: 300 }}>
              Sé el primero en compartir una duda académica, buscar equipo para tu proyecto o pedir asesoría.
            </Txt>
            <Button
              title="Crear publicación"
              onPress={() => setModalVisible(true)}
              style={{ marginTop: space.sm }}
            />
          </View>
        }
        renderItem={({ item }) => {
          const isOwner = Boolean(student?.uid) && item.authorId === student?.uid;
          const isAdminPost = adminIds.has(item.authorId);
          return (
          <Card style={[styles.postCard, { backgroundColor: c.card, borderColor: isAdminPost && !item.solved ? c.accentBorder : c.separator }]}>
            <View style={styles.postHeader}>
              <Avatar name={item.authorName} size={36} ring />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Txt variant="headline" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {item.authorName}
                  </Txt>
                  {isAdminPost ? <VerifiedBadge size={14} /> : null}
                </View>
                  <Txt variant="caption" color={c.secondary}>
                    {item.authorGroup} · {UTSV_CAREERS[item.career]?.name}
                    {item.authorPronouns ? ` · ${item.authorPronouns}` : ''}
                  </Txt>
                </View>
              {item.audience && item.audience !== 'general' ? (
                <Chip
                  label={`${ACADEMIC_AUDIENCES[item.audience].badge} ${ACADEMIC_AUDIENCES[item.audience].shortLabel}`}
                  color={c.tintFill}
                  textColor={c.accentText}
                />
              ) : null}
              {isAdminPost && !item.solved ? (
                <Chip label="PRIORITARIA PRO" color={c.accentFill} textColor={c.accentText} />
              ) : null}
              {item.solved ? (
                <Chip label="RESUELTO" color="rgba(16, 185, 129, 0.15)" textColor="#10B981" />
              ) : (
                <Chip label={item.type.toUpperCase()} color={c.fill} />
              )}
              {!isOwner && student?.isAdmin ? (
                <IconButton
                  icon={<Trash2 size={16} color={c.danger} />}
                  label="Eliminar publicación"
                  variant="plain"
                  size={30}
                  onPress={() => handleAdminDelete(item)}
                />
              ) : null}
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.sm }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt variant="title3" style={{ fontWeight: '800' }} accessibilityRole="header">
                  {item.title}
                </Txt>
                <Txt variant="body" color={c.secondary}>
                  {item.description}
                </Txt>
              </View>
              <SpeakButton
                id={`academic-${item.id}`}
                text={`Solicitud académica de ${item.authorName} en ${UTSV_CAREERS[item.career]?.name ?? item.career}. ${item.title}. ${item.description}`}
              />
            </View>

            {item.attachments?.map((att, idx) => (
              <View key={idx} style={[styles.attachmentRow, { backgroundColor: c.fill, borderColor: c.separator }]}>
                {att.type === 'pdf' ? <FileText size={16} color={c.accentText} /> : <LinkIcon size={16} color={c.accentText} />}
                <Txt variant="footnote" style={{ fontWeight: '600', flex: 1 }} numberOfLines={1}>
                  {att.title}
                </Txt>
              </View>
            ))}

            <View style={[styles.postActions, { borderTopColor: c.separator }]}>
              <PressableScale
                onPress={() => setActiveCommentsPost(item)}
                style={styles.responsesCountBtn}
                accessibilityLabel="Ver respuestas y sellos">
                <PixelCap size={15} />
                <Txt variant="caption" color={c.accentText} style={{ fontWeight: '700' }}>
                  {item.commentsCount} {item.commentsCount === 1 ? 'respuesta' : 'respuestas'}
                </Txt>
              </PressableScale>
              <View style={styles.cardActionButtons}>
                {isOwner ? (
                  <Button
                    title="Cerrar duda"
                    variant="secondary"
                    compact
                    icon={<CheckCircle2 size={14} color="#10B981" />}
                    onPress={() => setClosingPost(item)}
                  />
                ) : null}
                <Button
                  title="Responder"
                  variant="tinted"
                  compact
                  icon={<Sticker size={14} color={c.tint} />}
                  onPress={() => setActiveCommentsPost(item)}
                />
                {!isOwner ? (
                  <Button
                    title="Enviar DM"
                    variant="secondary"
                    compact
                    icon={<MessageSquare size={14} color={c.tint} />}
                    onPress={() => handleSendDM(item)}
                  />
                ) : null}
              </View>
            </View>
          </Card>
          );
        }}
      />

      {/* Modal para Crear Solicitud */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <View onLayout={kbCreate.onLayout} style={{ flex: 1 }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={[
              styles.modalContainer,
              {
                backgroundColor: c.background,
                paddingTop: modalTopPadding,
                paddingBottom: kbCreate.paddingBottom,
              },
            ]}>
          <View style={styles.modalHeader}>
            <Txt variant="title2">Pedir Apoyo Escolar</Txt>
            <IconButton icon={<ChevronLeft size={20} color={c.label} />} label="Cerrar" variant="plain" size={36} onPress={() => setModalVisible(false)} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: space.md, padding: space.xl, paddingBottom: space.xxxl }}>
            <Txt variant="headline">Carrera o área de la solicitud</Txt>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
              {(Object.keys(UTSV_CAREERS) as UtsvCareer[]).map((careerId) => {
                const active = postCareer === careerId;
                return (
                  <PressableScale
                    key={careerId}
                    onPress={() => setPostCareer(careerId)}
                    style={[styles.careerChip, { backgroundColor: active ? c.tint : c.fill }]}>
                    <Txt variant="caption" style={{ color: active ? c.onTint : c.secondary, fontWeight: active ? '700' : '500' }}>
                      {UTSV_CAREERS[careerId].badge} {UTSV_CAREERS[careerId].shortName}
                    </Txt>
                  </PressableScale>
                );
              })}
            </ScrollView>
            <Txt variant="headline">Espacio comunitario (Opcional e inclusivo)</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
              {ACADEMIC_AUDIENCE_IDS.map((audId) => {
                const meta = ACADEMIC_AUDIENCES[audId];
                const active = postAudience === audId;
                return (
                  <PressableScale
                    key={audId}
                    onPress={() => setPostAudience(audId)}
                    style={[styles.careerChip, { backgroundColor: active ? c.accentFill : c.fill, borderWidth: active ? 1 : 0, borderColor: c.accentBorder }]}>
                    <Txt variant="caption" style={{ color: active ? c.accentText : c.secondary, fontWeight: active ? '700' : '500' }}>
                      {meta.badge} {meta.shortLabel}
                    </Txt>
                  </PressableScale>
                );
              })}
            </View>
            <Txt variant="caption" color={c.tertiary}>
              {ACADEMIC_AUDIENCES[postAudience].description}
            </Txt>
            <Txt variant="headline">Título rápido o escribe tu duda</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
              {['Duda de materia o tarea', 'Busco equipo para proyecto', 'Necesito asesoría examen'].map((starter) => (
                <PressableScale
                  key={starter}
                  onPress={() => setNewTitle(starter)}
                  style={[styles.careerChip, { backgroundColor: newTitle === starter ? c.tintFill : c.fill }]}>
                  <Txt variant="caption" style={{ color: newTitle === starter ? c.tint : c.secondary, fontWeight: '700' }}>
                    {starter}
                  </Txt>
                </PressableScale>
              ))}
            </View>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: c.card,
                  color: c.label,
                  borderColor: attemptedCreate && !newTitle.trim() ? c.danger : c.separator,
                },
              ]}
              placeholder="Ej. Dudas con circuito en Protoboard para Integradora"
              placeholderTextColor={c.tertiary}
              value={newTitle}
              onChangeText={setNewTitle}
            />
            {attemptedCreate && !newTitle.trim() ? (
              <Txt variant="caption" color={c.danger} style={{ fontWeight: '700' }}>
                Elige un título rápido arriba o escribe tu duda.
              </Txt>
            ) : null}
            <Txt variant="headline">Explica qué necesitas</Txt>
            <TextInput
              style={[
                styles.textArea,
                {
                  backgroundColor: c.card,
                  color: c.label,
                  borderColor: attemptedCreate && !newDesc.trim() ? c.danger : c.separator,
                },
              ]}
              placeholder="Menciona la materia y en qué parte te trabaste..."
              placeholderTextColor={c.tertiary}
              multiline
              numberOfLines={4}
              value={newDesc}
              onChangeText={setNewDesc}
            />
            {attemptedCreate && !newDesc.trim() ? (
              <Txt variant="caption" color={c.danger} style={{ fontWeight: '700' }}>
                Escribe al menos una frase explicando qué apoyo buscas.
              </Txt>
            ) : null}
            <Button
              title={publishing ? 'Publicando...' : 'Publicar al Campus'}
              variant="primary"
              loading={publishing}
              onPress={() => void handleCreatePost()}
              style={{ marginTop: space.lg }}
            />
          </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {activeCommentsPost ? (
        <AcademicCommentsModal
          key={activeCommentsPost.id}
          post={activeCommentsPost}
          student={student}
          adminIds={adminIds}
          onClose={() => setActiveCommentsPost(null)}
        />
      ) : null}

      {closingPost && student ? (
        <CloseDoubtModal
          key={closingPost.id}
          post={closingPost}
          student={student}
          onClose={() => setClosingPost(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  careerBar: {
    paddingVertical: space.xs,
  },
  careerList: {
    paddingHorizontal: space.xl,
    gap: space.sm,
  },
  careerChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  postList: {
    padding: space.xl,
    gap: space.lg,
  },
  postCard: {
    padding: space.lg,
    gap: space.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  attachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  postActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  responsesCountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  cardActionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.xs,
    flexShrink: 0,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingBottom: space.md,
  },
  input: {
    padding: space.md,
    borderRadius: radius.lg,
    fontSize: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  textArea: {
    padding: space.md,
    borderRadius: radius.lg,
    fontSize: 16,
    height: 120,
    textAlignVertical: 'top',
    borderWidth: StyleSheet.hairlineWidth,
  },
  commentCard: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  commentInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  chatInput: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    paddingHorizontal: space.md,
    fontSize: 14,
  },
});
