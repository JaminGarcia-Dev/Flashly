import { useRef } from 'react';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';

/** Desactiva la selección nativa y callout de iOS/Android en elementos interactivos de Web/PWA. */
export const WEB_NO_SELECT_STYLE: StyleProp<ViewStyle> =
  Platform.OS === 'web'
    ? ({ userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' } as ViewStyle)
    : undefined;

/**
 * Unifica toque sostenido (`onLongPress`) y menú contextual Web (`onContextMenu`)
 * evitando que iOS Safari o Android Chrome solo copien el texto al mantener presionado.
 */
export const useHoldMenuProps = (onHold: () => void, delayLongPress = 280) => {
  const lastFiredAtRef = useRef(0);

  const trigger = () => {
    const now = Date.now();
    if (now - lastFiredAtRef.current < 450) return;
    lastFiredAtRef.current = now;
    onHold();
  };

  if (Platform.OS !== 'web') {
    return {
      delayLongPress,
      onLongPress: trigger,
    };
  }

  return {
    delayLongPress,
    onLongPress: trigger,
    onContextMenu: (event: { preventDefault?: () => void; stopPropagation?: () => void }) => {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      trigger();
    },
  };
};
