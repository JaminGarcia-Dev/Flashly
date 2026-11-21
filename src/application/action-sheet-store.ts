import { create } from 'zustand';

export type ActionSheetIcon = 'profile' | 'delete' | 'report' | 'copy';

export type ActionSheetOption = {
  label: string;
  tone?: 'default' | 'destructive';
  icon?: ActionSheetIcon;
  onPress: () => void;
};

export type ActionSheetRequest = {
  id: number;
  title?: string;
  message?: string;
  cancelLabel: string;
  options: ActionSheetOption[];
};

type ConfirmInput = {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
};

type ActionSheetState = {
  current: ActionSheetRequest | null;
  show: (input: Omit<ActionSheetRequest, 'id' | 'cancelLabel'> & { cancelLabel?: string }) => void;
  confirm: (input: ConfirmInput) => void;
  close: () => void;
};

let seq = 0;

/**
 * Estado global de hojas de acciones y confirmaciones compatible con Web/PWA (iOS y Android) y nativo.
 * Sustituye `Alert.alert` multi-botón que no tiene UI en `react-native-web`.
 */
export const useActionSheet = create<ActionSheetState>((set) => ({
  current: null,
  show: ({ cancelLabel = 'Cancelar', ...rest }) => {
    seq += 1;
    set({ current: { id: seq, cancelLabel, ...rest } });
  },
  confirm: ({ title, message, confirmLabel, cancelLabel = 'Cancelar', destructive = true, onConfirm }) => {
    seq += 1;
    set({
      current: {
        id: seq,
        title,
        message,
        cancelLabel,
        options: [
          {
            label: confirmLabel,
            tone: destructive ? 'destructive' : 'default',
            icon: destructive ? 'delete' : undefined,
            onPress: onConfirm,
          },
        ],
      },
    });
  },
  close: () => set({ current: null }),
}));

export const actionSheet = {
  show: (input: Parameters<ActionSheetState['show']>[0]) => useActionSheet.getState().show(input),
  confirm: (input: Parameters<ActionSheetState['confirm']>[0]) => useActionSheet.getState().confirm(input),
  close: () => useActionSheet.getState().close(),
};
