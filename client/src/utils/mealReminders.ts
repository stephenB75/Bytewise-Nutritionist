import { getLocalDateKey, getMealDateKey } from '@/utils/dateUtils';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner';

export type MealReminder = {
  slot: MealSlot;
  /** Minutes after local midnight. */
  minuteOfDay: number;
  loggedToday: boolean;
};

type ReminderMeal = { date?: string; mealType?: string; loggedAt?: string | null };

const SLOT_WINDOWS: Record<MealSlot, { fallback: number; earliest: number; latest: number }> = {
  breakfast: { fallback: 9 * 60 + 30, earliest: 7 * 60, latest: 11 * 60 },
  lunch: { fallback: 13 * 60 + 30, earliest: 11 * 60 + 30, latest: 15 * 60 + 30 },
  dinner: { fallback: 19 * 60, earliest: 17 * 60, latest: 21 * 60 + 30 },
};

/** Remind this long after the person usually logs the meal, so on-time loggers never see it. */
const GRACE_MINUTES = 45;
const HISTORY_DAYS = 30;
/** Days of a slot needed before its usual time replaces the fallback. */
const MIN_DAYS_FOR_HABIT = 3;
/** With enough history, a slot logged on fewer than this share of logging days is treated as skipped on purpose. */
const MIN_DAYS_TO_JUDGE_SKIPS = 7;
const SKIPPED_SLOT_SHARE = 0.2;

/** `loggedAt` is only a clue to the meal when it was logged on the meal's own day. */
function slotFor(meal: ReminderMeal, loggedAt: Date | null): MealSlot | null {
  const type = (meal.mealType || '').toLowerCase();
  if (type === 'breakfast' || type === 'lunch' || type === 'dinner') return type;
  if (type === 'snack' || !loggedAt) return null;
  const hour = loggedAt.getHours();
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < 23) return 'dinner';
  return null;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * One reminder per main meal, timed from when the person usually logs it and
 * dropped for meals they habitually skip (e.g. no breakfast while fasting).
 */
export function planMealReminders(meals: ReminderMeal[], now: Date = new Date()): MealReminder[] {
  const today = getLocalDateKey(now);
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - HISTORY_DAYS);
  const cutoffKey = getLocalDateKey(cutoff);

  const loggingDays = new Set<string>();
  const slotDays: Record<MealSlot, Set<string>> = { breakfast: new Set(), lunch: new Set(), dinner: new Set() };
  const firstLogBySlotDay: Record<MealSlot, Map<string, number>> = {
    breakfast: new Map(),
    lunch: new Map(),
    dinner: new Map(),
  };
  const loggedToday = new Set<MealSlot>();

  for (const meal of meals) {
    const day = getMealDateKey(meal.date);
    if (!day || day < cutoffKey || day > today) continue;
    const loggedAtDate = meal.loggedAt ? new Date(meal.loggedAt) : null;
    const validLoggedAt = loggedAtDate && !Number.isNaN(loggedAtDate.getTime()) ? loggedAtDate : null;
    // Back-filled entries (logged on a later day) say nothing about when the meal was eaten.
    const loggedAt = validLoggedAt && getLocalDateKey(validLoggedAt) === day ? validLoggedAt : null;
    const slot = slotFor(meal, loggedAt);
    if (day === today) {
      if (slot) loggedToday.add(slot);
      continue;
    }
    loggingDays.add(day);
    if (!slot) continue;
    slotDays[slot].add(day);
    if (!loggedAt) continue;
    const minute = loggedAt.getHours() * 60 + loggedAt.getMinutes();
    const earliest = firstLogBySlotDay[slot].get(day);
    if (earliest === undefined || minute < earliest) firstLogBySlotDay[slot].set(day, minute);
  }

  return (Object.keys(SLOT_WINDOWS) as MealSlot[]).flatMap((slot) => {
    const window = SLOT_WINDOWS[slot];
    const usualTimes = Array.from(firstLogBySlotDay[slot].values());
    if (
      loggingDays.size >= MIN_DAYS_TO_JUDGE_SKIPS
      && slotDays[slot].size / loggingDays.size < SKIPPED_SLOT_SHARE
      && !loggedToday.has(slot)
    ) {
      return [];
    }
    const minuteOfDay = usualTimes.length >= MIN_DAYS_FOR_HABIT
      ? Math.min(window.latest, Math.max(window.earliest, median(usualTimes) + GRACE_MINUTES))
      : window.fallback;
    return [{ slot, minuteOfDay, loggedToday: loggedToday.has(slot) }];
  });
}
