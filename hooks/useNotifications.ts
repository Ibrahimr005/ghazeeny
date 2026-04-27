import { useEffect } from 'react';
import { setupNotifications } from '@/services/notifications';
import { useAuth } from './useAuth';

export function useNotifications() {
  const { session } = useAuth();
  const userId = session?.user?.id;

  useEffect(() => {
    if (!userId) return;
    void setupNotifications().catch(() => {});
  }, [userId]);
}
