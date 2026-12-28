import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { AINutritionAnalyzer } from '@/components/AINutritionAnalyzer';
import { FoodTypeTrendsCard } from '@/components/FoodTypeTrendsCard';
import { JournalHealthSuggestions } from '@/components/JournalHealthSuggestions';
import { NutritionTrendsCard } from '@/components/NutritionTrendsCard';
import { Input } from '@/components/ui/input';
import { sumMeals, type Goals } from '@/app/data';
import { Columns, Panel, ScreenBody, ScreenHeader } from '@/app/ui';
import { dayName, MealRow, shiftDate } from '@/screens/Today';
import { MindfulWeekCard } from '@/screens/MindfulWeekCard';
import { WeekCard } from '@/screens/WeekCard';
import type { LoggedMeal } from '@/lib/mealsApi';
import { getLocalDateKey, getWeekDates, parseDateKey } from '@/utils/dateUtils';

const DAYS_AT_FIRST = 7;
const MAX_RESULTS = 60;
const whole = (value: number) => Math.round(value).toLocaleString('en-US');

type Props = {
  today: string;
  meals: LoggedMeal[];
  goals: Goals;
  waterGlasses: number;
  signedIn: boolean;
  onOpenDay: (date: string) => void;
  onEdit: (meal: LoggedMeal) => void;
  onCreateAccount: () => void;
};

export function JournalScreen({ today, meals, goals, waterGlasses, signedIn, onOpenDay, onEdit, onCreateAccount }: Props) {
  const [query, setQuery] = useState('');
  const [daysShown, setDaysShown] = useState(DAYS_AT_FIRST);
  const [weeksBack, setWeeksBack] = useState(0);
  const byDay = useMemo(() => {
    const days = new Map<string, LoggedMeal[]>();
    for (const meal of meals) days.set(meal.date, [...(days.get(meal.date) ?? []), meal]);
    return Array.from(days).sort(([a], [b]) => b.localeCompare(a));
  }, [meals]);
  const recentMeals = useMemo(() => meals.filter((meal) => meal.date >= shiftDate(today, -31)), [meals, today]);
  const week = getWeekDates(parseDateKey(shiftDate(today, -7 * weeksBack))).map((day) => getLocalDateKey(day));
  const [weekStart, weekEnd] = [week[0], week[6]];
  const weekMeals = useMemo(
    () => meals.filter((meal) => meal.date >= weekStart && meal.date <= weekEnd && meal.date <= today),
    [meals, weekStart, weekEnd, today],
  );
  const previousWeekMeals = useMemo(
    () => meals.filter((meal) => meal.date >= shiftDate(weekStart, -7) && meal.date < weekStart),
    [meals, weekStart],
  );
  const shortDate = (date: string) => parseDateKey(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const weekTitle = weeksBack === 0 ? 'This week' : weeksBack === 1 ? 'Last week' : `${shortDate(week[0])} to ${shortDate(week[6])}`;
  const firstDay = byDay[byDay.length - 1]?.[0];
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
      <ScreenHeader title="Journal" wide>
        <WeekBars
          title={weekTitle}
          week={week}
          today={today}
          meals={weekMeals}
          goal={goals.calories}
          onOpenDay={onOpenDay}
          onEarlier={firstDay && firstDay < week[0] ? () => setWeeksBack(weeksBack + 1) : undefined}
          onLater={weeksBack > 0 ? () => setWeeksBack(weeksBack - 1) : undefined}
        />
      </ScreenHeader>
      <ScreenBody wide>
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
            <Columns>
              {byDay.length > 0 && (
                <>
                  <WeekCard title={weekTitle} meals={weekMeals} goals={goals} finished={weeksBack > 0} />
                  <MindfulWeekCard meals={weekMeals} previous={previousWeekMeals} />
                  <FoodTypeTrendsCard meals={weekMeals} daysElapsed={week.filter((date) => date <= today).length} />
                </>
              )}
              <>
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
                <JournalHealthSuggestions meals={recentMeals} waterGlasses={waterGlasses} calorieGoal={goals.calories} proteinGoal={goals.protein} />
                <NutritionTrendsCard meals={recentMeals} calorieGoal={goals.calories} />
                <AINutritionAnalyzer isSignedIn={signedIn} onCreateAccount={onCreateAccount} />
              </>
            </Columns>
          </>
        )}
      </ScreenBody>
    </div>
  );
}

/** Sunday to Saturday calories against the daily goal. Tap a day to open it. */
function WeekBars({
  title, week, today, meals, goal, onOpenDay, onEarlier, onLater,
}: {
  title: string;
  week: string[];
  today: string;
  meals: LoggedMeal[];
  goal: number;
  onOpenDay: (date: string) => void;
  onEarlier?: () => void;
  onLater?: () => void;
}) {
  const totals = new Map<string, number>();
  for (const meal of meals) totals.set(meal.date, (totals.get(meal.date) ?? 0) + meal.calories);
  const average = totals.size ? sumMeals(meals).calories / totals.size : 0;
  const top = Math.max(goal * 1.15, ...week.map((date) => totals.get(date) ?? 0));

  return (
    <div className="pt-2" data-testid="weekly-progress">
      <div className="flex items-center gap-1">
        <p className="min-w-0 flex-1 text-[15px]">
          <span className="block font-medium" data-testid="text-week">{title}</span>
          {totals.size
            ? <><span className="font-display text-2xl font-bold">{whole(average)}</span> cal per logged day</>
            : 'Nothing logged'}
        </p>
        <button type="button" onClick={onEarlier} disabled={!onEarlier} aria-label="Earlier week" className="flex h-11 w-11 items-center justify-center disabled:opacity-25" data-testid="button-earlier-week">
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button type="button" onClick={onLater} disabled={!onLater} aria-label="Later week" className="flex h-11 w-11 items-center justify-center disabled:opacity-25" data-testid="button-later-week">
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>
      <div className="relative mt-6 flex h-28 items-end gap-2">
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
