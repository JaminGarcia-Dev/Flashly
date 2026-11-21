import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { Camera, Check, Image as ImageIcon, Palette, Sparkles, Trash2, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { toast } from '@/application/toast-store';
import { useResponsive } from '@/application/use-responsive';
import { radius, space } from '@/constants/theme';
import { encodeTextStoryUri, TEXT_STORY_COLORS } from '@/domain/personalization';

import { Button } from '../ui/button';
import { IconButton } from '../ui/icon-button';
import { PressableScale } from '../ui/pressable-scale';
import { Txt } from '../ui/text';
import { useAndroidKeyboardPadding } from '../use-keyboard-height';

type StoryCreatorProps = {
  visible: boolean;
  onClose: () => void;
  onPublish: (input: { localOrRemoteUri: string; caption?: string }) => Promise<void>;
};

export const StoryCreator = ({ visible, onClose, onPublish }: StoryCreatorProps) => {
  const insets = useSafeAreaInsets();
  const { safeTop, safeBottom } = useResponsive();
  const kb = useAndroidKeyboardPadding(insets.bottom, { isModal: true });
  const [selectedColor, setSelectedColor] = useState(TEXT_STORY_COLORS[0]);
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [publishing, setPublishing] = useState(false);

  const cycleColor = () => {
    const idx = TEXT_STORY_COLORS.findIndex((item) => item.id === selectedColor.id);
    setSelectedColor(TEXT_STORY_COLORS[(idx + 1) % TEXT_STORY_COLORS.length]);
  };

  const handlePickImage = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        setSelectedImageUri(res.assets[0].uri);
      }
    } catch {
      toast.error('No se pudo abrir la galería');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso necesario', 'Flashly necesita acceso a tu cámara para tomar fotos para tus historias.');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.85,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        setSelectedImageUri(res.assets[0].uri);
      }
    } catch {
      toast.error('No se pudo abrir la cámara');
    }
  };

  const handleCreate = async () => {
    if (publishing) return;
    if (!selectedImageUri && !caption.trim()) {
      toast.error('Sube una foto o escribe un estado para tu historia');
      return;
    }

    setPublishing(true);
    try {
      await onPublish({
        localOrRemoteUri: selectedImageUri ?? encodeTextStoryUri(selectedColor.bg),
        caption: caption.trim() || undefined,
      });
      toast.success('¡Tu historia fue compartida por 24 horas!');
      setCaption('');
      setSelectedImageUri(null);
      onClose();
    } catch {
      toast.error('No se pudo publicar tu historia. Intenta de nuevo.');
    } finally {
      setPublishing(false);
    }
  };

  const bottomSpace = kb.keyboardOpen
    ? kb.paddingBottom + space.md
    : Math.max(safeBottom, Platform.OS === 'android' ? 44 : space.lg);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View onLayout={kb.onLayout} style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[
            styles.container,
            {
              backgroundColor: selectedImageUri ? '#000000' : selectedColor.bg,
              paddingTop: Math.max(safeTop, Platform.OS === 'android' ? 32 : space.md) + space.sm,
              paddingBottom: bottomSpace,
            },
          ]}>
          {selectedImageUri ? (
            <Image source={{ uri: selectedImageUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : null}

          {/* Encabezado limpio estilo WhatsApp / Instagram con acción rápida Publicar */}
          <View style={styles.header}>
            <IconButton icon={<X size={24} color="#FFFFFF" />} label="Cerrar" variant="plain" size={40} onPress={onClose} />
            <View style={styles.headerTools}>
              {!selectedImageUri ? (
                <IconButton icon={<Palette size={21} color="#FFFFFF" />} label="Cambiar color" variant="plain" size={38} onPress={cycleColor} />
              ) : (
                <IconButton
                  icon={<Trash2 size={20} color="#FF453A" />}
                  label="Quitar foto"
                  variant="plain"
                  size={38}
                  onPress={() => setSelectedImageUri(null)}
                />
              )}
              <IconButton icon={<Camera size={21} color="#FFFFFF" />} label="Cámara" variant="plain" size={38} onPress={handleTakePhoto} />
              <IconButton icon={<ImageIcon size={21} color="#FFFFFF" />} label="Galería" variant="plain" size={38} onPress={handlePickImage} />
              <PressableScale
                onPress={() => void handleCreate()}
                disabled={publishing}
                style={[styles.topPublishPill, { opacity: publishing ? 0.55 : 1 }]}>
                <Txt variant="footnote" color="#000000" style={{ fontWeight: '800' }}>
                  {publishing ? 'Subiendo...' : 'Publicar'}
                </Txt>
              </PressableScale>
            </View>
          </View>

        {/* Área central: texto grande centrado estilo estado de WhatsApp */}
        <ScrollView
          contentContainerStyle={styles.contentScroll}
          keyboardShouldPersistTaps="handled"
          bounces={false}>
          <TextInput
            style={[
              styles.captionInput,
              selectedImageUri && styles.captionOverPhoto,
            ]}
            placeholder={selectedImageUri ? 'Agrega un texto a tu foto...' : 'Escribe un estado...'}
            placeholderTextColor="rgba(255, 255, 255, 0.72)"
            multiline
            maxLength={140}
            value={caption}
            onChangeText={setCaption}
            autoFocus={!selectedImageUri}
          />
        </ScrollView>

        {/* Selector minimalista de colores sólidos estilo WhatsApp si no hay foto */}
        {!selectedImageUri ? (
          <View style={styles.colorRow}>
            {TEXT_STORY_COLORS.map((item) => {
              const active = item.id === selectedColor.id;
              return (
                <PressableScale
                  key={item.id}
                  onPress={() => setSelectedColor(item)}
                  style={[styles.colorDot, { backgroundColor: item.bg }, active && styles.colorDotActive]}
                  accessibilityLabel={item.name}>
                  {active ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
                </PressableScale>
              );
            })}
          </View>
        ) : null}

        <View style={styles.footer}>
          <Button
            title={publishing ? 'Publicando...' : 'Compartir en Tu Historia (24h)'}
            variant="flash"
            loading={publishing}
            icon={<Sparkles size={18} color="#000000" />}
            onPress={() => void handleCreate()}
            style={{ width: '100%' }}
          />
        </View>
      </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    zIndex: 10,
  },
  headerTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  topPublishPill: {
    backgroundColor: '#D4FF00',
    paddingHorizontal: space.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    marginLeft: 4,
  },
  contentScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.xxl,
    paddingVertical: space.lg,
  },
  captionInput: {
    width: '100%',
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 38,
  },
  captionOverPhoto: {
    fontSize: 22,
    lineHeight: 28,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  colorRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
  },
  colorDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotActive: {
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.15 }],
  },
  footer: {
    paddingHorizontal: space.lg,
    paddingTop: space.xs,
  },
});
