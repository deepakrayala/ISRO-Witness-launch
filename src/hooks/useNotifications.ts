import { useCallback, useEffect, useState } from 'react';
import {
  getDeviceSubscriptionState,
  getNotificationPermission,
  requestBrowserNotificationPermission,
  sendTestBrowserNotification,
  type LocalNotificationResult,
} from '../services/notificationService';
import type {
  DeviceSubscriptionState,
  NotificationPermissionState,
} from '../types';

export function useNotifications() {
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission()
  );
  const [subscriptionState, setSubscriptionState] = useState<DeviceSubscriptionState>(() =>
    getDeviceSubscriptionState()
  );

  const refresh = useCallback(() => {
    setPermission(getNotificationPermission());
    setSubscriptionState(getDeviceSubscriptionState());
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [refresh]);

  const requestPermission = useCallback(async (): Promise<NotificationPermissionState> => {
    const result = await requestBrowserNotificationPermission();
    refresh();
    return result;
  }, [refresh]);

  const sendTest = useCallback(async (): Promise<LocalNotificationResult> => {
    const result = await sendTestBrowserNotification();
    refresh();
    return result;
  }, [refresh]);

  return {
    permission,
    subscriptionState,
    requestPermission,
    sendTest,
    refresh,
  };
}
