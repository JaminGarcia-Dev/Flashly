import { router } from 'expo-router';

import { actionSheet } from '@/application/action-sheet-store';
import { useFeed } from '@/application/feed-store';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useErrorText } from '@/components/localize-error';
import type { Moment, ReactionType } from '@/domain/moment';

/**
 * Acciones sobre una publicación del campus: dar corazón y menú `...`
 * (ver perfil, borrar publicación propia/admin o reportar) usando hojas compatibles con Web/PWA y nativo.
 */
export const useMomentActions = () => {
  const { t } = useLang();
  const errorText = useErrorText();
  const uid = useSession((s) => s.student?.uid ?? '');
  const isAdmin = useSession((s) => s.student?.isAdmin === true);

  const fail = (error: unknown) => toast.error(errorText(error));

  const like = (moment: Moment, reaction: ReactionType = 'heart') => {
    useFeed.getState().like(moment, uid, reaction).catch(fail);
  };

  const remove = (moment: Moment, title: string, body: string) =>
    actionSheet.confirm({
      title,
      message: body,
      confirmLabel: t.common.delete,
      cancelLabel: t.common.cancel,
      destructive: true,
      onConfirm: () => {
        useFeed
          .getState()
          .remove(moment)
          .then(() => toast.success(t.today.deleted))
          .catch(fail);
      },
    });

  const report = (moment: Moment) =>
    actionSheet.confirm({
      title: t.today.reportTitle,
      message: t.today.reportBody,
      confirmLabel: t.common.report,
      cancelLabel: t.common.cancel,
      destructive: true,
      onConfirm: () => {
        useFeed
          .getState()
          .report(moment, uid)
          .then(() => toast.success(t.today.reported))
          .catch(fail);
      },
    });

  const openAuthor = (moment: Moment) => {
    if (moment.authorId === uid) router.navigate('/(tabs)/profile');
    else router.push({ pathname: '/user/[id]', params: { id: moment.authorId } });
  };

  const more = (moment: Moment) => {
    const isMine = moment.authorId === uid;
    actionSheet.show({
      title: moment.authorName,
      cancelLabel: t.common.cancel,
      options: [
        {
          label: t.moment.viewProfile,
          icon: 'profile',
          onPress: () => openAuthor(moment),
        },
        isMine
          ? {
              label: t.common.delete,
              icon: 'delete',
              tone: 'destructive',
              onPress: () => remove(moment, t.today.deleteTitle, t.today.deleteBody),
            }
          : isAdmin
            ? {
                label: t.common.delete,
                icon: 'delete',
                tone: 'destructive',
                onPress: () => remove(moment, t.today.adminDeleteTitle, t.today.adminDeleteBody),
              }
            : {
                label: t.common.report,
                icon: 'report',
                tone: 'destructive',
                onPress: () => report(moment),
              },
      ],
    });
  };

  return { uid, like, more, openAuthor };
};
