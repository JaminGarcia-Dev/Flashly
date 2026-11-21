import {
  createAudioPlayer,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  type AudioPlayer,
} from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ensureMicrophonePermission } from '@/application/audio-permissions';
import { toast } from '@/application/toast-store';
import { services } from '@/infrastructure/container';

export type RecordedVoiceNote = {
  url: string;
  durationSec: number;
  formattedDuration: string;
};

/**
 * Encapsula grabación y reproducción de notas de voz con limpieza segura de timers y reproductor al desmontar.
 */
export const useVoiceChatAudio = (uploadFolder: string, filePrefix = 'voice') => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const recordInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const activePlayerRef = useRef<AudioPlayer | null>(null);

  const clearTimer = useCallback(() => {
    if (recordInterval.current) {
      clearInterval(recordInterval.current);
      recordInterval.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      if (activePlayerRef.current) {
        try {
          activePlayerRef.current.pause();
          activePlayerRef.current.remove();
        } catch {}
        activePlayerRef.current = null;
      }
    };
  }, [clearTimer]);

  const startRecording = useCallback(async () => {
    try {
      const granted = await ensureMicrophonePermission();
      if (!granted) return;
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();

      clearTimer();
      setIsRecording(true);
      setRecordingSec(0);
      recordInterval.current = setInterval(() => {
        setRecordingSec((sec) => sec + 1);
      }, 1000);
    } catch {
      toast.error('No se pudo iniciar la grabación');
    }
  }, [clearTimer, recorder]);

  const cancelRecording = useCallback(async () => {
    clearTimer();
    try {
      await recorder.stop();
    } catch {}
    setIsRecording(false);
    setRecordingSec(0);
    toast.info('Grabación cancelada');
  }, [clearTimer, recorder]);

  const finishRecording = useCallback(async (): Promise<RecordedVoiceNote | null> => {
    clearTimer();
    const durationSec = Math.max(1, recordingSec);
    const mins = Math.floor(durationSec / 60);
    const secs = durationSec % 60;
    const formattedDuration = `${mins}:${String(secs).padStart(2, '0')}`;

    try {
      await recorder.stop();
      const localUri = recorder.uri;
      setIsRecording(false);
      setRecordingSec(0);

      if (!localUri) {
        toast.error('No se pudo capturar el audio');
        return null;
      }

      let finalUrl = localUri;
      if (services.photos.uploadMedia) {
        try {
          finalUrl = await services.photos.uploadMedia(
            localUri,
            { folder: uploadFolder, name: `${filePrefix}-${Date.now()}` },
            'audio',
          );
        } catch (err) {
          toast.error(err instanceof Error ? err.message : 'No se pudo subir la nota de voz');
          return null;
        }
      }

      return { url: finalUrl, durationSec, formattedDuration };
    } catch {
      setIsRecording(false);
      setRecordingSec(0);
      toast.error('Error al guardar la nota de voz');
      return null;
    }
  }, [clearTimer, filePrefix, recorder, recordingSec, uploadFolder]);

  const togglePlayback = useCallback(
    async (messageId: string, url?: string) => {
      try {
        if (playingAudioId === messageId) {
          activePlayerRef.current?.pause();
          setPlayingAudioId(null);
          return;
        }

        if (activePlayerRef.current) {
          activePlayerRef.current.pause();
          activePlayerRef.current.remove();
          activePlayerRef.current = null;
        }

        if (!url) {
          toast.info('Esta nota de voz no contiene archivo de audio');
          return;
        }

        await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
        const player = createAudioPlayer({ uri: url });
        activePlayerRef.current = player;
        player.play();
        setPlayingAudioId(messageId);

        player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish) {
            setPlayingAudioId(null);
          }
        });
      } catch {
        toast.error('No se pudo reproducir el audio');
        setPlayingAudioId(null);
      }
    },
    [playingAudioId],
  );

  return {
    isRecording,
    recordingSec,
    playingAudioId,
    startRecording,
    cancelRecording,
    finishRecording,
    togglePlayback,
  };
};
