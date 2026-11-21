import { useCallback, useEffect, useState } from 'react';
import { Dimensions, Keyboard, Platform, type LayoutChangeEvent } from 'react-native';

const measureKeyboardHeight = (
  endCoordinates: { height?: number; screenY?: number } | undefined,
  insetsBottom: number,
  isModal: boolean,
): number => {
  const reported = endCoordinates?.height ?? 0;
  if (Platform.OS !== 'android') return reported;

  const screenY = endCoordinates?.screenY ?? 0;
  const screenH = Dimensions.get('screen').height;
  const fromScreen = screenY > 0 && screenH > screenY ? Math.ceil(screenH - screenY) : 0;
  // En Android 15 edge-to-edge o dentro de <Modal>, endCoordinates.height a veces excluye la barra del sistema.
  if (isModal || insetsBottom > 0) {
    return Math.max(reported, fromScreen, reported + insetsBottom);
  }
  return Math.max(reported, fromScreen);
};

/**
 * Calcula en Android cuánto padding inferior hace falta exactamente para evitar que el teclado
 * tape el contenido sin duplicar espacio si el sistema ya aplicó `adjustResize` sobre el contenedor.
 * También expone `keyboardOpen` multiplataforma (iOS y Android) para ajustar barras inferiores.
 * IMPORTANTE: pasa `onLayout` al contenedor raíz (sin `paddingBottom`) y aplica `paddingBottom` adentro.
 */
export const useAndroidKeyboardPadding = (
  insetsBottom = 0,
  options?: { isModal?: boolean; extra?: number },
) => {
  const isModal = options?.isModal ?? false;
  const extra = options?.extra ?? 0;
  const [rawKbHeight, setRawKbHeight] = useState(0);
  const [outerHeight, setOuterHeight] = useState(0);
  const [closedHeight, setClosedHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (e) => {
      setRawKbHeight(
        Platform.OS === 'android'
          ? measureKeyboardHeight(e.endCoordinates, insetsBottom, isModal)
          : (e.endCoordinates?.height ?? 1),
      );
    });
    const hide = Keyboard.addListener(hideEvent, () => {
      setRawKbHeight(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [insetsBottom, isModal]);

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const h = e.nativeEvent.layout.height;
      setOuterHeight(h);
      if (rawKbHeight === 0 && h > 0) {
        setClosedHeight(h);
      }
    },
    [rawKbHeight],
  );

  const alreadyShrank =
    !isModal && rawKbHeight > 0 && closedHeight > 0 && outerHeight > 0
      ? Math.max(0, closedHeight - outerHeight)
      : 0;

  const paddingBottom =
    Platform.OS === 'android' && rawKbHeight > 0
      ? Math.max(0, rawKbHeight - alreadyShrank) + extra
      : 0;

  return {
    paddingBottom,
    onLayout,
    keyboardOpen: rawKbHeight > 0,
  };
};
