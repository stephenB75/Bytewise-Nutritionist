import { useState, type ReactNode } from 'react';
import { Loader2, Minus, Plus } from 'lucide-react';
import { Choices } from '@/app/ui';
import { FoodQualityTags } from '@/components/FoodQualityTags';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { assessFoodQuality } from '@shared/foodQuality';
import { formatQuantity, mealName, nutrients, SLOTS, type Food, type NutrientKey, type Nutrients, type Slot } from './food';

const SLOT_OPTIONS = SLOTS.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));
const EDITABLE: Array<{ key: NutrientKey; label: string; unit: string }> = [
  { key: 'calories', label: 'Calories', unit: 'cal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Carbs', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'sugar', label: 'Sugar', unit: 'g' },
];
const round1 = (value: number) => Math.round(value * 10) / 10;

export type FoodEntry = { name: string; values: Nutrients; slot: Slot; date: string };

/**
 * Amount, nutrition and meal for one food, before it is logged or while a logged meal is edited.
 * Give it a `key` that changes with the food: it keeps its own copy of the amount and numbers.
 */
export function FoodDetail({
  food,
  slot: initialSlot,
  date,
  dateField,
  submitLabel,
  onSubmit,
  before,
  after,
}: {
  food: Food;
  slot: Slot;
  date: string;
  /** Lets the person move the entry to another day, up to this date. */
  dateField?: { max: string };
  submitLabel: (calories: number, slot: Slot) => string;
  onSubmit: (entry: FoodEntry) => Promise<void>;
  before?: ReactNode;
  after?: ReactNode;
}) {
  const [name, setName] = useState(food.name);
  const [portion, setPortion] = useState(food.portion);
  const [mode, setMode] = useState<'portions' | 'grams'>('portions');
  const [quantity, setQuantity] = useState(String(formatQuantity(food.quantity ?? 1)));
  const [grams, setGrams] = useState('100');
  const [slot, setSlot] = useState(initialSlot);
  const [day, setDay] = useState(date);
  const [saving, setSaving] = useState(false);
  // Typed totals replace the calculated ones until the amount changes.
  const [typed, setTyped] = useState<Partial<Record<NutrientKey, string>> | null>(null);

  const count = Number(mode === 'grams' ? grams : quantity);
  const calculated = mode === 'grams' && food.per100g
    ? nutrients(food.per100g, (count || 0) / 100)
    : nutrients(food.nutrients, count || 0);
  const values: Nutrients = { ...calculated };
  if (typed) {
    const calories = Number(typed.calories ?? calculated.calories);
    // Vitamins and minerals aren't typed in, so they follow the calories.
    const factor = calculated.calories > 0 ? calories / calculated.calories : 1;
    Object.assign(values, nutrients(calculated, factor));
    for (const { key } of EDITABLE) values[key] = typed[key] === undefined ? calculated[key] : Number(typed[key]);
  }
  const valid = name.trim() !== ''
    && count > 0
    && EDITABLE.every(({ key }) => Number.isFinite(values[key]) && values[key] >= 0 && typed?.[key]?.trim() !== '')
    && /^\d{4}-\d{2}-\d{2}$/.test(day)
    && (!dateField || day <= dateField.max);

  const setAmount = (next: string, set: (value: string) => void) => {
    set(next.replace(/[^\d.]/g, ''));
    setTyped(null);
  };
  const step = (delta: number) =>
    setAmount(formatQuantity(Math.min(50, Math.max(0.5, (Number(quantity) || 0) + delta))), setQuantity);

  const submit = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      await onSubmit({
        name: mode === 'grams' ? mealName(name, `${formatQuantity(count)} g`) : mealName(name, portion.trim(), count),
        values,
        slot,
        date: day,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      data-testid="food-detail"
    >
      <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-6 pt-2">
        {before}
        <div className="flex items-start gap-3">
          {food.imageUrl && <img src={food.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded-xl bg-surface object-contain" />}
          <label className="min-w-0 flex-1 text-sm font-medium text-soft">
            Name
            <Input value={name} onChange={(event) => setName(event.target.value)} className="mt-1" data-testid="input-food-name" />
          </label>
        </div>

        <div className="space-y-2">
          {food.per100g && (
            <Choices
              label="Measure by"
              value={mode}
              onChange={(next) => {
                setMode(next);
                setTyped(null);
              }}
              options={[{ value: 'portions', label: 'Servings' }, { value: 'grams', label: 'Grams' }]}
            />
          )}
          {mode === 'portions' ? (
            <div className="flex items-end gap-3">
              <div>
                <span className="block text-sm font-medium text-soft" id="amount-label">Amount</span>
                <div className="mt-1 flex h-11 items-center overflow-hidden rounded-lg border border-line bg-surface">
                  <button type="button" onClick={() => step(-0.5)} className="flex h-11 w-11 items-center justify-center" aria-label="Less" data-testid="button-less">
                    <Minus className="h-5 w-5" />
                  </button>
                  <input
                    inputMode="decimal"
                    aria-labelledby="amount-label"
                    value={quantity}
                    onChange={(event) => setAmount(event.target.value, setQuantity)}
                    className="h-11 w-12 bg-transparent text-center text-lg font-semibold tabular-nums"
                    data-testid="input-quantity"
                  />
                  <button type="button" onClick={() => step(0.5)} className="flex h-11 w-11 items-center justify-center" aria-label="More" data-testid="button-more">
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <label className="min-w-0 flex-1 text-sm font-medium text-soft">
                Serving
                <Input
                  value={portion}
                  onChange={(event) => setPortion(event.target.value)}
                  placeholder="1 serving"
                  className="mt-1"
                  data-testid="input-portion"
                />
              </label>
            </div>
          ) : (
            <label className="block text-sm font-medium text-soft">
              Grams
              <Input
                inputMode="decimal"
                value={grams}
                onChange={(event) => setAmount(event.target.value, setGrams)}
                className="mt-1"
                data-testid="input-grams"
              />
            </label>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-start justify-between">
            <p>
              <span className="font-display text-5xl font-bold leading-none tabular-nums" data-testid="text-food-calories">
                {Math.round(values.calories || 0)}
              </span>
              <span className="ml-1.5 text-base">cal</span>
            </p>
            <button
              type="button"
              className="-mr-2 -mt-2 min-h-[44px] px-2 text-[15px] font-medium underline underline-offset-4"
              onClick={() =>
                setTyped((current) =>
                  current ? null : Object.fromEntries(EDITABLE.map(({ key }) => [key, String(round1(calculated[key]))])))
              }
              data-testid="button-edit-numbers"
            >
              {typed ? 'Undo my numbers' : 'Edit numbers'}
            </button>
          </div>
          {typed ? (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {EDITABLE.map(({ key, label, unit }) => (
                <label key={key} className="text-sm text-soft">
                  {label}, {unit}
                  <Input
                    inputMode="decimal"
                    value={typed[key] ?? ''}
                    onChange={(event) => setTyped({ ...typed, [key]: event.target.value.replace(/[^\d.]/g, '') })}
                    className="mt-1 px-3"
                    data-testid={`input-${key}`}
                  />
                </label>
              ))}
            </div>
          ) : (
            <dl className="mt-3 grid grid-cols-3 gap-2">
              {([['Protein', 'protein', 'bg-protein'], ['Carbs', 'carbs', 'bg-carbs'], ['Fat', 'fat', 'bg-fat']] as const).map(
                ([label, key, colour]) => (
                  <div key={key}>
                    <dt className="flex items-center gap-1.5 text-sm text-soft">
                      <span className={`h-2 w-2 rounded-full ${colour}`} aria-hidden />
                      {label}
                    </dt>
                    <dd className="text-lg font-semibold tabular-nums">{round1(values[key])} g</dd>
                  </div>
                ),
              )}
            </dl>
          )}
        </div>

        {food.note && <p className="text-sm text-soft">{food.note}</p>}
        <FoodQualityTags quality={food.quality ?? assessFoodQuality({ name: food.name })} ingredients={food.ingredients} />

        <Choices label="Meal" value={slot} options={SLOT_OPTIONS} onChange={setSlot} />
        {dateField && (
          <label className="block text-sm font-medium text-soft">
            Day
            <Input type="date" value={day} max={dateField.max} onChange={(event) => setDay(event.target.value)} className="mt-1" data-testid="input-meal-date" />
          </label>
        )}
        {after}
      </div>
      <div className="shrink-0 border-t border-line bg-surface px-5 pb-[max(env(safe-area-inset-bottom,0px),0.75rem)] pt-3">
        <Button type="submit" disabled={!valid || saving} className="h-[52px] w-full bg-brand text-base font-semibold text-ink hover:bg-brand/90" data-testid="button-save-food">
          {saving && <Loader2 className="animate-spin" />}
          {submitLabel(Math.round(values.calories || 0), slot)}
        </Button>
      </div>
    </form>
  );
}
