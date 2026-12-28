import { assessFoodQuality } from '@shared/foodQuality';

/** FDA Daily Value for dietary fiber (2,000-calorie diet). */
export const FIBER_DAILY_GOAL_G = 28;
export const SUGAR_DAILY_LIMIT_G = 50;

export type WatchId = 'processed-meat' | 'red-meat' | 'alcohol';

export const WATCH_ITEMS: Array<{
  id: WatchId;
  label: string;
  /** Weekly entries before the count is highlighted; 0 means any entry is. */
  weeklyLimit: number;
  guide: string;
}> = [
  { id: 'processed-meat', label: 'Processed meat', weeklyLimit: 0, guide: 'best kept occasional' },
  { id: 'red-meat', label: 'Red meat', weeklyLimit: 3, guide: 'about 3 portions a week' },
  { id: 'alcohol', label: 'Alcohol', weeklyLimit: 7, guide: 'the less the better' },
];

type WatchMeal = { name?: string };

const concernCache = new Map<string, Set<string>>();

function concernIds(name: string): Set<string> {
  let ids = concernCache.get(name);
  if (!ids) {
    ids = new Set(assessFoodQuality({ name }).concerns.map((concern) => concern.id));
    concernCache.set(name, ids);
  }
  return ids;
}

/** Logged entries whose name carries each tag, using the same food tags the Tracker shows. */
export function countWatchedFoods(meals: WatchMeal[]): Record<WatchId, number> {
  const counts: Record<WatchId, number> = { 'processed-meat': 0, 'red-meat': 0, alcohol: 0 };
  for (const meal of meals) {
    const ids = concernIds(meal.name || '');
    for (const item of WATCH_ITEMS) {
      if (ids.has(item.id)) counts[item.id] += 1;
    }
  }
  return counts;
}
