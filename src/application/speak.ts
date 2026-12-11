import { Platform } from 'react-native';
import { useCallback, useEffect, useState } from 'react';

import { toast } from '@/application/toast-store';

type SpeechListener = (speakingId: string | null) => void;

let currentSpeakingId: string | null = null;
let activeToken = 0;
let pendingSpeakTimer: ReturnType<typeof setTimeout> | null = null;
let watchdogTimer: ReturnType<typeof setTimeout> | null = null;
let voicesWarmed = false;
const listeners = new Set<SpeechListener>();

const notify = () => {
  for (const listener of listeners) listener(currentSpeakingId);
};

const clearTimers = () => {
  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  if (watchdogTimer) {
    clearTimeout(watchdogTimer);
    watchdogTimer = null;
  }
};

const isIOSWebKit = (): boolean =>
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

const warmVoices = () => {
  if (voicesWarmed || !isSpeechSupported()) return;
  voicesWarmed = true;
  try {
    const synth = window.speechSynthesis;
    synth.getVoices();
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', () => {
        synth.getVoices();
      });
    }
  } catch {
    // Ignora si el navegador bloquea consulta anticipada de voces.
  }
};

const pickBestVoice = (lang: 'es' | 'en'): SpeechSynthesisVoice | undefined => {
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return undefined;
    const preferred = lang === 'en' ? ['en-us', 'en-gb', 'en'] : ['es-mx', 'es-419', 'es-us', 'es-es', 'es'];
    for (const tag of preferred) {
      const exact = voices.find((v) => v.lang.toLowerCase() === tag);
      if (exact) return exact;
      const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(tag));
      if (prefix) return prefix;
    }
    return undefined;
  } catch {
    return undefined;
  }
};

export const isSpeechSupported = (): boolean =>
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof window.SpeechSynthesisUtterance !== 'undefined';

export const stopSpeaking = () => {
  activeToken += 1;
  clearTimers();
  if (isSpeechSupported()) {
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
    } catch {
      // Ignora si el navegador bloquea la cancelación fuera de gesto.
    }
  }
  if (currentSpeakingId !== null) {
    currentSpeakingId = null;
    notify();
  }
};

const dispatchUtterance = (id: string, clean: string, lang: 'es' | 'en', token: number, allowVoiceBind: boolean) => {
  try {
    const synth = window.speechSynthesis;
    if (synth.paused) {
      try {
        synth.resume();
      } catch {
        // Sin soporte de resume.
      }
    }

    const utterance = new window.SpeechSynthesisUtterance(clean);
    const voice = allowVoiceBind ? pickBestVoice(lang) : undefined;
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = lang === 'en' ? 'en-US' : 'es-MX';
    }
    utterance.rate = 0.96;
    utterance.pitch = 1;
    utterance.volume = 1;

    let started = false;

    utterance.onstart = () => {
      if (token !== activeToken) return;
      started = true;
      if (watchdogTimer) clearTimeout(watchdogTimer);
      // Respaldo por si Safari/iOS PWA no dispara onend tras finalizar locución larga.
      const maxWaitMs = Math.max(8000, Math.min(45000, clean.length * 140));
      watchdogTimer = setTimeout(() => {
        if (token === activeToken && currentSpeakingId === id && !synth.speaking && !synth.pending) {
          currentSpeakingId = null;
          notify();
        }
      }, maxWaitMs);
    };

    utterance.onend = () => {
      if (token !== activeToken) return;
      clearTimers();
      if (currentSpeakingId === id) {
        currentSpeakingId = null;
        notify();
      }
    };

    utterance.onerror = () => {
      if (token !== activeToken) return;
      clearTimers();
      // En iOS WebKit a veces falla con una voz descargada específica: reintenta una vez solo con `lang`.
      if (allowVoiceBind && voice && !started) {
        dispatchUtterance(id, clean, lang, token, false);
        return;
      }
      if (currentSpeakingId === id) {
        currentSpeakingId = null;
        notify();
      }
      toast.info('Revisa el volumen o modo silencio de tu dispositivo para escuchar la lectura.');
    };

    synth.speak(utterance);

    // En iOS PWA standalone, un utterance congelado nunca dispara onstart ni onerror: desbloquea el estado.
    watchdogTimer = setTimeout(() => {
      if (token !== activeToken || started) return;
      if (!synth.speaking && !synth.pending) {
        if (allowVoiceBind && voice) {
          dispatchUtterance(id, clean, lang, token, false);
          return;
        }
        currentSpeakingId = null;
        notify();
        toast.info('Voz pausada por el sistema: desactiva el modo silencio en tu dispositivo.');
      }
    }, 1800);
  } catch {
    clearTimers();
    if (token === activeToken && currentSpeakingId === id) {
      currentSpeakingId = null;
      notify();
    }
  }
};

/** Lee un texto en voz alta usando Web Speech API con compatibilidad reforzada para iPhone Safari / PWA. */
export const speakText = (id: string, text: string, lang: 'es' | 'en' = 'es'): boolean => {
  const clean = text.trim();
  if (!clean || !isSpeechSupported()) return false;
  warmVoices();

  if (currentSpeakingId === id) {
    stopSpeaking();
    return false;
  }

  const synth = window.speechSynthesis;
  const wasBusy = synth.speaking || synth.pending;

  clearTimers();
  activeToken += 1;
  const token = activeToken;
  currentSpeakingId = id;
  notify();

  if (wasBusy) {
    try {
      synth.cancel();
    } catch {
      // Ignora error de cancelación.
    }
    if (isIOSWebKit()) {
      // En iOS WebKit, cancel() + speak() en el mismo tick cancela la nueva frase.
      pendingSpeakTimer = setTimeout(() => {
        pendingSpeakTimer = null;
        if (token === activeToken) dispatchUtterance(id, clean, lang, token, true);
      }, 65);
      return true;
    }
  }

  dispatchUtterance(id, clean, lang, token, true);
  return true;
};

/** Hook React sincronizado con el estado global del lector de voz. */
export const useSpeechReader = (lang: 'es' | 'en' = 'es') => {
  const [speakingId, setSpeakingId] = useState<string | null>(currentSpeakingId);

  useEffect(() => {
    warmVoices();
    const listener: SpeechListener = (id) => setSpeakingId(id);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const toggle = useCallback((id: string, text: string) => speakText(id, text, lang), [lang]);

  return {
    supported: isSpeechSupported(),
    speakingId,
    toggle,
    stop: stopSpeaking,
  };
};
