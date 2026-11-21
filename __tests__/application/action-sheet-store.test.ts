import { actionSheet, useActionSheet } from '@/application/action-sheet-store';

beforeEach(() => {
  actionSheet.close();
});

describe('Hoja de acciones global (useActionSheet)', () => {
  it('abre opciones múltiples para Momento del día y Chat sin depender de Alert.alert', () => {
    const viewProfile = jest.fn();
    const deleteMoment = jest.fn();

    actionSheet.show({
      title: 'Bárbara Díaz',
      options: [
        { label: 'Ver perfil', icon: 'profile', onPress: viewProfile },
        { label: 'Eliminar', icon: 'delete', tone: 'destructive', onPress: deleteMoment },
      ],
    });

    const current = useActionSheet.getState().current;
    expect(current?.title).toBe('Bárbara Díaz');
    expect(current?.cancelLabel).toBe('Cancelar');
    expect(current?.options.map((o) => o.label)).toEqual(['Ver perfil', 'Eliminar']);
    expect(current?.options[1]?.tone).toBe('destructive');
  });

  it('reemplaza el menú abierto cuando una opción abre una confirmación secuencial', () => {
    const confirmDelete = jest.fn();

    actionSheet.show({
      title: 'Autor',
      options: [
        {
          label: 'Eliminar',
          tone: 'destructive',
          onPress: () =>
            actionSheet.confirm({
              title: '¿Borrar tu momento?',
              message: 'Esta acción lo quitará del campus.',
              confirmLabel: 'Eliminar',
              onConfirm: confirmDelete,
            }),
        },
      ],
    });

    const menu = useActionSheet.getState().current!;
    const activeId = menu.id;
    useActionSheet.setState((state) => (state.current?.id === activeId ? { current: null } : state));
    menu.options[0]?.onPress();

    const confirm = useActionSheet.getState().current;
    expect(confirm).not.toBeNull();
    expect(confirm?.id).not.toBe(activeId);
    expect(confirm?.title).toBe('¿Borrar tu momento?');
    expect(confirm?.options[0]?.tone).toBe('destructive');

    confirm?.options[0]?.onPress();
    expect(confirmDelete).toHaveBeenCalledTimes(1);

    actionSheet.close();
    expect(useActionSheet.getState().current).toBeNull();
  });
});
