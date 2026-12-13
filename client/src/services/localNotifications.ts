import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { MealReminder, MealSlot } from '@/utils/mealReminders';

const FASTING_COMPLETE_ID = 1001;
const WATER_AFTERNOON_ID = 1002;
const WATER_EVENING_ID = 1003;
const MEAL_LUNCH_ID = 1004;
const MEAL_DINNER_ID = 1005;
const WATER_GOAL_ID = 1006;
/** Rolling 7-day window so reminders still fire if the app stays closed. */
const REMINDER_DAYS = 7;
const WATER_AFTERNOON_BASE = 3000;
const WATER_EVENING_BASE = 3010;
const MEAL_LUNCH_BASE = 3020;
const MEAL_DINNER_BASE = 3030;
const MEAL_BREAKFAST_BASE = 3040;
const CALORIE_GOAL_ID = 1007;
const FASTING_MILESTONE_BASE = 1100;
const ACHIEVEMENT_ID_BASE = 2000;
const INTERNAL_ID_BASE = 4000;
/** User preference: deliver alerts via iOS/Android Local Notifications. Default on. */
const OS_NOTIFICATIONS_PREF_KEY = 'bytewise-os-notifications-enabled';
export const OS_NOTIFICATIONS_PREF_EVENT = 'os-notifications-pref-changed';
/** Fired when a toast-style alert should become a bell + OS notification on native. */
export const APP_ALERT_EVENT = 'bytewise-app-alert';
/** Bundled chime — required on iOS (omitting sound makes banners silent). */
const NOTIFICATION_SOUND = 'notification.wav';

const SIGNIFICANT_FASTING_HOURS = [12, 16, 18, 20, 24, 36, 48, 72];
const FASTING_MILESTONE_COPY: Record<number, { title: string; body: string }> = {
  12: { title: 'Half-Day Champion! 🌟', body: '12 hours down. Your body is in fat-burning mode.' },
  16: { title: '16-Hour Hero! 🏆', body: 'Classic 16:8 complete. Time to break your fast if this was your plan.' },
  18: { title: '18-Hour Warrior! ⚔️', body: '18 hours in. Mental clarity should be at its peak.' },
  20: { title: '20-Hour Legend! 👑', body: 'Warrior level reached. Deep ketosis is underway.' },
  24: { title: '24-Hour Master! 🌟', body: 'A full day of fasting. Peak autophagy unlocked.' },
  36: { title: '36-Hour Champion! 💎', body: 'Extended fast in progress. Cellular renewal is in full swing.' },
  48: { title: '48-Hour Legend! 🦅', body: 'Two full days. Extraordinary discipline.' },
  72: { title: '72-Hour Master! 🏔️', body: 'Three days complete. Maximum fasting benefits unlocked.' },
};

type TabId = 'home' | 'nutrition' | 'fasting' | 'daily' | 'profile';

type TapHandler = (tab?: TabId) => void;

let tapHandler: TapHandler | null = null;
let tapListenerAdded = false;

// Must stay synchronous: awaiting a Capacitor plugin proxy hangs forever on native.
function getPlugin() {
  if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('LocalNotifications')) {
    return null;
  }
  return LocalNotifications;
}

function fastingMilestoneId(hours: number): number {
  return FASTING_MILESTONE_BASE + hours;
}

function seriesIds(base: number): number[] {
  return Array.from({ length: REMINDER_DAYS }, (_, i) => base + i);
}

export type OsNotificationPermission = 'granted' | 'denied' | 'prompt' | 'unavailable';

/** In-app master switch for OS banners/reminders. Bell inbox is unaffected. */
export function areOsNotificationsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(OS_NOTIFICATIONS_PREF_KEY);
    if (raw === null) return true;
    return raw === '1' || raw === 'true';
  } catch {
    return true;
  }
}

function writeOsNotificationsPref(enabled: boolean): void {
  try {
    localStorage.setItem(OS_NOTIFICATIONS_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // ignore quota / private mode
  }
  window.dispatchEvent(new CustomEvent(OS_NOTIFICATIONS_PREF_EVENT, { detail: { enabled } }));
}

export async function getOsNotificationPermission(): Promise<OsNotificationPermission> {
  const plugin = getPlugin();
  if (!plugin) return 'unavailable';
  try {
    const { display } = await plugin.checkPermissions();
    if (display === 'granted') return 'granted';
    if (display === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'unavailable';
  }
}

async function ensurePermission(plugin: typeof LocalNotifications): Promise<boolean> {
  if (!areOsNotificationsEnabled()) return false;
  let { display } = await plugin.checkPermissions();
  if (display === 'prompt' || display === 'prompt-with-rationale') {
    ({ display } = await plugin.requestPermissions());
  }
  return display === 'granted';
}

async function cancelAllPending(plugin: typeof LocalNotifications): Promise<void> {
  try {
    const pending = await plugin.getPending();
    const ids = (pending.notifications || []).map((n) => n.id);
    await cancelIds(plugin, ids);
  } catch (error) {
    console.warn('Could not cancel pending local notifications:', error);
  }
  // Also clear known id ranges in case getPending is empty on some builds.
  const known = [
    FASTING_COMPLETE_ID,
    WATER_AFTERNOON_ID,
    WATER_EVENING_ID,
    MEAL_LUNCH_ID,
    MEAL_DINNER_ID,
    WATER_GOAL_ID,
    CALORIE_GOAL_ID,
    ...SIGNIFICANT_FASTING_HOURS.map(fastingMilestoneId),
    ...seriesIds(WATER_AFTERNOON_BASE),
    ...seriesIds(WATER_EVENING_BASE),
    ...seriesIds(MEAL_LUNCH_BASE),
    ...seriesIds(MEAL_DINNER_BASE),
    ...seriesIds(MEAL_BREAKFAST_BASE),
  ];
  await cancelIds(plugin, known);
}

/**
 * Master switch for iOS/Android Local Notifications (+ callers should unregister push when off).
 * Turning on requests OS permission when possible.
 */
export async function setOsNotificationsEnabled(enabled: boolean): Promise<{
  enabled: boolean;
  permission: OsNotificationPermission;
  needsSettings?: boolean;
}> {
  if (!enabled) {
    writeOsNotificationsPref(false);
    const plugin = getPlugin();
    if (plugin) await cancelAllPending(plugin);
    return { enabled: false, permission: await getOsNotificationPermission() };
  }

  writeOsNotificationsPref(true);
  const plugin = getPlugin();
  if (!plugin) {
    return { enabled: true, permission: 'unavailable' };
  }

  let { display } = await plugin.checkPermissions();
  if (display === 'prompt' || display === 'prompt-with-rationale') {
    ({ display } = await plugin.requestPermissions());
  }
  if (display !== 'granted') {
    return {
      enabled: true,
      permission: display === 'denied' ? 'denied' : 'prompt',
      needsSettings: display === 'denied',
    };
  }
  return { enabled: true, permission: 'granted' };
}

function isSameLocalDay(date: Date, other = new Date()): boolean {
  return date.getFullYear() === other.getFullYear()
    && date.getMonth() === other.getMonth()
    && date.getDate() === other.getDate();
}

function buildNotification(
  id: number,
  title: string,
  body: string,
  at: Date,
  tab: TabId,
): LocalNotificationSchema {
  return {
    id,
    title,
    body,
    sound: NOTIFICATION_SOUND,
    schedule: { at, allowWhileIdle: true },
    extra: { tab },
  };
}

async function cancelIds(plugin: typeof LocalNotifications, ids: number[]): Promise<void> {
  if (!ids.length) return;
  await plugin.cancel({ notifications: ids.map(id => ({ id })) });
}

/**
 * Schedules the OS notification for the end of a fast so it arrives even when the app
 * is closed. Re-scheduling replaces any earlier one. No-op on the web.
 */
export async function scheduleFastingCompleteNotification(endAt: Date, planName: string): Promise<void> {
  try {
    const plugin = getPlugin();
    if (!plugin) return;
    await cancelIds(plugin, [FASTING_COMPLETE_ID]);
    if (endAt.getTime() <= Date.now()) return;
    if (!(await ensurePermission(plugin))) return;

    await plugin.schedule({
      notifications: [
        buildNotification(
          FASTING_COMPLETE_ID,
          'Fasting Complete! 🎉',
          `Your ${planName} fast is done. Time to break your fast with a nutritious meal.`,
          endAt,
          'fasting',
        ),
      ],
    });
  } catch (error) {
    console.warn('Could not schedule fasting notification:', error);
  }
}

export async function cancelFastingCompleteNotification(): Promise<void> {
  try {
    const plugin = getPlugin();
    if (!plugin) return;
    await cancelIds(plugin, [FASTING_COMPLETE_ID]);
  } catch (error) {
    console.warn('Could not cancel fasting notification:', error);
  }
}

/** Upcoming 12h+ milestones so they still fire if the app is backgrounded. */
export async function scheduleFastingMilestoneNotifications(startAt: Date, targetDurationMs: number): Promise<void> {
  try {
    const plugin = getPlugin();
    if (!plugin) return;
    const ids = SIGNIFICANT_FASTING_HOURS.map(fastingMilestoneId);
    await cancelIds(plugin, ids);

    const endAt = startAt.getTime() + targetDurationMs;
    const upcoming = SIGNIFICANT_FASTING_HOURS
      .map(hours => {
        const at = new Date(startAt.getTime() + hours * 60 * 60 * 1000);
        return { hours, at };
      })
      .filter(({ at }) => at.getTime() > Date.now() + 30_000 && at.getTime() <= endAt + 1_000);

    if (!upcoming.length) return;
    if (!(await ensurePermission(plugin))) return;

    await plugin.schedule({
      notifications: upcoming.map(({ hours, at }) => {
        const copy = FASTING_MILESTONE_COPY[hours] || {
          title: `${hours}-Hour Milestone!`,
          body: `You've completed ${hours} hours of fasting.`,
        };
        return buildNotification(fastingMilestoneId(hours), copy.title, copy.body, at, 'fasting');
      }),
    });
  } catch (error) {
    console.warn('Could not schedule fasting milestone notifications:', error);
  }
}

export async function cancelFastingMilestoneNotifications(): Promise<void> {
  try {
    const plugin = getPlugin();
    if (!plugin) return;
    await cancelIds(plugin, SIGNIFICANT_FASTING_HOURS.map(fastingMilestoneId));
  } catch (error) {
    console.warn('Could not cancel fasting milestone notifications:', error);
  }
}

async function notifyNow(id: number, title: string, body: string, tab: TabId): Promise<void> {
  try {
    const plugin = getPlugin();
    if (!plugin) return;
    if (!(await ensurePermission(plugin))) return;
    await plugin.schedule({
      notifications: [
        buildNotification(id, title, body, new Date(Date.now() + 800), tab),
      ],
    });
  } catch (error) {
    console.warn('Could not show local notification:', error);
  }
}

export async function notifyWaterGoalReached(): Promise<void> {
  await notifyNow(
    WATER_GOAL_ID,
    'Daily Hydration Goal! 💧',
    "You've reached your 64 oz water goal today!",
    'home',
  );
}

export async function notifyCalorieGoalReached(goalCalories: number): Promise<void> {
  await notifyNow(
    CALORIE_GOAL_ID,
    'Daily Calorie Goal! 🎯',
    `Congratulations! You've reached your ${goalCalories} calorie goal today.`,
    'home',
  );
}

export async function notifyAchievementUnlocked(title: string, message: string): Promise<void> {
  const id = ACHIEVEMENT_ID_BASE + (Date.now() % 8000);
  await notifyNow(id, title, message, 'profile');
}

/**
 * Delivers every in-app alert as a real iOS/Android local notification
 * (banner + Notification Center + sound). No-op on web — callers keep toast/bell there.
 */
export async function notifyInternalAlert(
  title: string,
  body: string,
  tab: TabId = 'home',
): Promise<void> {
  const id = INTERNAL_ID_BASE + (Date.now() % 9000);
  await notifyNow(id, title, body, tab);
}

/** True when this device should prefer OS banners over in-app toasts. */
export function usesNativeNotifications(): boolean {
  return !!getPlugin();
}

/** Background sync/restore/backup chatter — never surface as OS banners or bell alerts. */
export function isSilentSystemAlert(title: string, body = ''): boolean {
  const text = `${title} ${body}`.toLowerCase();
  return (
    text.includes('data restored') ||
    text.includes('data backup') ||
    text.includes('backup complete') ||
    text.includes('backup recommended') ||
    text.includes('backed up') ||
    text.includes('syncing data') ||
    text.includes('secure backup') ||
    text.includes('data sync issue') ||
    (text.includes('restored') &&
      (text.includes('meal') || text.includes('item') || text.includes('account')))
  );
}

/**
 * On iOS/Android with OS notifications enabled, route an alert into the bell inbox
 * (via APP_ALERT_EVENT) instead of showing an in-app toast. Returns true when routed.
 */
export function routeAlertToNativeNotifications(opts: {
  title: string;
  description?: string;
  variant?: string;
}): boolean {
  if (!usesNativeNotifications() || !areOsNotificationsEnabled()) return false;
  const title = (opts.title || 'Bytewise').trim() || 'Bytewise';
  const body = (opts.description || title).trim() || title;
  // Swallow restore/backup/sync noise entirely (no toast, no OS banner, no bell).
  if (isSilentSystemAlert(title, body)) return true;
  const type = opts.variant === 'destructive' ? 'error' : 'info';
  window.dispatchEvent(
    new CustomEvent(APP_ALERT_EVENT, {
      detail: { type, title, message: body },
    }),
  );
  return true;
}

/** Next N clock times, skipping today when that day's goal is already met. */
function upcomingDailyTimes(hour: number, minute: number, skipToday: boolean): Date[] {
  const times: Date[] = [];
  for (let day = 0; times.length < REMINDER_DAYS && day < REMINDER_DAYS + 2; day++) {
    const at = new Date();
    at.setHours(hour, minute, 0, 0);
    at.setDate(at.getDate() + day);
    if (at.getTime() <= Date.now() + 30_000) continue;
    if (skipToday && isSameLocalDay(at)) continue;
    times.push(at);
  }
  return times;
}

function buildDailySeries(
  baseId: number,
  title: string,
  body: string,
  hour: number,
  minute: number,
  tab: TabId,
  skipToday: boolean,
): LocalNotificationSchema[] {
  return upcomingDailyTimes(hour, minute, skipToday).map((at, index) =>
    buildNotification(baseId + index, title, body, at, tab),
  );
}

const MEAL_REMINDER_COPY: Record<MealSlot, { baseId: number; title: string; body: string }> = {
  breakfast: {
    baseId: MEAL_BREAKFAST_BASE,
    title: 'Log breakfast 🍳',
    body: 'Had breakfast? Add it now while you remember.',
  },
  lunch: {
    baseId: MEAL_LUNCH_BASE,
    title: 'Log lunch 🍽️',
    body: "Had lunch? A quick add keeps today's totals right.",
  },
  dinner: {
    baseId: MEAL_DINNER_BASE,
    title: 'Log dinner 🍽️',
    body: 'Had dinner? Add it so today’s calories and fibre are complete.',
  },
};

/**
 * Schedules water and meal reminders for the next 7 days so they still fire
 * if the app stays closed. Skips today's copy once that goal or meal is logged.
 */
export async function syncDailyReminders(opts: {
  waterGlasses: number;
  mealReminders: MealReminder[];
}): Promise<void> {
  try {
    const plugin = getPlugin();
    if (!plugin) return;

    const idsToCancel = [
      WATER_AFTERNOON_ID,
      WATER_EVENING_ID,
      MEAL_LUNCH_ID,
      MEAL_DINNER_ID,
      ...seriesIds(WATER_AFTERNOON_BASE),
      ...seriesIds(WATER_EVENING_BASE),
      ...seriesIds(MEAL_LUNCH_BASE),
      ...seriesIds(MEAL_DINNER_BASE),
      ...seriesIds(MEAL_BREAKFAST_BASE),
    ];
    await cancelIds(plugin, idsToCancel);
    if (!areOsNotificationsEnabled()) return;
    if (!(await ensurePermission(plugin))) return;

    const waterGoalMet = opts.waterGlasses >= 8;
    const notifications = [
      ...buildDailySeries(
        WATER_AFTERNOON_BASE,
        'Hydration reminder 💧',
        'A glass of water now keeps you on track for 64 oz today.',
        15,
        0,
        'home',
        waterGoalMet,
      ),
      ...buildDailySeries(
        WATER_EVENING_BASE,
        'Evening hydration 💧',
        'You still have room before 64 oz. Finish the day hydrated.',
        19,
        0,
        'home',
        waterGoalMet,
      ),
      ...opts.mealReminders.flatMap(({ slot, minuteOfDay, loggedToday }) => {
        const copy = MEAL_REMINDER_COPY[slot];
        return buildDailySeries(
          copy.baseId,
          copy.title,
          copy.body,
          Math.floor(minuteOfDay / 60),
          minuteOfDay % 60,
          'nutrition',
          loggedToday,
        );
      }),
    ];

    if (notifications.length) {
      await plugin.schedule({ notifications });
    }
  } catch (error) {
    console.warn('Could not schedule daily reminders:', error);
  }
}

/** Opens the matching tab when a local notification is tapped. */
export async function watchLocalNotificationTaps(onOpen: TapHandler): Promise<void> {
  tapHandler = onOpen;
  const plugin = getPlugin();
  if (!plugin || tapListenerAdded) return;
  tapListenerAdded = true;
  try {
    await plugin.addListener('localNotificationActionPerformed', action => {
      const tab = action.notification.extra?.tab;
      if (tab === 'home' || tab === 'nutrition' || tab === 'fasting' || tab === 'daily' || tab === 'profile') {
        tapHandler?.(tab);
      }
    });
  } catch (error) {
    tapListenerAdded = false;
    console.warn('Could not watch local notification taps:', error);
  }
}
