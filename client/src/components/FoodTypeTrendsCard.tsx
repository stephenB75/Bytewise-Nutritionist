import { useMemo } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Coffee, Moon, PieChart, Sun, Sunrise, Utensils } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { qualityFromName } from '@/utils/foodWatch';

type TrendMeal = {
  date?: string;
  mealType?: string;
  name?: string;
  calories?: number;
  totalCalories?: number;
};

const mayBeGmo = (name = '') => ['bioengineered', 'may-contain'].includes(qualityFromName(name).gmo ?? '');

type MealBucket = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'other';

const BUCKETS: Array<{
  key: MealBucket;
  label: string;
  color: string;
  fill: string;
  Icon: typeof Sunrise;
}> = [
  { key: 'breakfast', label: 'Breakfast', color: 'text-ink', fill: '#ffc81e', Icon: Sunrise },
  { key: 'lunch', label: 'Lunch', color: 'text-ink', fill: '#c46e00', Icon: Sun },
  { key: 'dinner', label: 'Dinner', color: 'text-rose-700', fill: '#b53870', Icon: Moon },
  { key: 'snack', label: 'Snack', color: 'text-emerald-700', fill: '#16794a', Icon: Coffee },
  { key: 'other', label: 'Other', color: 'text-soft', fill: '#78716c', Icon: Utensils },
];

function normalizeMealType(raw: unknown): MealBucket {
  const type = String(raw || '').toLowerCase().trim();
  if (type.includes('breakfast') || type === 'brunch') return 'breakfast';
  if (type.includes('lunch')) return 'lunch';
  if (type.includes('dinner') || type.includes('supper')) return 'dinner';
  if (type.includes('snack') || type.includes('dessert')) return 'snack';
  if (!type || type === 'meal') return 'other';
  return 'other';
}

function mealCalories(meal: TrendMeal): number {
  return Number(meal.totalCalories ?? meal.calories) || 0;
}

/** What kinds of meals and foods made up one Sunday to Saturday week. */
export function FoodTypeTrendsCard({ meals: weekMeals, daysElapsed }: { meals: TrendMeal[]; daysElapsed: number }) {
  const { chartData, totals, topType, observations, gmoCount } = useMemo(() => {
    const byType = Object.fromEntries(
      BUCKETS.map((bucket) => [bucket.key, { count: 0, calories: 0 }]),
    ) as Record<MealBucket, { count: number; calories: number }>;

    for (const meal of weekMeals) {
      const bucket = normalizeMealType(meal.mealType);
      byType[bucket].count += 1;
      byType[bucket].calories += mealCalories(meal);
    }

    const totalCalories = Object.values(byType).reduce((sum, row) => sum + row.calories, 0);
    const totalCount = Object.values(byType).reduce((sum, row) => sum + row.count, 0);

    const chartData = BUCKETS
      .filter((bucket) => bucket.key !== 'other' || byType.other.count > 0)
      .map((bucket) => {
        const row = byType[bucket.key];
        return {
          key: bucket.key,
          label: bucket.label,
          calories: Math.round(row.calories),
          count: row.count,
          percent: totalCalories > 0 ? Math.round((row.calories / totalCalories) * 100) : 0,
          fill: bucket.fill,
        };
      });

    const ranked = [...chartData].sort((a, b) => b.calories - a.calories);
    const topType = ranked.find((row) => row.calories > 0) || null;

    const observations: string[] = [];
    if (totalCount === 0) {
      // empty state
    } else {
      if (topType) {
        observations.push(
          `${topType.label} makes up ${topType.percent}% of the week's calories (${topType.count} ${topType.count === 1 ? 'entry' : 'entries'}).`,
        );
      }
      const snackShare = chartData.find((row) => row.key === 'snack')?.percent ?? 0;
      if (snackShare >= 30) {
        observations.push('Snacks are a large share of calories. Fine if you planned it, worth watching if not.');
      }
      const breakfastCount = byType.breakfast.count;
      if (daysElapsed >= 3 && breakfastCount === 0) {
        observations.push('No breakfast was logged this week.');
      } else if (breakfastCount > 0 && breakfastCount < Math.ceil(daysElapsed / 2)) {
        observations.push('Breakfast is logged less often than other meal types this week.');
      }
      const dinnerShare = chartData.find((row) => row.key === 'dinner')?.percent ?? 0;
      if (dinnerShare >= 45) {
        observations.push('Dinner carries most of the weekly calories.');
      }
    }

    return {
      chartData,
      totals: { calories: Math.round(totalCalories), count: totalCount },
      topType,
      observations: observations.slice(0, 2),
      gmoCount: weekMeals.filter((meal) => mayBeGmo(meal.name)).length,
    };
  }, [weekMeals, daysElapsed]);

  return (
    <Card
      className="bg-card border-line p-4 shadow-none"
      data-testid="food-type-trends-card"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
          <PieChart className="h-5 w-5 text-ink" />
          Meals and food types
        </h3>
        {totals.count > 0 && (
          <span className="text-xs font-medium text-soft">
            {totals.count} {totals.count === 1 ? 'entry' : 'entries'} · {totals.calories} cal
          </span>
        )}
      </div>

      {totals.count === 0 ? (
        <p className="text-sm text-soft bg-page rounded-lg p-3" data-testid="text-food-type-trends-empty">
          Nothing was logged this week, so there's nothing to split by meal yet.
        </p>
      ) : (
        <>
          <p className="text-sm font-semibold text-ink mb-1">Calories by meal type</p>
          <div className="h-40 -ml-2" data-testid="chart-food-type-trend">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'rgb(91 97 105)' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'rgb(91 97 105)' }} tickLine={false} axisLine={false} width={36} />
                <Tooltip
                  cursor={{ fill: 'rgb(24 26 29 / 0.06)' }}
                  formatter={(value: number, _name, item) => {
                    const count = item?.payload?.count ?? 0;
                    return [`${value} cal · ${count} ${count === 1 ? 'entry' : 'entries'}`, 'This week'];
                  }}
                />
                <Bar dataKey="calories" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell key={entry.key} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <ul className="mt-3 space-y-2" data-testid="list-food-type-breakdown">
            {chartData.map((row) => {
              const meta = BUCKETS.find((bucket) => bucket.key === row.key)!;
              const Icon = meta.Icon;
              return (
                <li key={row.key} className="flex items-center gap-2 text-sm">
                  <Icon className={`h-4 w-4 shrink-0 ${meta.color}`} />
                  <span className="w-20 shrink-0 text-ink">{row.label}</span>
                  <div className="h-2.5 flex-1 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.min(row.percent, 100)}%`, backgroundColor: row.fill }}
                    />
                  </div>
                  <span className="w-12 shrink-0 text-right font-medium text-ink">{row.percent}%</span>
                  <span className="w-10 shrink-0 text-right text-xs text-soft">{row.count}×</span>
                </li>
              );
            })}
          </ul>

          <p className="mt-4 flex items-baseline justify-between gap-3 border-t border-line pt-3 text-[15px]" data-testid="food-gmo-count">
            <span>May contain GMO ingredients</span>
            <span className="shrink-0 tabular-nums text-soft">{gmoCount} of {totals.count}, from names</span>
          </p>

          {observations.length > 0 && (
            <ul className="mt-3 space-y-1.5" data-testid="list-food-type-observations">
              {observations.map((note, index) => (
                <li key={index} className="text-sm text-soft bg-page rounded-lg px-3 py-2">
                  {note}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}
