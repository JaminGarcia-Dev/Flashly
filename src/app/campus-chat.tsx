import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { actionSheet, type ActionSheetOption } from '@/application/action-sheet-store';
import { copyText } from '@/application/clipboard';
import { useChat } from '@/application/chat-store';
import { useDirectory } from '@/application/directory-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useResponsive } from '@/application/use-responsive';
import { ChatBubble, DaySeparator } from '@/components/chat-bubble';
import { ChatComposer } from '@/components/chat-composer';
import { ChatEmpty, LiveSubtitle } from '@/components/chat-extras';
import { useVoiceChatAudio } from '@/components/chat/use-voice-chat-audio';
import { useErrorText } from '@/components/localize-error';
import { StampPicker } from '@/components/stamps/stamp-picker';
import { SheetHeader } from '@/components/ui';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';
import { space, usePalette } from '@/constants/theme';
import { buildChatRows, type ChatRow } from '@/domain/chat-message';
import { type FlashStamp } from '@/domain/flash-stamp';
import { services } from '@/infrastructure/container';

type MessageRow = Extract<ChatRow, { kind: 'message' }>;

export default function CampusChat() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { shellStyle } = useResponsive();
  const errorText = useErrorText();
  const kb = useAndroidKeyboardPadding(insets.bottom);
  const student = useSession((s) => s.student);
  const blocked = useDirectory((s) => s.blocked);
  const messages = useChat((s) => s.messages);
  const failed = useChat((s) => s.failed);
  const loaded = useChat((s) => s.loaded);
  const [text, setText] = useState('');
  const [openedAt] = useState(() => Date.now());
  const [stampPickerOpen, setStampPickerOpen] = useState(false);

  const audio = useVoiceChatAudio('campus-chat', `voice-${student?.uid ?? 'anon'}`);

  // Mientras el chat está abierto o llegan mensajes nuevos, el contador de no leídos se mantiene al día.
  const newestId = messages[0]?.id;
  useEffect(() => {
    if (newestId) useChat.getState().markSeen();
  }, [newestId]);

  useFocusEffect(
    useCallback(() => {
      useChat.getState().markSeen();
    }, []),
  );

  if (!student) return null;

  const visibleMessages = messages.filter((m) => !blocked.includes(m.authorId));
  const rows = buildChatRows([...failed, ...visibleMessages].sort((a, b) => b.createdAt - a.createdAt), student.uid);
  const failedIds = new Set(failed.map((message) => message.id));
  const fail = (error: unknown) => toast.error(errorText(error));

  const submit = () => {
    if (!text.trim()) return;
    const value = text;
    setText('');
    void useChat.getState().send(student, value);
  };

  const handleSelectStamp = (stamp: FlashStamp) => {
    void useChat.getState().send(student, `stamp:${stamp.id}`);
  };

  const handleSendImage = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        const uploadedUrl = await services.photos.upload(res.assets[0].uri, {
          folder: 'campus-chat',
          name: `${student.uid}-${Date.now()}`,
        });
        if (!uploadedUrl) {
          toast.error('No se pudo subir la foto. Intenta de nuevo.');
          return;
        }
        await useChat.getState().send(student, `image:${uploadedUrl}`);
      }
    } catch {
      toast.error('No se pudo subir la foto. Revisa tu conexión e intenta de nuevo.');
    }
  };

  const handleFinishVoice = async () => {
    const note = await audio.finishRecording();
    if (!note) return;
    void useChat.getState().send(student, `audio:${note.formattedDuration}|${note.url}`);
    toast.success(`Nota de voz enviada (${note.formattedDuration})`);
  };

  const confirm = (title: string, body: string, action: string, run: () => Promise<void>) =>
    actionSheet.confirm({
      title,
      message: body,
      confirmLabel: action,
      cancelLabel: t.common.cancel,
      destructive: true,
      onConfirm: () => {
        run().catch(fail);
      },
    });

  const onLongPress = ({ message, mine }: MessageRow) => {
    const remove = () =>
      confirm(t.chat.deleteTitle, t.chat.deleteBody, t.common.delete, () =>
        useChat.getState().remove(message.id).then(() => toast.success(t.chat.deleted)),
      );
    const report = () =>
      confirm(t.chat.reportTitle, t.chat.reportBody, t.common.report, () =>
        useChat.getState().report(message, student.uid).then(() => toast.success(t.chat.reported)),
      );

    const isPlainText =
      !message.text.startsWith('image:') && !message.text.startsWith('audio:') && !message.text.startsWith('stamp:');
    const preview = message.text.startsWith('image:')
      ? 'Foto compartida'
      : message.text.startsWith('audio:')
        ? 'Nota de voz'
        : message.text.startsWith('stamp:')
          ? 'FlashStamp'
          : message.text;

    const options: ActionSheetOption[] = [];
    if (isPlainText) {
      options.push({
        label: 'Copiar texto',
        icon: 'copy',
        onPress: () => {
          void copyText(message.text).then((ok) => {
            if (ok) toast.success('Texto copiado');
          });
        },
      });
    }
    if (mine || student.isAdmin) {
      options.push({ label: t.common.delete, icon: 'delete', tone: 'destructive', onPress: remove });
    }
    if (!mine) {
      options.push({ label: t.common.report, icon: 'report', tone: 'destructive', onPress: report });
    }

    actionSheet.show({
      title: message.authorName,
      message: preview,
      cancelLabel: t.common.cancel,
      options,
    });
  };

  return (
    <View onLayout={kb.onLayout} style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAvoidingView
        style={[{ flex: 1, paddingBottom: kb.paddingBottom }, shellStyle(960)]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}>
        <SheetHeader variant="back" title={t.chat.title} subtitle={<LiveSubtitle />} onClose={() => router.back()} closeLabel={t.common.close} />
        {!loaded ? (
          <ActivityIndicator style={styles.loading} color={c.tint} />
        ) : rows.length === 0 ? (
          <ChatEmpty onPick={setText} />
        ) : (
          <FlatList
            inverted
            data={rows}
            keyExtractor={(row) => row.key}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            renderItem={({ item }) =>
              item.kind === 'day' ? (
                <DaySeparator at={item.at} />
              ) : (
                <ChatBubble
                  row={item}
                  failed={failedIds.has(item.message.id)}
                  fresh={item.message.createdAt > openedAt}
                  isPlayingAudio={audio.playingAudioId === item.message.id}
                  onToggleAudio={(id, url) => void audio.togglePlayback(id, url)}
                  onLongPress={onLongPress}
                  onRetry={(row) => void useChat.getState().retry(row.message.id, student)}
                />
              )
            }
          />
        )}
        <ChatComposer
          value={text}
          onChange={setText}
          onSend={submit}
          bottomInset={kb.keyboardOpen ? 0 : insets.bottom}
          onOpenStamps={() => setStampPickerOpen(true)}
          onSendImage={handleSendImage}
          onSendAudio={() => void audio.startRecording()}
          isRecording={audio.isRecording}
          recordingSec={audio.recordingSec}
          onCancelRecording={() => void audio.cancelRecording()}
          onFinishRecording={() => void handleFinishVoice()}
        />
        <StampPicker
          visible={stampPickerOpen}
          onClose={() => setStampPickerOpen(false)}
          onSelectStamp={handleSelectStamp}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
  list: { paddingVertical: space.md },
});
