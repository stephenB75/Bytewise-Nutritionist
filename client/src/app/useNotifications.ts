import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_ALERT_EVENT, isSilentSystemAlert, notifyInternalAlert } from '@/services/localNotifications';

export type AppNotification = {
  id: string;
  type: 'achievement' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: Date;
};
export type Notify = (type: AppNotification['type'], title: string, message: string) => void;

const STORAGE_KEY = 'bytewise_notifications';
const MAX_KEPT = 50;
const REPEAT_WINDOW_MS = 8000;

// iOS can discard the web view whenever the app is in the background, so the list lives in localStorage.
function load(): AppNotification[] {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(stored)) return [];
    return stored
      .map((item: any) => ({ ...item, timestamp: new Date(item.timestamp) }))
      .filter((item) => item.id && item.title && !item.read && !Number.isNaN(item.timestamp.getTime()));
  } catch {
    return [];
  }
}

function tabFor(type: AppNotification['type'], title: string) {
  if (type === 'achievement' || /friend|request/i.test(title)) return 'profile';
  if (/fast/i.test(title) && !/breakfast/i.test(title)) return 'fasting';
  return 'home';
}

/** The bell list. Each entry is also shown as a banner by the phone in the native app. */
export function useNotifications() {
  const [notifications, setNotifications] = useState(load);
  const recent = useRef(new Map<string, number>());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
    } catch {
      // Storage full or unavailable; the list still works until the app closes.
    }
  }, [notifications]);

  const notify = useCallback<Notify>((type, title, message) => {
    if (isSilentSystemAlert(title, message)) return;
    const now = Date.now();
    const key = `${type}|${title}|${message}`;
    if (now - (recent.current.get(key) ?? 0) < REPEAT_WINDOW_MS) return;
    recent.current.set(key, now);
    setNotifications((list) => [
      { id: `${now}-${Math.random().toString(36).slice(2, 8)}`, type, title, message, timestamp: new Date() },
      ...list,
    ].slice(0, MAX_KEPT));
    void notifyInternalAlert(title, message, tabFor(type, title));
  }, []);

  useEffect(() => {
    // In the native app, toasts are raised through this event.
    const onAlert = (event: Event) => {
      const { type, title, message } = (event as CustomEvent).detail ?? {};
      if (title) notify(type === 'success' || type === 'achievement' ? type : 'info', title, message || title);
    };
    window.addEventListener(APP_ALERT_EVENT, onAlert);
    return () => window.removeEventListener(APP_ALERT_EVENT, onAlert);
  }, [notify]);

  return {
    notifications,
    notify,
    dismiss: (id: string) => setNotifications((list) => list.filter((item) => item.id !== id)),
    clear: () => setNotifications([]),
  };
}
