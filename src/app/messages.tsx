import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams } from 'expo-router';
import {
  Ban,
  Camera,
  ChevronLeft,
  Edit3,
  FileText,
  Image as ImageIcon,
  Mic,
  Paperclip,
  Pin,
  Send,
  Sticker,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { toast } from '@/application/toast-store';
import { useDirectChat } from '@/application/use-direct-chat';
import { useResponsive } from '@/application/use-responsive';
import { useVoiceChatAudio } from '@/components/chat/use-voice-chat-audio';
import { ConversationsList } from '@/components/messages/conversations-list';
import { DirectMessageBubble } from '@/components/messages/direct-message-bubble';
import { MessageActionSheet } from '@/components/messages/message-action-sheet';
import { StampPicker } from '@/components/stamps/stamp-picker';
import { Avatar, Button, IconButton, PressableScale, Txt, TxtInput } from '@/components/ui';
import { useDebouncedValue } from '@/components/use-debounced-value';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';
import { radius, space, usePalette } from '@/constants/theme';
import { classifyAttachmentMediaType, formatMessagePreview } from '@/domain/direct-message';
import { services } from '@/infrastructure/container';

/**
 * Pantalla de mensajes directos 1 a 1: vista limpia delegando estado, suscripciones, entregas
 * atómicas, paginación y bloqueos al controlador `useDirectChat`.
 */
export default function MessagesScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ peerId?: string; peerName?: string }>();
  const { safeBottom, shellStyle } = useResponsive();
  const kb = useAndroidKeyboardPadding(insets.bottom);

  const [activeTab, setActiveTab] = useState<'friends' | 'requests'>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebouncedValue(searchQuery, 200);
  const [stampPickerOpen, setStampPickerOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);

  const chat = useDirectChat(params);
  const voiceFolder = chat.activeChat ? `dm/${chat.activeChat.id}/${chat.myUid}` : `dm/${chat.myUid}`;
  const audio = useVoiceChatAudio(voiceFolder, 'voice');

  const handlePickCamera = async () => {
    setAttachMenuOpen(false);
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        toast.error('Permiso de cámara necesario para tomar una foto');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({ quality: 0.85 });
      const asset = res.assets?.[0];
      if (!res.canceled && asset?.uri) {
        await chat.sendMedia({
          type: 'image',
          uri: asset.uri,
          fileName: asset.fileName ?? undefined,
          mimeType: asset.mimeType ?? undefined,
          webFile: (asset as { file?: Blob }).file,
        });
      }
    } catch {
      toast.error('No se pudo abrir la cámara');
    }
  };

  const handlePickGallery = async () => {
    setAttachMenuOpen(false);
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        quality: 0.85,
      });
      const asset = res.assets?.[0];
      if (!res.canceled && asset?.uri) {
        await chat.sendMedia({
          type: asset.type === 'video' ? 'video' : 'image',
          uri: asset.uri,
          fileName: asset.fileName ?? undefined,
          mimeType: asset.mimeType ?? undefined,
          webFile: (asset as { file?: Blob }).file,
        });
      }
    } catch {
      toast.error('No se pudo abrir la galería');
    }
  };

  const handlePickDocument = async () => {
    setAttachMenuOpen(false);
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      const file = res.assets?.[0];
      if (!res.canceled && file) {
        const sizeMb = file.size ? Number((file.size / (1024 * 1024)).toFixed(1)) : undefined;
        await chat.sendMedia({
          type: classifyAttachmentMediaType(file.mimeType, file.name),
          uri: file.uri,
          fileName: file.name,
          mimeType: file.mimeType ?? undefined,
          fileSizeMb: sizeMb,
          webFile: (file as { file?: Blob }).file,
        });
      }
    } catch {
      toast.error('No se pudo adjuntar el archivo');
    }
  };

  const handleStartVoice = async () => {
    await audio.startRecording();
    toast.info('Grabando nota de voz...');
  };

  const handleFinishVoice = async () => {
    const note = await audio.finishRecording();
    if (!note) return;
    await chat.sendVoiceNote(note);
  };

  if (!chat.activeChat) {
    return (
      <View onLayout={kb.onLayout} style={{ flex: 1, backgroundColor: c.background }}>
        <KeyboardAvoidingView
          style={[{ flex: 1, paddingTop: insets.top, paddingBottom: kb.paddingBottom }, shellStyle(960)]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ConversationsList
            myUid={chat.myUid}
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            searchQuery={searchQuery}
            onChangeSearch={setSearchQuery}
            debouncedSearch={debouncedSearch}
            people={chat.unblockedPeople}
            friendsConversations={chat.friendsConversations}
            requestsConversations={chat.requestsConversations}
            resolvePeerAvatar={chat.resolvePeerAvatar}
            onSelectConversation={chat.selectConversation}
            onOpenChatWithPerson={(person) => {
              setSearchQuery('');
              chat.openChatWithPerson(person);
            }}
            onAcceptRequest={(id) => void chat.acceptRequest(id)}
            onRejectRequest={chat.rejectRequest}
          />
        </KeyboardAvoidingView>
      </View>
    );
  }

  const { activeChat } = chat;

  return (
    <View onLayout={kb.onLayout} style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAvoidingView
        style={[{ flex: 1, paddingBottom: kb.paddingBottom }, shellStyle(960)]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}>
        <View style={[styles.chatBar, { borderBottomColor: c.separator, paddingTop: insets.top + space.xs }]}>
          <IconButton
            icon={<ChevronLeft size={24} color={c.label} />}
            label="Volver"
            variant="plain"
            size={40}
            onPress={chat.closeActiveChat}
          />
          <Avatar
            name={activeChat.peerName}
            uri={chat.resolvePeerAvatar(activeChat.peerId, activeChat.peerAvatar)}
            size={36}
            ring
          />
          <View style={{ flex: 1 }}>
            <Txt variant="headline" numberOfLines={1}>
              {activeChat.peerName}
            </Txt>
            <Txt variant="caption" color={chat.isCurrentPeerFriend ? c.accentText : c.secondary}>
              {chat.isCurrentPeerFriend ? 'Amigo en Flashly' : 'Solicitud pendiente'}
            </Txt>
          </View>
          <IconButton
            icon={<Ban size={19} color={c.danger} />}
            label="Bloquear usuario"
            variant="plain"
            size={38}
            onPress={chat.blockActivePeer}
          />
        </View>

        {!chat.isCurrentPeerFriend ? (
          <View style={[styles.requestBanner, { backgroundColor: c.fill, borderBottomColor: c.separator }]}>
            <UserCheck size={20} color={c.accentText} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="subhead" style={{ fontWeight: '700' }}>
                Solicitud de mensaje
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                {activeChat.peerName} no está en tu lista de amigos.
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', gap: space.xs }}>
              <Button title="Rechazar" variant="plain" compact onPress={() => chat.rejectRequest(activeChat.peerId)} />
              <Button title="Aceptar" variant="primary" compact onPress={() => void chat.acceptRequest(activeChat.peerId)} />
            </View>
          </View>
        ) : null}

        {chat.pinnedMessage ? (
          <View style={[styles.pinnedBanner, { backgroundColor: c.card, borderBottomColor: c.separator }]}>
            <Pin size={16} color={c.accentText} />
            <View style={{ flex: 1 }}>
              <Txt variant="caption" color={c.accentText} style={{ fontWeight: '800' }}>
                Mensaje fijado
              </Txt>
              <Txt variant="footnote" color={c.label} numberOfLines={1}>
                {formatMessagePreview(chat.pinnedMessage)}
              </Txt>
            </View>
            <IconButton
              icon={<X size={16} color={c.secondary} />}
              label="Desfijar"
              variant="plain"
              size={30}
              onPress={() => chat.setPinnedMessageId(null)}
            />
          </View>
        ) : null}

        <FlatList
          data={chat.visibleMessages}
          keyExtractor={(item) => item.id}
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.messagesList,
            { paddingBottom: space.xl, flexGrow: chat.visibleMessages.length === 0 ? 1 : undefined },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          ListHeaderComponent={
            chat.messages.length >= 150 && chat.hasMoreOlder && services.directMessages.loadOlderMessages ? (
              <View style={{ alignItems: 'center', paddingBottom: space.sm }}>
                <Button
                  title={chat.loadingOlder ? 'Cargando...' : 'Cargar mensajes anteriores'}
                  variant="plain"
                  compact
                  disabled={chat.loadingOlder}
                  onPress={() => void chat.loadOlderMessages()}
                />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              <Txt variant="headline" style={{ color: c.secondary, textAlign: 'center' }}>
                Sin mensajes aún
              </Txt>
              <Txt variant="footnote" color={c.tertiary} style={{ textAlign: 'center' }}>
                Escribe un mensaje o manda una nota de voz para iniciar la conversación.
              </Txt>
            </View>
          }
          renderItem={({ item }) => (
            <DirectMessageBubble
              item={item}
              isMine={item.senderId === chat.myUid}
              isPlayingAudio={audio.playingAudioId === item.id}
              onToggleAudio={(msg) => void audio.togglePlayback(msg.id, msg.mediaUrl)}
              onRetryFailed={chat.retryFailedMessage}
              onLongPress={(msg) => {
                chat.setSelectedMessage(msg);
                chat.setActionMenuVisible(true);
              }}
            />
          )}
        />

        {chat.editingMessage ? (
          <View style={[styles.editingBar, { backgroundColor: c.card, borderTopColor: c.separator }]}>
            <Edit3 size={16} color={c.accentText} />
            <View style={{ flex: 1 }}>
              <Txt variant="caption" color={c.accentText} style={{ fontWeight: '800' }}>
                Editando mensaje
              </Txt>
              <Txt variant="footnote" color={c.secondary} numberOfLines={1}>
                {chat.editingMessage.text}
              </Txt>
            </View>
            <IconButton
              icon={<X size={16} color={c.secondary} />}
              label="Cancelar edición"
              variant="plain"
              size={32}
              onPress={() => {
                chat.setEditingMessage(null);
                chat.setInputText('');
              }}
            />
          </View>
        ) : null}

        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: c.card,
              borderTopColor: c.separator,
              paddingBottom: kb.keyboardOpen ? space.sm : Math.max(insets.bottom, space.md),
            },
          ]}>
          {audio.isRecording ? (
            <View style={styles.recordingRow}>
              <View style={styles.recordDot} />
              <Txt style={{ color: '#FF3B30', fontWeight: '800', fontSize: 15, flex: 1 }}>
                Grabando nota de voz... 00:{audio.recordingSec < 10 ? `0${audio.recordingSec}` : audio.recordingSec}
              </Txt>
              <IconButton
                icon={<Trash2 size={20} color="#FF3B30" />}
                label="Cancelar"
                variant="plain"
                size={38}
                onPress={() => void audio.cancelRecording()}
              />
              <IconButton
                icon={<Send size={18} color="#000000" />}
                label="Enviar voz"
                variant="fill"
                size={38}
                style={{ backgroundColor: c.accentText }}
                onPress={() => void handleFinishVoice()}
              />
            </View>
          ) : (
            <>
              <View style={styles.mediaActions}>
                <IconButton
                  icon={<Sticker size={19} color={c.accentText} />}
                  label="FlashStamp"
                  variant="plain"
                  size={34}
                  onPress={() => setStampPickerOpen(true)}
                />
                <IconButton
                  icon={<Paperclip size={19} color={chat.uploadingMedia ? c.accentText : c.secondary} />}
                  label="Adjuntar imagen, video o archivo"
                  variant="plain"
                  size={34}
                  disabled={chat.uploadingMedia}
                  onPress={() => setAttachMenuOpen(true)}
                />
                <IconButton
                  icon={<Mic size={19} color={c.secondary} />}
                  label="Grabar nota de voz"
                  variant="plain"
                  size={34}
                  onPress={() => void handleStartVoice()}
                />
              </View>

              <TxtInput
                style={[styles.chatInput, { backgroundColor: c.fill, color: c.label }]}
                placeholder={chat.uploadingMedia ? 'Subiendo archivo...' : 'Escribe un mensaje...'}
                placeholderTextColor={c.tertiary}
                value={chat.inputText}
                onChangeText={chat.setInputText}
                onSubmitEditing={chat.sendText}
              />

              {chat.inputText.trim().length > 0 ? (
                <IconButton
                  icon={<Send size={18} color="#FFFFFF" />}
                  label="Enviar"
                  variant="fill"
                  size={38}
                  style={{
                    flexShrink: 0,
                    backgroundColor: c.scheme === 'dark' ? c.accentText : '#000000',
                  }}
                  onPress={chat.sendText}
                />
              ) : null}
            </>
          )}
        </View>

        <Modal
          visible={attachMenuOpen}
          transparent
          animationType="fade"
          presentationStyle="overFullScreen"
          onRequestClose={() => setAttachMenuOpen(false)}>
          <Pressable style={styles.attachBackdrop} onPress={() => setAttachMenuOpen(false)}>
            <Pressable
              style={[
                styles.attachSheet,
                {
                  backgroundColor: c.card,
                  borderColor: c.separator,
                  paddingBottom: Math.max(safeBottom, space.md) + space.xs,
                },
              ]}
              onPress={(e) => e.stopPropagation()}>
              <Txt variant="headline" style={{ marginBottom: space.xs }}>
                Adjuntar en el chat
              </Txt>
              <PressableScale
                style={[styles.attachOption, { backgroundColor: c.fill }]}
                onPress={() => void handlePickGallery()}>
                <ImageIcon size={20} color={c.accentText} />
                <View style={{ flex: 1 }}>
                  <Txt variant="subhead" style={{ fontWeight: '700' }}>
                    Elegir foto o video
                  </Txt>
                  <Txt variant="caption" color={c.secondary}>
                    Desde tu galería o biblioteca
                  </Txt>
                </View>
              </PressableScale>
              <PressableScale
                style={[styles.attachOption, { backgroundColor: c.fill }]}
                onPress={() => void handlePickCamera()}>
                <Camera size={20} color={c.accentText} />
                <View style={{ flex: 1 }}>
                  <Txt variant="subhead" style={{ fontWeight: '700' }}>
                    Tomar foto con cámara
                  </Txt>
                  <Txt variant="caption" color={c.secondary}>
                    Captura y envía al instante
                  </Txt>
                </View>
              </PressableScale>
              <PressableScale
                style={[styles.attachOption, { backgroundColor: c.fill }]}
                onPress={() => void handlePickDocument()}>
                <FileText size={20} color={c.accentText} />
                <View style={{ flex: 1 }}>
                  <Txt variant="subhead" style={{ fontWeight: '700' }}>
                    Subir archivo o imagen
                  </Txt>
                  <Txt variant="caption" color={c.secondary}>
                    PDF, documentos o imágenes desde Archivos
                  </Txt>
                </View>
              </PressableScale>
              <Button title="Cancelar" variant="plain" onPress={() => setAttachMenuOpen(false)} />
            </Pressable>
          </Pressable>
        </Modal>

        <StampPicker
          visible={stampPickerOpen}
          onClose={() => setStampPickerOpen(false)}
          onSelectStamp={chat.sendStamp}
        />

        <MessageActionSheet
          visible={chat.actionMenuVisible}
          message={chat.selectedMessage}
          myUid={chat.myUid}
          isPinned={chat.pinnedMessageId === chat.selectedMessage?.id}
          onClose={() => chat.setActionMenuVisible(false)}
          onTogglePin={chat.togglePinSelected}
          onStartEdit={chat.startEditSelected}
          onDeleteForMe={chat.deleteSelectedForMe}
          onDeleteForEveryone={chat.deleteSelectedForEveryone}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  chatBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingBottom: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  requestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pinnedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  editingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  messagesList: {
    padding: space.lg,
    gap: space.sm,
  },
  emptyChat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
    gap: space.sm,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingTop: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  mediaActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  chatInput: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    minHeight: 40,
    maxHeight: 100,
    borderRadius: radius.xl,
    paddingHorizontal: space.md,
    paddingVertical: 8,
    fontSize: 15,
  },
  attachBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
    paddingHorizontal: space.sm,
    paddingBottom: space.sm,
  },
  attachSheet: {
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: space.lg,
    gap: space.sm,
  },
  attachOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: radius.lg,
  },
  recordingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    flex: 1,
    paddingVertical: 4,
  },
  recordDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FF3B30',
  },
});
