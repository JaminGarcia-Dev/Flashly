import { router } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useUnreadChat } from '@/application/chat-store';
import { useSession } from '@/application/session-store';
import { useLang } from '@/application/use-lang';
import { useResponsive } from '@/application/use-responsive';
import { radius, usePalette } from '@/constants/theme';

import { PressableScale, Txt } from './ui';

/** Acceso al chat público de todo el campus con etiqueta clara ("Campus") y contador de mensajes activos. */
export const ChatButton = () => {
  const c = usePalette();
  const { t } = useLang();
  const { width, isExtraLargeFont } = useResponsive();
  const uid = useSession((s) => s.student?.uid ?? '');
  const unread = useUnreadChat(uid);
  const compactLabel = width >= 350 && !isExtraLargeFont;

  return (
    <PressableScale
      onPress={() => router.push('/campus-chat')}
      haptic="light"
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `${t.today.chat} (${unread})` : t.today.chat}
      style={[
        styles.pill,
        {
          backgroundColor: c.tintFill,
          borderColor: c.accentBorder,
        },
      ]}>
      <MessageCircle size={18} color={c.tint} />
      {compactLabel ? (
        <Txt variant="caption" color={c.tint} style={{ fontWeight: '800' }}>
          Campus
        </Txt>
      ) : null}
      {unread > 0 ? (
        <View style={[styles.badge, { backgroundColor: c.tint }]}>
          <Txt variant="caption" color={c.onTint} style={styles.badgeText}>
            {unread > 99 ? '99+' : String(unread)}
          </Txt>
        </View>
      ) : null}
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexShrink: 0,
  },
  badge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 12,
  },
});
