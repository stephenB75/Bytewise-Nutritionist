import { assessFoodQuality } from '@shared/foodQuality';

/** FDA Daily Value for dietary fiber (2,000-calorie diet). */
export const FIBER_DAILY_GOAL_G = 28;

export type WatchId = 'processed-meat' | 'red-meat' | 'alcohol';

export const WATCH_ITEMS: Array<{
  id: WatchId;
  label: string;
  /** Entries a week before the card flags it; null means no safe amount is set. */
  weeklyLimit: number | null;
  guide: string;
}> = [
  {
    id: 'processed-meat',
    label: 'Processed meat',
    weeklyLimit: null,
    guide: 'Known cause of colorectal cancer (IARC Group 1). Eat as little as possible.',
  },
  {
    id: 'red-meat',
    label: 'Red meat',
    weeklyLimit: 3,
    guide: 'Probable cause (IARC Group 2A). About 3 portions, 350–500 g cooked, a week at most.',
  },
  {
    id: 'alcohol',
    label: 'Alcohol',
    weeklyLimit: 7,
    guide: 'Known cause of 7 cancers (IARC Group 1). US guidance is up to 1 drink a day for women, 2 for men; less is safer.',
  },
];

type WatchMeal = { name?: string; fiber?: number; totalFiber?: number };

const concernCache = new Map<string, Set<string>>();

function concernIds(name: string): Set<string> {
  let ids = concernCache.get(name);
  if (!ids) {
    ids = new Set(assessFoodQuality({ name }).concerns.map((concern) => concern.id));
    concernCache.set(name, ids);
  }
  return ids;
}

export function mealFiber(meal: WatchMeal): number {
  return Number(meal.totalFiber ?? meal.fiber) || 0;
}

/** Logged entries whose name carries each cancer-linked tag, the same tags the Tracker shows. */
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
