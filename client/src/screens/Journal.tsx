import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AINutritionAnalyzer } from '@/components/AINutritionAnalyzer';
import { FoodTypeTrendsCard } from '@/components/FoodTypeTrendsCard';
import { JournalHealthSuggestions } from '@/components/JournalHealthSuggestions';
import { NutritionTrendsCard } from '@/components/NutritionTrendsCard';
import { Input } from '@/components/ui/input';
import { sumMeals, type Goals } from '@/app/data';
import { Panel, ScreenBody, ScreenHeader } from '@/app/ui';
import { dayName, MealRow, shiftDate } from '@/screens/Today';
import type { LoggedMeal } from '@/lib/mealsApi';
import { getLocalDateKey, getWeekDates, parseDateKey } from '@/utils/dateUtils';

const DAYS_AT_FIRST = 7;
const MAX_RESULTS = 60;
const whole = (value: number) => Math.round(value).toLocaleString('en-US');

type Props = {
  today: string;
  meals: LoggedMeal[];
  goals: Goals;
  signedIn: boolean;
  onOpenDay: (date: string) => void;
  onEdit: (meal: LoggedMeal) => void;
  onCreateAccount: () => void;
};

export function JournalScreen({ today, meals, goals, signedIn, onOpenDay, onEdit, onCreateAccount }: Props) {
  const [query, setQuery] = useState('');
  const [daysShown, setDaysShown] = useState(DAYS_AT_FIRST);
  const byDay = useMemo(() => {
    const days = new Map<string, LoggedMeal[]>();
    for (const meal of meals) days.set(meal.date, [...(days.get(meal.date) ?? []), meal]);
    return Array.from(days).sort(([a], [b]) => b.localeCompare(a));
  }, [meals]);
  const recentMeals = useMemo(() => meals.filter((meal) => meal.date >= shiftDate(today, -31)), [meals, today]);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = words.length
    ? byDay.flatMap(([, dayMeals]) => dayMeals)
        .filter((meal) => words.every((word) => `${meal.name} ${meal.mealType}`.toLowerCase().includes(word)))
        .slice(0, MAX_RESULTS)
    : [];
  const label = (date: string) =>
    date >= shiftDate(today, -1) && date <= today
      ? dayName(date, today)
      : parseDateKey(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <div data-page="journal">
      <ScreenHeader title="Journal">
        <WeekBars today={today} byDay={byDay} goal={goals.calories} onOpenDay={onOpenDay} />
      </ScreenHeader>
      <ScreenBody>
        <div className="relative" data-testid="journal-search">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-soft" aria-hidden />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search everything you've logged"
            aria-label="Search your meals"
            className="h-[52px] rounded-xl pl-12 pr-12"
            data-testid="main-food-search"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center" aria-label="Clear search">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {words.length > 0 ? (
          found.length > 0 ? (
            <Panel className="py-1.5" data-testid="journal-search-results">
              {found.map((meal) => <MealRow key={meal.id} meal={meal} detail={label(meal.date)} onClick={() => onEdit(meal)} />)}
            </Panel>
          ) : (
            <p className="text-[15px] text-soft">Nothing you've logged matches "{query.trim()}".</p>
          )
        ) : (
          <>
            {byDay.length === 0 && (
              <p className="text-[15px] text-soft">Days you log will be listed here.</p>
            )}
            {byDay.length > 0 && (
              <Panel>
                <ul className="divide-y divide-line">
                  {byDay.slice(0, daysShown).map(([date, dayMeals]) => (
                    <li key={date}>
                      <button
                        type="button"
                        onClick={() => onOpenDay(date)}
                        className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2 text-left active:bg-ink/5"
                        data-testid={`journal-day-${date}`}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-medium">{label(date)}</span>
                          <span className="block truncate text-sm text-soft">
                            {dayMeals.length} {dayMeals.length === 1 ? 'food' : 'foods'}, {whole(sumMeals(dayMeals).protein)} g protein
                          </span>
                        </span>
                        <span className="tabular-nums">{whole(sumMeals(dayMeals).calories)} cal</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {byDay.length > daysShown && (
                  <button
                    type="button"
                    onClick={() => setDaysShown((count) => count + 30)}
                    className="min-h-[52px] w-full border-t border-line text-[15px] font-medium underline underline-offset-4"
                  >
                    Show earlier days
                  </button>
                )}
              </Panel>
            )}
            <AINutritionAnalyzer isSignedIn={signedIn} onCreateAccount={onCreateAccount} />
            <JournalHealthSuggestions meals={recentMeals} calorieGoal={goals.calories} proteinGoal={goals.protein} />
            <NutritionTrendsCard meals={recentMeals} calorieGoal={goals.calories} />
            <FoodTypeTrendsCard meals={recentMeals} />
          </>
        )}
      </ScreenBody>
    </div>
  );
}

/** Sunday to Saturday calories against the daily goal. Tap a day to open it. */
function WeekBars({
  today, byDay, goal, onOpenDay,
}: { today: string; byDay: Array<[string, LoggedMeal[]]>; goal: number; onOpenDay: (date: string) => void }) {
  const totals = new Map(byDay.map(([date, dayMeals]) => [date, sumMeals(dayMeals).calories]));
  const week = getWeekDates(parseDateKey(today)).map((day) => getLocalDateKey(day));
  const logged = week.filter((date) => totals.has(date) && date <= today);
  const average = logged.length ? logged.reduce((sum, date) => sum + totals.get(date)!, 0) / logged.length : 0;
  const top = Math.max(goal * 1.15, ...week.map((date) => totals.get(date) ?? 0));

  return (
    <div className="pt-2" data-testid="weekly-progress">
      <p className="text-[15px]">
        {logged.length
          ? <><span className="font-display text-2xl font-bold">{whole(average)}</span> cal a day this week</>
          : 'Nothing logged yet this week'}
      </p>
      <div className="relative mt-3 flex h-28 items-end gap-2">
        <div className="absolute inset-x-0 border-t border-dashed border-ink/60" style={{ bottom: `${(goal / top) * 100}%` }}>
          <span className="absolute -top-5 right-0 text-xs">Goal {whole(goal)}</span>
        </div>
        {week.map((date) => {
          const calories = totals.get(date) ?? 0;
          return (
            <button
              key={date}
              type="button"
              disabled={date > today}
              onClick={() => onOpenDay(date)}
              className="flex h-full flex-1 items-end"
              aria-label={`${parseDateKey(date).toLocaleDateString('en-US', { weekday: 'long' })}, ${whole(calories)} calories`}
            >
              <span
                className={`w-full rounded-t-md ${calories > goal ? 'bg-danger' : 'bg-ink'} ${calories ? '' : 'opacity-20'}`}
                style={{ height: calories ? `${(calories / top) * 100}%` : '3px' }}
              />
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-2 text-center text-sm" aria-hidden>
        {week.map((date) => (
          <span key={date} className={`flex-1 ${date === today ? 'font-bold' : ''}`}>
            {parseDateKey(date).toLocaleDateString('en-US', { weekday: 'narrow' })}
          </span>
        ))}
      </div>
    </div>
  );
}
