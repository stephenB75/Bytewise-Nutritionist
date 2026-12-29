import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Columns } from '@/app/Columns';
import { Panel } from '@/app/ui';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { getLocalDateKey } from '@/utils/dateUtils';

type Award = { id: string; title: string; description: string; icon: string; target: number; points: number };
type Earned = { achievementType: string; title: string; description: string; earnedAt: string };

/** The ids match the server's achievementType values. */
const AWARDS: Award[] = [
  { id: 'first_meal_logged', title: 'First Meal', description: 'Log your first meal to start your nutrition journey', icon: '🥗', target: 1, points: 10 },
  { id: 'first_day_complete', title: 'First Day Complete', description: 'Log at least 500 calories in a day', icon: '🌅', target: 1, points: 15 },
  { id: 'calorie_goal_met', title: 'Calorie Champion', description: 'Hit your daily calorie target within 10%', icon: '🎯', target: 1, points: 15 },
  { id: 'protein_goal_met', title: 'Protein Power', description: 'Reach your daily protein target', icon: '💪', target: 1, points: 10 },
  { id: 'water_goal_met', title: 'Hydration Hero', description: 'Complete your daily water intake goal', icon: '💧', target: 1, points: 10 },
  { id: 'three_meals_logged', title: 'Three Meals Champion', description: 'Log 3 or more meals in one day', icon: '🍽️', target: 3, points: 20 },
  { id: 'five_day_streak', title: '5 Day Streak', description: 'Track nutrition for 5 days this week', icon: '🔥', target: 5, points: 35 },
  { id: 'weekly_consistency', title: 'Week Warrior', description: 'Log meals on 7 different days', icon: '👑', target: 7, points: 50 },
  { id: 'hundred_meals', title: 'Meal Century', description: 'Log 100 total meals', icon: '💯', target: 100, points: 150 },
  { id: 'thousand_calories_tracked', title: 'Calorie Counter', description: 'Track 50,000 total calories', icon: '📊', target: 50000, points: 100 },
  { id: 'first_fast_completed', title: 'Fasting Beginner', description: 'Complete your first intermittent fast', icon: '⏰', target: 1, points: 25 },
  { id: 'five_fasts_completed', title: 'Fasting Streak', description: 'Complete 5 intermittent fasting sessions', icon: '🔥', target: 5, points: 50 },
  { id: 'twenty_fasts_completed', title: 'Fasting Master', description: 'Complete 20 intermittent fasting sessions', icon: '⚔️', target: 20, points: 100 },
];

const AWARDS_KEY = ['/api/achievements'];
const POINTS_PER_LEVEL = 100;
const levelFor = (points: number) => Math.floor(points / POINTS_PER_LEVEL) + 1;
// An award from an older version that's no longer on the list counts for 10.
const pointsFor = (earned: Earned[]) =>
  earned.reduce((sum, item) => sum + (AWARDS.find(({ id }) => id === item.achievementType)?.points ?? 10), 0);

/** One line for the Profile list, such as "Level 2, 5 awards". */
export function useAwardsSummary(): string | undefined {
  const { user } = useAuth();
  const { data } = useQuery<{ achievements: Earned[] }>({ queryKey: AWARDS_KEY, enabled: !!user });
  if (!data) return undefined;
  const count = data.achievements.length;
  return `Level ${levelFor(pointsFor(data.achievements))}, ${count} ${count === 1 ? 'award' : 'awards'}`;
}

const listFrom = (payload: any, key: string): any[] => (Array.isArray(payload) ? payload : payload?.[key] ?? []);
const mealDay = (meal: any) => String(meal?.date ?? '').slice(0, 10);

/** Days in a row with something logged, ending today, or yesterday when today is still empty. */
function streakFrom(meals: any[]): number {
  const days = new Set(meals.map(mealDay));
  const day = new Date();
  if (!days.has(getLocalDateKey(day))) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (days.has(getLocalDateKey(day))) {
    streak += 1;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}

/** How far along each award is, from the same counts the server uses. */
function progressFor(id: string, meals: any[], fasts: any[], user: any, water: number): number {
  const today = getLocalDateKey();
  const calories = (list: any[]) => list.reduce((sum, meal) => sum + (Number(meal.totalCalories ?? meal.calories) || 0), 0);
  const todays = meals.filter((meal) => mealDay(meal) === today);
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const days = new Set(meals.map(mealDay));
  const eaten = calories(todays);
  const calorieGoal = user?.dailyCalorieGoal || 2000;
  switch (id) {
    case 'first_meal_logged': return meals.length;
    case 'first_day_complete': return eaten >= 500 ? 1 : 0;
    case 'calorie_goal_met': return eaten >= calorieGoal * 0.9 && eaten <= calorieGoal * 1.1 ? 1 : 0;
    case 'protein_goal_met': {
      const protein = todays.reduce((sum, meal) => sum + (Number(meal.totalProtein ?? meal.protein) || 0), 0);
      return protein >= (user?.dailyProteinGoal || 150) * 0.9 ? 1 : 0;
    }
    case 'water_goal_met': return water >= (user?.dailyWaterGoal || 8) ? 1 : 0;
    case 'three_meals_logged': return todays.length;
    case 'five_day_streak': return Array.from(days).filter((day) => day >= getLocalDateKey(weekAgo)).length;
    case 'weekly_consistency': return days.size;
    case 'hundred_meals': return meals.length;
    case 'thousand_calories_tracked': return calories(meals);
    default: return fasts.filter((fast) => fast.status === 'completed').length;
  }
}

export function AwardsSection() {
  const { user } = useAuth();
  const u = user as any;
  const earnedQuery = useQuery<{ achievements: Earned[] }>({ queryKey: AWARDS_KEY });
  const { data: progress } = useQuery({
    queryKey: ['/api/user/progress', u?.id],
    queryFn: async () => {
      const read = (url: string) => apiRequest('GET', url).then((response) => response.json()).catch(() => null);
      const [stats, meals, fasts] = await Promise.all([
        read(`/api/users/${u.id}/daily-stats?date=${getLocalDateKey()}`),
        read('/api/meals/logged'),
        read('/api/fasting/history'),
      ]);
      return { water: Number(stats?.waterGlasses) || 0, meals: listFrom(meals, 'meals'), fasts: listFrom(fasts, 'sessions') };
    },
    enabled: !!u?.id,
  });

  // The server hands out awards when asked, so ask once whenever this opens.
  useEffect(() => {
    apiRequest('POST', '/api/achievements/check')
      .then(() => queryClient.invalidateQueries({ queryKey: AWARDS_KEY }))
      .catch(() => undefined);
  }, []);

  if (earnedQuery.isPending) return <Loader2 className="mx-auto my-10 h-6 w-6 animate-spin text-soft" aria-label="Loading" />;
  if (earnedQuery.isError) return <Panel className="p-4 text-[15px] text-danger">Your awards couldn't be loaded. Pull down to try again.</Panel>;

  const earned = [...earnedQuery.data.achievements].sort((a, b) => b.earnedAt.localeCompare(a.earnedAt));
  const toEarn = AWARDS.filter((award) => !earned.some((item) => item.achievementType === award.id));
  const points = pointsFor(earned);
  const streak = streakFrom(progress?.meals ?? []);

  return (
    <Columns>
      <Panel className="p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-display pt-1 text-3xl font-bold leading-none">Level {levelFor(points)}</p>
          <p className="text-[15px] text-soft">{points.toLocaleString('en-US')} points</p>
        </div>
        <Bar className="mt-3" value={points % POINTS_PER_LEVEL} max={POINTS_PER_LEVEL} label="Progress to the next level" />
        <p className="mt-2 text-sm text-soft">
          {POINTS_PER_LEVEL - (points % POINTS_PER_LEVEL)} points to level {levelFor(points) + 1}. {streak > 0 && ` You've logged ${streak} ${streak === 1 ? 'day' : 'days'} in a row.`}
        </p>
      </Panel>

      {toEarn.length > 0 && (
        <section>
          <h2 className="font-display px-1 pb-2 text-lg font-semibold">To earn</h2>
          <Panel>
            <ul className="divide-y divide-line">
              {toEarn.map((award) => {
                const done = Math.min(award.target, progress ? progressFor(award.id, progress.meals, progress.fasts, u, progress.water) : 0);
                return (
                  <AwardRow key={award.id} icon={award.icon} title={award.title} detail={award.description} right={`${award.points} points`}>
                    {award.target > 1 && (
                      <>
                        <Bar className="mt-2" value={done} max={award.target} label={award.title} />
                        <p className="mt-1 text-sm tabular-nums text-soft">{Math.round(done).toLocaleString('en-US')} of {award.target.toLocaleString('en-US')}</p>
                      </>
                    )}
                  </AwardRow>
                );
              })}
            </ul>
          </Panel>
        </section>
      )}

      {earned.length > 0 && (
        <section>
          <h2 className="font-display px-1 pb-2 text-lg font-semibold">Earned ({earned.length})</h2>
          <Panel>
            <ul className="divide-y divide-line">
              {earned.map((item) => {
                const known = AWARDS.find(({ id }) => id === item.achievementType);
                return (
                  <AwardRow
                    key={`${item.achievementType}-${item.earnedAt}`}
                    icon={known?.icon ?? '🏅'}
                    title={known?.title ?? item.title}
                    detail={known?.description ?? item.description}
                    right={new Date(item.earnedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  />
                );
              })}
            </ul>
          </Panel>
        </section>
      )}
    </Columns>
  );
}

function AwardRow({ icon, title, detail, right, children }: { icon: string; title: string; detail: string; right: string; children?: React.ReactNode }) {
  return (
    <li className="flex gap-3 p-4">
      <span className="text-2xl leading-none" aria-hidden>{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-3">
          <p className="text-base font-medium">{title}</p>
          <p className="shrink-0 text-sm text-soft">{right}</p>
        </div>
        <p className="text-[15px] text-soft">{detail}</p>
        {children}
      </div>
    </li>
  );
}

function Bar({ value, max, label, className = '' }: { value: number; max: number; label: string; className?: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max}
      className={`h-2 overflow-hidden rounded-full bg-ink/10 ${className}`}>
      <div className="h-full rounded-full bg-ink" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  );
}
