import { useMemo, useState } from 'react';
import { Beef, Ham, Leaf, Wine, type LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { getLocalDateKey, getMealDateKey, getWeekDates } from '@/utils/dateUtils';
import { FIBER_DAILY_GOAL_G, WATCH_ITEMS, countWatchedFoods, mealFiber, type WatchId } from '@/utils/foodWatch';

type WatchMeal = { date?: string; name?: string; fiber?: number; totalFiber?: number };

const WATCH_ICONS: Record<WatchId, LucideIcon> = {
  'processed-meat': Ham,
  'red-meat': Beef,
  alcohol: Wine,
};

function mealDay(meal: WatchMeal): string {
  return getMealDateKey(meal.date) || (meal.date?.includes('T') ? meal.date.split('T')[0] : meal.date) || '';
}

/** Fibre against its goal plus processed meat, red meat and alcohol entries, for today or this Sun–Sat week. */
export function FoodWatchCard({ meals = [] }: { meals?: WatchMeal[] }) {
  const [period, setPeriod] = useState<'day' | 'week'>('day');
  const { fiber, goal, counts, entries } = useMemo(() => {
    const days = period === 'day'
      ? new Set([getLocalDateKey()])
      : new Set(getWeekDates().map((date) => getLocalDateKey(date)));
    const inPeriod = meals.filter((meal) => days.has(mealDay(meal)));
    return {
      fiber: inPeriod.reduce((sum, meal) => sum + mealFiber(meal), 0),
      goal: FIBER_DAILY_GOAL_G * (period === 'day' ? 1 : 7),
      counts: countWatchedFoods(inPeriod),
      entries: inPeriod.length,
    };
  }, [meals, period]);

  const fiberPct = Math.min(100, Math.round((fiber / goal) * 100));
  const fiberLeft = Math.max(0, goal - fiber);
  const periodLabel = period === 'day' ? 'today' : 'this week';

  return (
    <Card
      className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200/40 p-4 shadow-lg"
      data-testid="food-watch-card"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-gray-900">Fibre & foods to watch</h3>
        <div className="flex shrink-0 rounded-md bg-amber-200/70 p-0.5" role="group" aria-label="Period to show">
          {(['day', 'week'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setPeriod(option)}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold ${period === option ? 'bg-orange-700 on-color' : 'bg-amber-100 text-gray-800'}`}
              aria-pressed={period === option}
              data-testid={`button-food-watch-${option}`}
            >
              {option === 'day' ? 'Today' : 'This week'}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-white/60 p-3" data-testid={`fiber-progress-${period}`}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
            <Leaf className="h-4 w-4 text-green-700" />
            Fibre
          </span>
          <span className="text-sm font-semibold tabular-nums text-gray-900">
            {Math.round(fiber)}g <span className="font-normal text-gray-700">/ {goal}g</span>
          </span>
        </div>
        <div className="mt-2 h-2.5 rounded-full bg-amber-200/80 overflow-hidden">
          <div className="h-full rounded-full bg-green-600 transition-all duration-500" style={{ width: `${fiberPct}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-gray-700">
          {fiberLeft > 0
            ? `${Math.round(fiberLeft)}g to go ${periodLabel}. Beans, lentils, whole grains, fruit and vegetables add the most.`
            : `Goal reached ${periodLabel}.`}
          {period === 'week' && entries > 0 ? ` Averaging ${Math.round(fiber / 7)}g a day.` : ''}
        </p>
      </div>

      <ul className="mt-3 space-y-2" data-testid={`watch-list-${period}`}>
        {WATCH_ITEMS.map((item) => {
          const count = counts[item.id];
          const Icon = WATCH_ICONS[item.id];
          const over = period === 'week' && (item.weeklyLimit === null ? count > 0 : count > item.weeklyLimit);
          return (
            <li key={item.id} className="rounded-lg bg-white/60 p-3" data-testid={`watch-${item.id}-${period}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                  <Icon className="h-4 w-4 text-red-800" />
                  {item.label}
                </span>
                <span className={`text-sm font-semibold tabular-nums ${over ? 'text-red-800' : 'text-gray-900'}`}>
                  {count} {count === 1 ? 'entry' : 'entries'}
                  {period === 'week' && item.weeklyLimit !== null && (
                    <span className="font-normal text-gray-700"> / {item.weeklyLimit}</span>
                  )}
                </span>
              </div>
              <p className="mt-1 text-xs leading-snug text-gray-700">{item.guide}</p>
            </li>
          );
        })}
      </ul>

      <p className="mt-2 text-[11px] leading-snug text-gray-600">
        Fibre comes from each logged food's nutrition (estimated for restaurant items). Meat and alcohol are counted from
        food names, using the same tags as the Tracker, so each entry counts once whatever the portion.
      </p>
    </Card>
  );
}
