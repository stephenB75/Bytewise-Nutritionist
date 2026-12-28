import { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useSnack } from '@/app/snack';
import { Panel } from '@/app/ui';
import {
  OS_NOTIFICATIONS_PREF_EVENT,
  areOsNotificationsEnabled,
  getOsNotificationPermission,
  setOsNotificationsEnabled,
  type OsNotificationPermission,
  usesNativeNotifications,
} from '@/services/localNotifications';
import { refreshPushIfPermitted, unregisterPush } from '@/services/pushNotifications';

function permissionHint(permission: OsNotificationPermission, enabled: boolean): string {
  if (!usesNativeNotifications()) {
    return 'Alerts work in the iPhone app. Messages under the bell always stay in the app.';
  }
  if (!enabled) {
    return 'Alerts and reminders are off. You can still read messages under the bell.';
  }
  if (permission === 'denied') {
    return 'Your iPhone is blocking alerts. Turn them on in Settings, under Notifications, then Bytewise.';
  }
  if (permission === 'granted') {
    return "You'll get meal and water reminders, fasting alerts and news from friends.";
  }
  return 'Your iPhone will ask for permission.';
}

export function NotificationPreferences() {
  const snack = useSnack();
  const [enabled, setEnabled] = useState(() => areOsNotificationsEnabled());
  const [permission, setPermission] = useState<OsNotificationPermission>('unavailable');
  const [busy, setBusy] = useState(false);

  const refreshPermission = useCallback(async () => {
    setPermission(await getOsNotificationPermission());
  }, []);

  useEffect(() => {
    void refreshPermission();
    const onPref = (event: Event) => {
      const detail = (event as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === 'boolean') setEnabled(detail.enabled);
      void refreshPermission();
    };
    window.addEventListener(OS_NOTIFICATIONS_PREF_EVENT, onPref);
    return () => window.removeEventListener(OS_NOTIFICATIONS_PREF_EVENT, onPref);
  }, [refreshPermission]);

  const handleToggle = async (next: boolean) => {
    if (busy) return;
    setBusy(true);
    const previous = enabled;
    setEnabled(next);
    try {
      const result = await setOsNotificationsEnabled(next);
      setEnabled(result.enabled);
      setPermission(result.permission);

      if (!next) {
        await unregisterPush();
        snack('Notifications are off.');
      } else if (result.needsSettings) {
        snack('Turn on alerts for Bytewise in your iPhone settings.', { tone: 'error' });
      } else if (result.permission === 'granted' || result.permission === 'unavailable') {
        await refreshPushIfPermitted();
        snack(usesNativeNotifications() ? 'Notifications are on.' : 'Saved. Alerts work in the iPhone app.');
      }
    } catch (error) {
      console.warn('Could not update notification preference:', error);
      setEnabled(previous);
      snack("That couldn't be changed. Try again.", { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="flex items-center justify-between gap-4 p-4" data-testid="notification-preferences">
        <div className="min-w-0">
          <h2 className="text-base font-medium">Notifications</h2>
          <p className={`text-[15px] ${Capacitor.isNativePlatform() && enabled && permission === 'denied' ? 'text-danger' : 'text-soft'}`}>
            {permissionHint(permission, enabled)}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Notifications"
          data-testid="app-os-alerts-switch"
          disabled={busy}
          onClick={() => void handleToggle(!enabled)}
          className={`bw-toggle ${enabled ? 'bg-ink' : 'bg-ink/25'}`}
          style={{
            width: 52,
            height: 32,
            minWidth: 52,
            maxWidth: 52,
            minHeight: 32,
            maxHeight: 32,
            padding: 2,
            borderRadius: 9999,
            display: 'inline-flex',
            flexDirection: 'row',
            alignItems: 'center',
            boxSizing: 'border-box',
          }}
        >
          <span
            className="bw-toggle__thumb bg-white shadow-sm transition-transform duration-200"
            style={{
              width: 28,
              height: 28,
              minWidth: 28,
              minHeight: 28,
              borderRadius: 9999,
              transform: enabled ? 'translateX(20px)' : 'translateX(0)',
            }}
          />
        </button>
    </Panel>
  );
}
