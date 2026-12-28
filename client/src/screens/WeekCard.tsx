import { Panel } from '@/app/ui';
import { sumMeals, type Goals } from '@/app/data';
import type { LoggedMeal } from '@/lib/mealsApi';
import { FIBER_DAILY_GOAL_G, SUGAR_DAILY_LIMIT_G } from '@/utils/foodWatch';

const whole = (value: number) => Math.round(value).toLocaleString('en-US');

type Row = { key: 'protein' | 'carbs' | 'fat' | 'sugar' | 'fiber'; label: string; colour: string; daily: number; reach?: boolean };

/** One week of eating against seven days of goals. */
export function WeekCard({ title, meals, goals, finished }: { title: string; meals: LoggedMeal[]; goals: Goals; finished: boolean }) {
  const totals = sumMeals(meals);
  const daysLogged = new Set(meals.map((meal) => meal.date)).size;
  const calorieGoal = goals.calories * 7;
  const left = calorieGoal - totals.calories;
  const rows: Row[] = [
    { key: 'protein', label: 'Protein', colour: 'bg-protein', daily: goals.protein, reach: true },
    { key: 'carbs', label: 'Carbs', colour: 'bg-carbs', daily: goals.carbs },
    { key: 'fat', label: 'Fat', colour: 'bg-fat', daily: goals.fat },
    { key: 'sugar', label: 'Sugar', colour: 'bg-ink', daily: SUGAR_DAILY_LIMIT_G },
    { key: 'fiber', label: 'Fiber', colour: 'bg-good', daily: FIBER_DAILY_GOAL_G, reach: true },
  ];

  return (
    <Panel className="p-4" data-testid="week-card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        <p className="text-sm text-soft" data-testid="text-week-logged">
          {meals.length} {meals.length === 1 ? 'food' : 'foods'} on {daysLogged} of 7 days
        </p>
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-3">
        <p>
          <span className="font-display text-4xl font-bold leading-none tabular-nums" data-testid="text-week-calories">{whole(totals.calories)}</span>
          <span className="text-[15px] text-soft"> of {whole(calorieGoal)} cal</span>
        </p>
        <p className={`shrink-0 text-[15px] font-semibold tabular-nums ${left < 0 ? 'text-danger' : ''}`} data-testid="text-week-left">
          {whole(Math.abs(left))} {left < 0 ? 'over' : finished ? 'under' : 'left'}
        </p>
      </div>
      <Bar value={totals.calories} goal={calorieGoal} colour={left < 0 ? 'bg-danger' : 'bg-ink'} className="mt-1 h-3" />

      <dl className="mt-5 space-y-3.5">
        {rows.map(({ key, label, colour, daily, reach }) => {
          const goal = daily * 7;
          const remaining = goal - totals[key];
          const over = remaining < 0 && !reach;
          const status = remaining <= 0 && reach
            ? 'Goal reached'
            : `${whole(Math.abs(remaining))} g ${over ? 'over' : finished ? (reach ? 'short' : 'under') : reach ? 'to go' : 'left'}`;
          return (
            <div key={key} data-testid={`week-${key}`}>
              <div className="flex items-baseline gap-2 text-[15px]">
                <dt className="w-16 font-medium">{label}</dt>
                <dd className="flex-1 tabular-nums text-soft">{whole(totals[key])} of {whole(goal)} g</dd>
                <dd className={`tabular-nums ${over ? 'font-semibold text-danger' : ''}`}>{status}</dd>
              </div>
              <Bar value={totals[key]} goal={goal} colour={over ? 'bg-danger' : colour} className="mt-1 h-2" />
            </div>
          );
        })}
      </dl>
    </Panel>
  );
}

function Bar({ value, goal, colour, className }: { value: number; goal: number; colour: string; className: string }) {
  return (
    <div className={`overflow-hidden rounded-full bg-ink/10 ${className}`} aria-hidden>
      <div className={`h-full rounded-full ${colour}`} style={{ width: `${Math.min(100, (value / Math.max(goal, 1)) * 100)}%` }} />
    </div>
  );
}
