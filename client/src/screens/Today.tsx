import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Droplets, Minus, Plus, Timer } from 'lucide-react';
import { AppleFitnessCard } from '@/components/AppleFitnessCard';
import { ExerciseMinutesCard } from '@/components/ExerciseMinutesCard';
import { FoodMarkers } from '@/components/FoodQualityTags';
import { WaterCard } from '@/components/WaterCard';
import { useDay, type Goals, type RunningFast } from '@/app/data';
import { Columns, useWideScreen } from '@/app/Columns';
import { FullSheet, Panel, ScreenBody, ScreenHeader } from '@/app/ui';
import { SLOT_LABEL, SLOTS, slotOf, splitMealName, formatQuantity, type Slot } from '@/features/food/food';
import type { LoggedMeal } from '@/lib/mealsApi';
import { FIBER_DAILY_GOAL_G, SUGAR_DAILY_LIMIT_G, qualityFromName } from '@/utils/foodWatch';
import { getLocalDateKey, parseDateKey } from '@/utils/dateUtils';

const whole = (value: number) => Math.round(value).toLocaleString('en-US');

export function shiftDate(date: string, days: number): string {
  const day = parseDateKey(date);
  day.setDate(day.getDate() + days);
  return getLocalDateKey(day);
}

export function dayName(date: string, today: string): string {
  if (date === today) return 'Today';
  if (date === shiftDate(today, -1)) return 'Yesterday';
  return parseDateKey(date).toLocaleDateString('en-US', { weekday: 'long' });
}

type Props = {
  today: string;
  date: string;
  onDateChange: (date: string) => void;
  meals: LoggedMeal[];
  mealsLoading: boolean;
  mealsFailed: boolean;
  onRetryMeals: () => void;
  goals: Goals;
  water: { glasses: number; change: (delta: number, containerOz: number) => void };
  fast: RunningFast | null;
  bell: ReactNode;
  notice?: ReactNode;
  onAdd: (slot: Slot) => void;
  onEdit: (meal: LoggedMeal) => void;
  onOpenFasting: () => void;
  onConnectHealth: () => void;
};

export function TodayScreen(props: Props) {
  const { today, date, onDateChange, goals, bell, notice } = props;
  const { meals, totals } = useDay(props.meals, date);
  const isToday = date === today;
  const left = goals.calories - totals.calories;
  const over = left < 0;
  const splitMeals = useWideScreen() && !isToday;
  const mealCards = splitMeals ? [SLOTS.slice(0, 2), SLOTS.slice(2)] : [SLOTS];

  return (
    <div data-page="dashboard">
      <ScreenHeader
        wide
        action={bell}
        title={
          <div className="-ml-3 flex min-w-0 items-center">
            <button
              type="button"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
              aria-label="Previous day"
              onClick={() => onDateChange(shiftDate(date, -1))}
              data-testid="button-previous-day"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <h1 className="min-w-0 leading-tight" data-testid="text-current-date">
              <span className="font-display block text-2xl font-bold leading-none">{dayName(date, today)}</span>
              <span className="block text-sm">
                {parseDateKey(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
              </span>
            </h1>
            <button
              type="button"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-25"
              aria-label="Next day"
              disabled={isToday}
              onClick={() => onDateChange(shiftDate(date, 1))}
              data-testid="button-next-day"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
        }
      >
        <div data-testid="daily-progress" className="pt-6 wide:grid wide:grid-cols-2 wide:items-end wide:gap-10 wide:pt-4">
          <div>
          <p className="flex items-baseline gap-2.5">
            <span className="font-display text-[5.25rem] font-bold leading-[0.8] tracking-[-0.03em]" data-testid="text-calories-left">
              {whole(Math.abs(left))}
            </span>
            <span className="text-lg font-medium">{over ? 'cal over' : 'cal left'}</span>
          </p>
          <div
            className="mt-3 h-3 overflow-hidden rounded-full bg-ink/15"
            role="progressbar"
            aria-label="Calories eaten"
            aria-valuemin={0}
            aria-valuemax={goals.calories}
            aria-valuenow={Math.round(Math.min(totals.calories, goals.calories))}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-500 ${over ? 'bg-danger' : 'bg-ink'}`}
              style={{ width: `${Math.min(100, (totals.calories / goals.calories) * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-sm" data-testid="text-calories-eaten">
            {whole(totals.calories)} eaten of {whole(goals.calories)}
          </p>
          </div>
          <dl className="mt-4 grid wide:mt-0 grid-cols-3 gap-4">
            <Macro label="Protein" value={totals.protein} goal={goals.protein} />
            <Macro label="Carbs" value={totals.carbs} goal={goals.carbs} />
            <Macro label="Fat" value={totals.fat} goal={goals.fat} />
          </dl>
        </div>
      </ScreenHeader>

      <ScreenBody wide>
        {notice}
        {props.mealsFailed && (
          <Panel className="flex items-center justify-between gap-3 p-4">
            <p className="text-[15px]">Your meals couldn't be loaded. Check your connection.</p>
            <button type="button" className="min-h-[44px] shrink-0 px-2 font-semibold underline" onClick={props.onRetryMeals}>
              Try again
            </button>
          </Panel>
        )}

        <Columns>
          {/* A past day has little else to show, so its meals fill both sides of a wide screen. */}
          {mealCards.map((slots, index) => (
            <Panel key={slots.join()} className="divide-y divide-line" data-testid={index === 0 ? 'meal-history' : undefined} aria-busy={props.mealsLoading}>
              {slots.map((slot) => (
                <MealSlot
                  key={slot}
                  slot={slot}
                  meals={meals.filter((meal) => slotOf(meal.mealType) === slot)}
                  onAdd={() => props.onAdd(slot)}
                  onEdit={props.onEdit}
                />
              ))}
            </Panel>
          ))}
          {isToday && <WaterPanel {...props.water} />}
          {isToday && <FastRow fast={props.fast} onOpen={props.onOpenFasting} />}
          <Micronutrients totals={totals} />
          {isToday && <AppleFitnessCard onConnect={props.onConnectHealth} />}
          {isToday && <ExerciseMinutesCard onConnect={props.onConnectHealth} />}
        </Columns>
      </ScreenBody>
    </div>
  );
}

function Macro({ label, value, goal }: { label: string; value: number; goal: number }) {
  return (
    <div>
      <dt className="text-sm">{label}</dt>
      <dd>
        <span className="font-display text-xl font-bold">{whole(value)}</span>
        <span className="text-sm"> / {whole(goal)} g</span>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/15">
          <div className="h-full rounded-full bg-ink" style={{ width: `${Math.min(100, (value / Math.max(goal, 1)) * 100)}%` }} />
        </div>
      </dd>
    </div>
  );
}

function MealSlot({
  slot,
  meals,
  onAdd,
  onEdit,
}: {
  slot: Slot;
  meals: LoggedMeal[];
  onAdd: () => void;
  onEdit: (meal: LoggedMeal) => void;
}) {
  const calories = meals.reduce((sum, meal) => sum + meal.calories, 0);
  return (
    <div className="py-1.5" data-testid={`meal-slot-${slot}`}>
      <div className="flex items-center pl-4 pr-2">
        <h2 className="font-display flex-1 pt-1 text-lg font-semibold">{SLOT_LABEL[slot]}</h2>
        {meals.length > 0 && <span className="px-2 text-[15px] tabular-nums text-soft">{whole(calories)} cal</span>}
        <button
          type="button"
          onClick={onAdd}
          className="flex h-11 w-11 items-center justify-center"
          aria-label={`Add to ${SLOT_LABEL[slot].toLowerCase()}`}
          data-testid={`button-add-${slot}`}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand">
            <Plus className="h-5 w-5" />
          </span>
        </button>
      </div>
      {meals.length > 0 && (
        <ul className="pb-1.5">
          {meals.map((meal) => (
            <li key={meal.id}>
              <MealRow meal={meal} onClick={() => onEdit(meal)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MealRow({ meal, onClick, detail }: { meal: LoggedMeal; onClick: () => void; detail?: string }) {
  const { name, portion, quantity } = splitMealName(meal.name);
  const amount = portion && (quantity === 1 ? portion : `${formatQuantity(quantity)} × ${portion}`);
  const second = [amount, detail].filter(Boolean).join(', ');
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[48px] w-full items-center gap-3 px-4 py-1.5 text-left active:bg-ink/5"
      data-testid={`meal-${meal.id}`}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base">{name}</span>
        {second && <span className="block truncate text-sm text-soft">{second}</span>}
        <FoodMarkers quality={qualityFromName(meal.name)} />
      </span>
      <span className="shrink-0 text-base tabular-nums">{whole(meal.calories)}</span>
    </button>
  );
}

const WATER_GOAL = 8;
const WATER_SIZES = [
  { oz: 8, label: 'Glass' },
  { oz: 16, label: 'Bottle' },
  { oz: 24, label: 'Large' },
  { oz: 32, label: 'XL' },
];

function WaterPanel({ glasses, change }: Props['water']) {
  const [open, setOpen] = useState(false);
  return (
    <Panel className="p-4" data-testid="water-consumption-card">
      <div className="flex items-center gap-2">
        <Droplets className="h-5 w-5 text-water" aria-hidden />
        <h2 className="font-display flex-1 pt-1 text-lg font-semibold">Water</h2>
        <p className="text-[15px] tabular-nums" data-testid="text-water">
          <span className="font-semibold">{glasses * 8}</span>
          <span className="text-soft"> of {WATER_GOAL * 8} oz</span>
        </p>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden>
        {Array.from({ length: WATER_GOAL }, (_, index) => (
          <span key={index} className={`h-3 flex-1 rounded-sm transition-colors ${index < glasses ? 'bg-water' : 'bg-water/15'}`} />
        ))}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {WATER_SIZES.map(({ oz, label }) => (
          <button
            key={oz}
            type="button"
            onClick={() => change(oz / 8, oz)}
            className="min-h-[52px] rounded-xl bg-water/10 text-water active:bg-water/20"
            aria-label={`Add ${label.toLowerCase()}, ${oz} ounces`}
            data-testid={`button-increment-water-${oz}`}
          >
            <span className="block text-base font-semibold leading-tight">+{oz} oz</span>
            <span className="block text-xs leading-tight">{label}</span>
          </button>
        ))}
      </div>
      <div className="-mb-2 mt-1 flex justify-between text-[15px]">
        <button
          type="button"
          onClick={() => change(-1, 8)}
          disabled={glasses === 0}
          className="flex min-h-[44px] items-center gap-1.5 text-soft disabled:opacity-40"
          data-testid="button-decrement-water"
        >
          <Minus className="h-4 w-4" /> Take off 8 oz
        </button>
        <button type="button" onClick={() => setOpen(true)} className="min-h-[44px] font-medium underline underline-offset-4">
          Last 30 days
        </button>
      </div>
      <FullSheet open={open} onClose={() => setOpen(false)} title="Water">
        <div className="flex-1 overflow-y-auto p-4">
          <WaterCard glasses={glasses} onIncrement={change} onDecrement={(count, oz) => change(-count, oz)} />
        </div>
      </FullSheet>
    </Panel>
  );
}

function FastRow({ fast, onOpen }: { fast: RunningFast | null; onOpen: () => void }) {
  const remaining = fast ? Math.max(0, fast.startTime + fast.targetDuration - Date.now()) : 0;
  const hours = Math.floor(remaining / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 text-left"
      data-testid={fast ? 'fasting-status-active' : 'fasting-status-inactive'}
    >
      <Timer className="h-5 w-5 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="font-display block pt-1 text-lg font-semibold leading-tight">{fast ? `${fast.planName} fast` : 'Fasting'}</span>
        {fast && (
          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-ink/10">
            <span className="block h-full rounded-full bg-ink" style={{ width: `${100 - (remaining / fast.targetDuration) * 100}%` }} />
          </span>
        )}
      </span>
      <span className="shrink-0 text-[15px] tabular-nums text-soft">{fast ? `${hours}h ${minutes}m left` : 'Start a fast'}</span>
      <ChevronRight className="h-5 w-5 shrink-0 text-soft" aria-hidden />
    </button>
  );
}

const DAILY_AMOUNTS = [
  { key: 'fiber', label: 'Fiber', goal: FIBER_DAILY_GOAL_G, unit: 'g' },
  { key: 'sugar', label: 'Sugar', goal: SUGAR_DAILY_LIMIT_G, unit: 'g', limit: true },
  { key: 'vitaminC', label: 'Vitamin C', goal: 90, unit: 'mg' },
  { key: 'vitaminD', label: 'Vitamin D', goal: 20, unit: 'μg' },
  { key: 'vitaminB12', label: 'Vitamin B12', goal: 2.4, unit: 'μg' },
  { key: 'folate', label: 'Folate', goal: 400, unit: 'μg' },
  { key: 'iron', label: 'Iron', goal: 18, unit: 'mg' },
  { key: 'calcium', label: 'Calcium', goal: 1000, unit: 'mg' },
  { key: 'zinc', label: 'Zinc', goal: 11, unit: 'mg' },
  { key: 'magnesium', label: 'Magnesium', goal: 400, unit: 'mg' },
] as const;

function Micronutrients({ totals }: { totals: ReturnType<typeof useDay>['totals'] }) {
  const [open, setOpen] = useState(false);
  return (
    <Panel>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex min-h-[60px] w-full items-center px-4 text-left"
        data-testid="button-micronutrients"
      >
        <span className="font-display flex-1 pt-1 text-lg font-semibold">Fiber, sugar and vitamins</span>
        <ChevronDown className={`h-5 w-5 text-soft transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <dl className="grid gap-x-8 gap-y-3 px-4 pb-4 sm:grid-cols-2">
          {DAILY_AMOUNTS.map(({ key, label, goal, unit, ...rest }) => (
            <div key={key}>
              <div className="flex justify-between text-[15px]">
                <dt>{label}</dt>
                <dd className="tabular-nums text-soft">
                  {Math.round(totals[key] * 10) / 10} of {goal} {unit}{'limit' in rest && ' limit'}
                </dd>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10">
                <div className={`h-full rounded-full ${'limit' in rest ? (totals[key] > goal ? 'bg-danger' : 'bg-ink') : 'bg-good'}`} style={{ width: `${Math.min(100, (totals[key] / goal) * 100)}%` }} />
              </div>
            </div>
          ))}
        </dl>
      )}
    </Panel>
  );
}
