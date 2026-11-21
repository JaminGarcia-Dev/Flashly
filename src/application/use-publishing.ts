import { useMemo } from 'react';

import { services } from '@/infrastructure/container';

import { createChangeAvatar } from './change-avatar';
import { createPublishEvent } from './publish-event';
import { createPublishMoment } from './publish-moment';
import { createPublishPromotion } from './publish-promotion';
import { useSession } from './session-store';

/** Conectan los casos de uso con los servicios activos (Producción o Modo Demo en memoria). */
export const usePublishMoment = () => {
  const isDemo = useSession((s) => s.isDemo);
  return useMemo(() => {
    void isDemo;
    return createPublishMoment(services);
  }, [isDemo]);
};

export const usePublishEvent = () => {
  const isDemo = useSession((s) => s.isDemo);
  return useMemo(() => {
    void isDemo;
    return createPublishEvent(services);
  }, [isDemo]);
};

export const usePublishPromotion = () => {
  const isDemo = useSession((s) => s.isDemo);
  return useMemo(() => {
    void isDemo;
    return createPublishPromotion(services);
  }, [isDemo]);
};

export const useChangeAvatar = () => {
  const isDemo = useSession((s) => s.isDemo);
  const updateProfile = useSession((s) => s.updateProfile);
  return useMemo(() => {
    void isDemo;
    return createChangeAvatar({ ...services, updateProfile });
  }, [isDemo, updateProfile]);
};
