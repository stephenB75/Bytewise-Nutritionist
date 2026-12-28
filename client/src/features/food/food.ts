import type { FastFoodItem } from '@shared/fastFoodMenu';
import type { FoodQuality } from '@shared/foodQuality';
import { estimateMenuMicros } from '@shared/menuMicronutrients';
import type { LoggedMeal, LogMealInput } from '@/lib/mealsApi';
import type { PackagedFood } from './packagedFoods';

export const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_LABEL: Record<Slot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snacks',
};

export function slotOf(mealType: string | null | undefined): Slot {
  const type = (mealType || '').toLowerCase();
  return (SLOTS as readonly string[]).includes(type) ? (type as Slot) : 'snack';
}

export const NUTRIENT_KEYS = [
  'calories', 'protein', 'carbs', 'fat', 'fiber', 'sugar',
  'iron', 'calcium', 'zinc', 'magnesium', 'vitaminC', 'vitaminD', 'vitaminB12', 'folate',
] as const;
export type NutrientKey = (typeof NUTRIENT_KEYS)[number];
export type Nutrients = Record<NutrientKey, number>;

/** Anything that can be logged: a past meal, a menu item, a packaged product, a lookup or a photo result. */
export type Food = {
  id: string;
  name: string;
  /** What `nutrients` describes, e.g. "1 cup". Empty when it isn't known. */
  portion: string;
  nutrients: Nutrients;
  brand?: string | null;
  per100g?: Nutrients | null;
  imageUrl?: string | null;
  quality?: FoodQuality | null;
  ingredients?: string | null;
  /** How many portions to start from. */
  quantity?: number;
  note?: string;
};

export function nutrients(source: Partial<Record<NutrientKey, unknown>>, factor = 1): Nutrients {
  const out = {} as Nutrients;
  for (const key of NUTRIENT_KEYS) {
    const value = Number(source[key]) * factor;
    out[key] = Number.isFinite(value) ? Math.round(value * 100) / 100 : 0;
  }
  return out;
}

export const formatQuantity = (quantity: number) => String(Math.round(quantity * 100) / 100);

/** Meals are saved as "Name (2 × 1 cup)". Portions can hold their own brackets, e.g. "1 cup (240 g)". */
export function mealName(name: string, portion: string, quantity = 1): string {
  const amount = [quantity === 1 ? '' : `${formatQuantity(quantity)} ×`, portion || (quantity === 1 ? '' : 'serving')]
    .filter(Boolean)
    .join(' ');
  if (!amount) return name.trim().slice(0, 255);
  const suffix = ` (${amount})`;
  return `${name.trim().slice(0, Math.max(1, 255 - suffix.length))}${suffix}`.slice(0, 255);
}

export function splitMealName(full: string): { name: string; portion: string; quantity: number } {
  const text = full.trim();
  if (text.endsWith(')')) {
    let depth = 0;
    for (let i = text.length - 1; i > 0; i -= 1) {
      if (text[i] === ')') depth += 1;
      if (text[i] === '(') depth -= 1;
      if (depth !== 0) continue;
      const name = text.slice(0, i).trim();
      const amount = text.slice(i + 1, -1).trim();
      if (!name || !amount) break;
      const multiple = amount.match(/^(\d+(?:\.\d+)?)\s*×\s*(.+)$/);
      const quantity = multiple ? Number(multiple[1]) : 1;
      return quantity > 0
        ? { name, portion: multiple ? multiple[2] : amount, quantity }
        : { name, portion: amount, quantity: 1 };
    }
  }
  return { name: text, portion: '', quantity: 1 };
}

export function foodFromMeal(meal: LoggedMeal): Food {
  const { name, portion, quantity } = splitMealName(meal.name);
  return { id: `meal-${meal.id}`, name, portion, quantity, nutrients: nutrients(meal, 1 / quantity) };
}

const withBrand = (brand: string | null | undefined, name: string) =>
  !brand || name.toLowerCase().includes(brand.toLowerCase()) ? name : `${brand} ${name}`;

/** USDA names arrive in capitals ("CHICKEN BREAST"). */
const readable = (name: string) =>
  name === name.toUpperCase() ? name.charAt(0) + name.slice(1).toLowerCase() : name;

export function foodFromMenuItem(item: FastFoodItem): Food {
  return {
    id: `menu-${item.id}`,
    name: withBrand(item.restaurant, item.name),
    brand: item.restaurant,
    portion: item.serving,
    nutrients: nutrients({ ...item, ...estimateMenuMicros(item) }),
    note: item.keywords?.includes('estimated') ? 'Estimated from similar dishes' : undefined,
  };
}

export function foodFromPackaged(product: PackagedFood): Food | null {
  const base = product.perServing ?? product.per100g;
  if (!base) return null;
  return {
    id: `packaged-${product.id}`,
    name: withBrand(product.brand, product.name),
    brand: product.brand,
    portion: product.perServing ? product.serving.label : '100 g',
    nutrients: nutrients(base),
    per100g: product.per100g ? nutrients(product.per100g) : null,
    imageUrl: product.imageUrl,
    quality: product.quality,
    ingredients: product.ingredients,
  };
}

/** Result of /api/foods/calculate: calories for the portion, everything else per 100 g. */
export type FoodAnalysis = {
  ingredient: string;
  measurement: string;
  estimatedCalories: number;
  note?: string;
  nutritionPer100g?: Partial<Record<NutrientKey, number>>;
  quality?: FoodQuality | null;
  portionInfo?: { warning?: string; suggestion?: string };
};

export function foodFromAnalysis(analysis: FoodAnalysis): Food {
  const per100g = analysis.nutritionPer100g ?? {};
  const factor = analysis.estimatedCalories / (per100g.calories || 100);
  const warning = analysis.portionInfo?.warning;
  return {
    id: `lookup-${analysis.ingredient}-${analysis.measurement}`,
    name: readable(analysis.ingredient),
    portion: analysis.measurement,
    nutrients: { ...nutrients(per100g, factor), calories: Math.round(analysis.estimatedCalories) },
    quality: analysis.quality,
    note: warning && warning !== 'No warning' ? [warning, analysis.portionInfo?.suggestion].filter(Boolean).join('. ') : undefined,
  };
}

export function mealInput(name: string, values: Nutrients, slot: Slot, date: string): LogMealInput {
  const { calories, protein, carbs, fat, fiber, sugar, ...micros } = values;
  return {
    name,
    date,
    mealType: slot,
    totalCalories: calories,
    totalProtein: protein,
    totalCarbs: carbs,
    totalFat: fat,
    totalFiber: fiber,
    totalSugar: sugar,
    ...micros,
  };
}

/**
 * Foods logged before, each once, best guess first: things usually eaten at this meal,
 * then how often, then how recently.
 */
export function pastFoods(meals: LoggedMeal[], slot: Slot): Food[] {
  const seen = new Map<string, { meal: LoggedMeal; count: number; inSlot: number; last: string }>();
  for (const meal of meals) {
    const key = meal.name.trim().toLowerCase();
    if (!key) continue;
    const when = `${meal.date} ${meal.loggedAt ?? ''}`;
    const entry = seen.get(key) ?? { meal, count: 0, inSlot: 0, last: when };
    entry.count += 1;
    if (slotOf(meal.mealType) === slot) entry.inSlot += 1;
    if (when >= entry.last) {
      entry.last = when;
      entry.meal = meal;
    }
    seen.set(key, entry);
  }
  return Array.from(seen.values())
    .sort((a, b) =>
      Number(b.inSlot > 0) - Number(a.inSlot > 0)
      || Math.min(b.inSlot, 5) - Math.min(a.inSlot, 5)
      || b.last.localeCompare(a.last))
    .map(({ meal }) => foodFromMeal(meal));
}
