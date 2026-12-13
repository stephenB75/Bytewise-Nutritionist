/**
 * Enhanced Calorie Calculator Component
 * 
 * USDA-powered ingredient analysis with offline capabilities
 * Provides detailed nutrition breakdown and measurement conversions
 */

import { useState, useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { useCheckAchievements } from '@/hooks/useAchievements';
import { useAuth } from '@/hooks/useAuth';
import { logMeal } from '@/lib/mealsApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

import { EnhancedIngredientDatabaseManager, type IngredientData } from '@/data/enhancedIngredientDatabase';
import { getLocalDateKey, formatLocalTime, getMealTypeByTime } from '@/utils/dateUtils';
import { validatePortionSize as validateFDAPortionSize, convertToGrams, getVisualReference } from '@/data/servingSizesDatabase';
import { 
  Search, 
  Calculator, 
  Flame, 
  Info, 
  CheckCircle,
  Plus,
  Sparkles,
  AlertCircle,
  Trophy,
  Scale,
  Beef,
  Wheat,
  Droplets,
  Leaf,
  Pencil,
  Calendar
} from 'lucide-react';
import { FoodSearchWithHistory } from '@/components/FoodSearchWithHistory';
import { UserFoodSuggestions, type UserFood } from '@/components/UserFoodSuggestions';
import { FastFoodMenu } from '@/components/FastFoodMenu';
import { PackagedFoodScanner } from '@/components/PackagedFoodScanner';
import { FoodQualityTags } from '@/components/FoodQualityTags';
import { apiFetch } from '@/lib/apiUrl';
import type { FoodQuality } from '@shared/foodQuality';


type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

const MEAL_SLOTS: Array<{ value: MealSlot; label: string }> = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
];

interface IngredientAnalysis {
  ingredient: string;
  measurement: string;
  estimatedCalories: number;
  /** Chosen by the user; falls back to the time of day when logging. */
  mealType?: MealSlot;
  /** The calculated result, kept when the user corrects it so they can undo. */
  original?: IngredientAnalysis;
  equivalentMeasurement?: string;
  note?: string;
  nutritionPer100g?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    sugar?: number;
    fiber?: number;
    // Micronutrients
    iron?: number;
    calcium?: number;
    zinc?: number;
    magnesium?: number;
    vitaminC?: number;
    vitaminD?: number;
    vitaminB12?: number;
    folate?: number;
    vitaminA?: number;
    vitaminE?: number;
    potassium?: number;
    phosphorus?: number;
  };
  fdaServing?: string;
  quality?: FoodQuality | null;
  components?: Array<{
    name: string;
    ingredient: string;
    measurement: string;
    estimatedCalories: number;
    note?: string;
  }>;
  portionInfo?: {
    isRealistic?: boolean;
    warning?: string;
    suggestion?: string;
    recommendedServing?: string;
    recommendedCalories?: number;
  };
}

/** Logged names are stored as "Food (1 cup (~240g))". Split that back into the calculator fields. */
function fieldsFromLoggedFood(name: string): { ingredient: string; measurement: string } {
  const match = name.trim().match(/^(.*?)\s*\((.+)\)\s*$/);
  if (match?.[1] && match[2]) {
    return { ingredient: match[1].trim(), measurement: match[2].trim() };
  }
  return { ingredient: name.trim(), measurement: '1 serving' };
}

interface CalorieCalculatorProps {
  onAddToMeal?: (ingredient: IngredientAnalysis) => void;
  onNavigate?: (page: string) => void;
  onCaloriesCalculated?: (calories: any) => void;
  onLogToWeekly?: (logData: {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    date: string;
    time: string;
    category: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  }) => void;
  isCompact?: boolean;
  /** Saved meals from the account, so Recent Entries includes scans and restaurant picks too. */
  meals?: UserFood[];
}

interface LoggedMealData {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar?: number;
  fiber?: number;
  // Micronutrients
  iron?: number;
  calcium?: number;
  zinc?: number;
  magnesium?: number;
  vitaminC?: number;
  vitaminD?: number;
  vitaminB12?: number;
  folate?: number;
  date: string;
  time: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  category: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  timestamp: string;
  source: string;
}

type PortionValues = { name: string; calories: number; protein: number; carbs: number; fat: number; fiber: number };

function portionValues(analysis: IngredientAnalysis): PortionValues {
  const per100g = analysis.nutritionPer100g;
  const scale = per100g?.calories ? analysis.estimatedCalories / per100g.calories : 1;
  const grams = (value: number | undefined) => Math.round((value || 0) * scale * 10) / 10;
  return {
    name: analysis.ingredient,
    calories: analysis.estimatedCalories,
    protein: grams(per100g?.protein),
    carbs: grams(per100g?.carbs),
    fat: grams(per100g?.fat),
    fiber: grams(per100g?.fiber),
  };
}

/**
 * Applies the user's corrected portion values. Per-100 g calories stay fixed, so
 * micronutrients and sugar scale with the corrected calories.
 */
function applyCorrection(analysis: IngredientAnalysis, values: PortionValues): IngredientAnalysis {
  const base = analysis.nutritionPer100g ?? { calories: values.calories, protein: 0, carbs: 0, fat: 0 };
  const per100Calories = base.calories || values.calories;
  const scale = values.calories / per100Calories;
  return {
    ...analysis,
    ingredient: values.name.trim() || analysis.ingredient,
    estimatedCalories: Math.round(values.calories),
    nutritionPer100g: {
      ...base,
      calories: per100Calories,
      protein: values.protein / scale,
      carbs: values.carbs / scale,
      fat: values.fat / scale,
      fiber: values.fiber / scale,
    },
    original: analysis.original ?? analysis,
  };
}

const EDIT_FIELDS: Array<{ key: Exclude<keyof PortionValues, 'name'>; label: string; unit: string }> = [
  { key: 'calories', label: 'Calories', unit: 'cal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Carbs', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g' },
  { key: 'fiber', label: 'Fibre', unit: 'g' },
];

async function fetchAnalysis(ingredient: string, measurement: string, signal?: AbortSignal): Promise<IngredientAnalysis> {
  const response = await apiFetch('/api/foods/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ingredients: ingredient, measurement }),
    signal,
  });
  if (!response.ok) {
    throw new Error('Failed to calculate calories');
  }
  const data = await response.json();
  return data.result || data;
}

type NumberKey = Exclude<keyof PortionValues, 'name'>;

/** Pause after typing in the food name or amount before recalculating. */
const RECALCULATE_DELAY_MS = 900;

function numberFields(values: PortionValues): Record<NumberKey, string> {
  return Object.fromEntries(EDIT_FIELDS.map(({ key }) => [key, String(values[key])])) as Record<NumberKey, string>;
}

/**
 * Changing the food or amount re-runs the calculation; typed numbers then override
 * the recalculated ones for package or restaurant figures.
 */
function EditNutritionForm({
  analysis,
  onSave,
  onCancel,
}: {
  analysis: IngredientAnalysis;
  onSave: (next: IngredientAnalysis) => void;
  onCancel: () => void;
}) {
  const [base, setBase] = useState(analysis);
  const [query, setQuery] = useState({ name: analysis.ingredient.trim(), amount: analysis.measurement.trim() });
  const [name, setName] = useState(analysis.ingredient);
  const [amount, setAmount] = useState(analysis.measurement);
  const [numbers, setNumbers] = useState(() => numberFields(portionValues(analysis)));
  const [status, setStatus] = useState<{ kind: 'idle' | 'loading' | 'done' | 'error'; message?: string }>({ kind: 'idle' });
  const requestId = useRef(0);
  const inFlight = useRef<AbortController | null>(null);

  useEffect(() => () => {
    requestId.current += 1;
    inFlight.current?.abort();
  }, []);

  const parsed = Object.fromEntries(
    EDIT_FIELDS.map(({ key }) => [key, Number(numbers[key])]),
  ) as Record<NumberKey, number>;
  const foodChanged = name.trim() !== query.name || amount.trim() !== query.amount;
  const numbersValid = parsed.calories > 0
    && EDIT_FIELDS.every(({ key }) => numbers[key].trim() !== '' && Number.isFinite(parsed[key]) && parsed[key] >= 0);
  const valid = name.trim() !== '' && amount.trim() !== '' && (foodChanged || numbersValid) && status.kind !== 'loading';

  const recalculate = async (): Promise<IngredientAnalysis | null> => {
    const next = { name: name.trim(), amount: amount.trim() };
    if (!next.name || !next.amount) return null;
    if (next.name === query.name && next.amount === query.amount) return base;
    const id = ++requestId.current;
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setStatus({ kind: 'loading' });
    try {
      const fetched = await fetchAnalysis(next.name, next.amount, controller.signal);
      if (id !== requestId.current) return null;
      const result = { ...fetched, ingredient: next.name };
      setBase(result);
      setQuery(next);
      setNumbers(numberFields(portionValues(result)));
      setStatus({ kind: 'done', message: `Recalculated: ${result.estimatedCalories} cal for ${result.measurement}.` });
      return result;
    } catch {
      if (!controller.signal.aborted && id === requestId.current) {
        setStatus({ kind: 'error', message: 'Couldn’t find that food. Check the spelling, or type the numbers yourself.' });
      }
      return null;
    }
  };

  useEffect(() => {
    if (!foodChanged || !name.trim() || !amount.trim()) return;
    const timer = setTimeout(() => void recalculate(), RECALCULATE_DELAY_MS);
    return () => clearTimeout(timer);
    // recalculate reads the latest name and amount, so they are the only triggers needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, amount]);

  const finish = (from: IngredientAnalysis, values: PortionValues) => {
    const calculated = portionValues(from);
    const untouched = EDIT_FIELDS.every(({ key }) => Math.abs(calculated[key] - values[key]) < 0.05);
    if (from === analysis && untouched && values.name.trim() === analysis.ingredient.trim()) {
      onCancel();
      return;
    }
    const result = untouched ? { ...from, ingredient: values.name.trim() || from.ingredient } : applyCorrection(from, values);
    onSave({ ...result, mealType: analysis.mealType, original: analysis.original ?? analysis });
  };

  return (
    <form
      className="mb-3 space-y-3 rounded-lg bg-white/70 p-3 ring-1 ring-amber-200"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!valid) return;
        if (foodChanged) {
          const fetched = await recalculate();
          if (fetched) finish(fetched, portionValues(fetched));
          return;
        }
        finish(base, { name, ...parsed });
      }}
      data-testid="form-edit-nutrition"
    >
      <p className="text-sm font-semibold text-gray-900">Correct this result</p>
      <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
        <label className="block text-xs font-medium text-gray-700">
          Food name
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1"
            data-testid="input-edit-name"
          />
        </label>
        <label className="block text-xs font-medium text-gray-700">
          Amount
          <Input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="mt-1"
            data-testid="input-edit-amount"
          />
        </label>
      </div>
      {status.kind !== 'idle' && (
        <p
          className={`text-xs ${status.kind === 'error' ? 'text-red-700' : 'text-gray-700'}`}
          role="status"
          data-testid="text-edit-status"
        >
          {status.kind === 'loading' ? 'Recalculating…' : status.message}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {EDIT_FIELDS.map(({ key, label, unit }) => (
          <label key={key} className="block text-xs font-medium text-gray-700">
            {label} ({unit})
            <Input
              type="number"
              inputMode="decimal"
              min={key === 'calories' ? 1 : 0}
              step="any"
              value={numbers[key]}
              onChange={(event) => setNumbers((prev) => ({ ...prev, [key]: event.target.value }))}
              className="mt-1"
              data-testid={`input-edit-${key}`}
            />
          </label>
        ))}
      </div>
      <p className="text-[11px] text-gray-600">
        Change the food or amount to recalculate. To use the numbers from a package or restaurant, type them in;
        vitamins and minerals adjust with calories.
      </p>
      <div className="flex gap-2">
        <Button type="submit" disabled={!valid} className="on-color flex-1 bg-green-700 hover:bg-green-800" data-testid="button-save-edit">
          Save
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
      </div>
    </form>
  );
}

function CalorieCalculator({ 
  onAddToMeal, 
  onNavigate, 
  onCaloriesCalculated, 
  onLogToWeekly, 
  isCompact = false,
  meals,
}: CalorieCalculatorProps) {
  // State management
  const [ingredient, setIngredient] = useState('');
  const [measurement, setMeasurement] = useState('');
  const [recentAnalyses, setRecentAnalyses] = useState<IngredientAnalysis[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const updateAnalysis = (index: number, next: IngredientAnalysis) =>
    setRecentAnalyses((prev) => prev.map((item, i) => (i === index ? next : item)));
  const [showLoggedAnimation, setShowLoggedAnimation] = useState(false);
  const [loggedData, setLoggedData] = useState<any>(null);
  const [ingredientSuggestions, setIngredientSuggestions] = useState<Array<{category: string; key: string; data: IngredientData}>>([]);
  const [portionWarning, setPortionWarning] = useState<{warning: string; suggestion: string} | null>(null);

  // Achievement system hook
  const checkAchievements = useCheckAchievements();
  const { user } = useAuth();

  const promptGuestToCreateAccount = () => {
    window.dispatchEvent(
      new CustomEvent('show-toast', {
        detail: {
          message: 'Create an account on Profile to save meals from the tracker.',
          type: 'info',
        },
      })
    );
    window.dispatchEvent(new CustomEvent('guest-save-prompt'));
  };

  // Search ingredients as user types
  useEffect(() => {
    if (ingredient.length >= 2 && !isCompact) {
      const customSuggestions = EnhancedIngredientDatabaseManager.searchIngredients(ingredient);
      setIngredientSuggestions(customSuggestions.slice(0, 6));
    } else {
      setIngredientSuggestions([]);
    }
  }, [ingredient, isCompact]);

  // Check portion size as user types
  useEffect(() => {
    if (ingredient.trim() && measurement.trim()) {
      const warning = validatePortionSize(ingredient, measurement);
      setPortionWarning(warning);
    } else {
      setPortionWarning(null);
    }
  }, [ingredient, measurement]);



  // Calculate calories mutation
  const calculateCalories = useMutation({
    mutationFn: ({ ingredient, measurement }: { ingredient: string; measurement: string }) =>
      fetchAnalysis(ingredient, measurement),
    onSuccess: (data: IngredientAnalysis) => {
      console.log('API Response:', data);
      console.log('Portion Info:', data.portionInfo);
      
      // Also set any API-provided portion warnings for display
      if (data.portionInfo?.warning && data.portionInfo.warning !== 'No warning') {
        console.log('Setting portion warning from API:', data.portionInfo);
        // Don't reset form immediately if there's a warning to show
        setEditingIndex(null);
        setRecentAnalyses(prev => [{ ...data, mealType: getMealTypeByTime() }, ...prev.slice(0, 3)]);
      } else {
        setEditingIndex(null);
        setRecentAnalyses(prev => [{ ...data, mealType: getMealTypeByTime() }, ...prev.slice(0, 3)]);
        resetForm();
      }
      
      // Calculate scaling factor for the actual serving size
      const caloriesPer100g = data.nutritionPer100g?.calories || 100;
      const scalingFactor = caloriesPer100g > 0 ? data.estimatedCalories / caloriesPer100g : 1;
      
      // Send calculated calories to tracking hook with properly scaled macros AND micronutrients
      if (onCaloriesCalculated) {
        onCaloriesCalculated({
          name: `${data.ingredient} (${data.measurement})`,
          calories: data.estimatedCalories,
          protein: (data.nutritionPer100g?.protein || 0) * scalingFactor,
          carbs: (data.nutritionPer100g?.carbs || 0) * scalingFactor,
          fat: (data.nutritionPer100g?.fat || 0) * scalingFactor,
          // Include properly scaled micronutrients from USDA data
          iron: (data.nutritionPer100g?.iron || 0) * scalingFactor,
          calcium: (data.nutritionPer100g?.calcium || 0) * scalingFactor,
          zinc: (data.nutritionPer100g?.zinc || 0) * scalingFactor,
          magnesium: (data.nutritionPer100g?.magnesium || 0) * scalingFactor,
          vitaminC: (data.nutritionPer100g?.vitaminC || 0) * scalingFactor,
          vitaminD: (data.nutritionPer100g?.vitaminD || 0) * scalingFactor,
          vitaminB12: (data.nutritionPer100g?.vitaminB12 || 0) * scalingFactor,
          folate: (data.nutritionPer100g?.folate || 0) * scalingFactor,
          vitaminA: (data.nutritionPer100g?.vitaminA || 0) * scalingFactor,
          vitaminE: (data.nutritionPer100g?.vitaminE || 0) * scalingFactor,
          potassium: (data.nutritionPer100g?.potassium || 0) * scalingFactor,
          phosphorus: (data.nutritionPer100g?.phosphorus || 0) * scalingFactor,
          fiber: (data.nutritionPer100g?.fiber || 0) * scalingFactor,
          sugar: (data.nutritionPer100g?.sugar || 0) * scalingFactor,
          sodium: 0,
          ingredients: [data.ingredient]
        });
      }
    },
  });

  // Client-side portion validation using FDA RACC data
  const validatePortionSize = (ingredient: string, measurement: string) => {
    const cleanIngredient = ingredient.toLowerCase().trim();
    const cleanMeasurement = measurement.toLowerCase().trim();
    
    // Convert measurement to grams using FDA database
    const grams = convertToGrams(cleanMeasurement, cleanIngredient);
    
    if (grams === 0) {
      console.log(`Could not convert measurement "${cleanMeasurement}" to grams for validation`);
      return null; // Skip validation if we can't convert
    }
    
    console.log(`FDA Validation - Ingredient: "${cleanIngredient}", Measurement: "${cleanMeasurement}", Converted grams: ${grams}`);
    
    // Use FDA RACC database for validation
    const validation = validateFDAPortionSize(cleanIngredient, grams);
    const visualRef = getVisualReference(cleanIngredient);
    
    if (!validation.isReasonable) {
      return {
        warning: validation.warning || 'Portion size may not be accurate',
        suggestion: validation.recommendation || `FDA Standard: ${validation.fdaServing || 'check serving size'}`
      };
    }
    
    return null; // No warning needed
  };

  // Helper functions
  const resetForm = () => {
    setIngredient('');
    setMeasurement('');
    setPortionWarning(null);
  };



  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!ingredient.trim()) return;
    if (!measurement.trim()) return; // Require measurement input, no defaults

    calculateCalories.mutate({ ingredient: ingredient.trim(), measurement: measurement.trim() });
  };

  const logToWeeklyTracker = async (analysis: IngredientAnalysis) => {
    if (!user) {
      promptGuestToCreateAccount();
      return;
    }

    const now = new Date(); // Use actual current date
    const mealType = analysis.mealType ?? getMealTypeByTime(now);

    // Calculate scaling factor based on actual serving vs 100g
    // The estimatedCalories is already scaled for the actual serving
    // So we can derive the scaling factor from calories
    const caloriesPer100g = analysis.nutritionPer100g?.calories || 100;
    const scalingFactor = caloriesPer100g > 0 ? analysis.estimatedCalories / caloriesPer100g : 1;

    const mealData: LoggedMealData = {
      id: `calc-${Date.now()}`,
      name: `${analysis.ingredient} (${analysis.measurement})`,
      calories: analysis.estimatedCalories,
      // Scale macronutrients based on actual serving size
      protein: (analysis.nutritionPer100g?.protein || 0) * scalingFactor,
      carbs: (analysis.nutritionPer100g?.carbs || 0) * scalingFactor,
      fat: (analysis.nutritionPer100g?.fat || 0) * scalingFactor,
      sugar: (analysis.nutritionPer100g?.sugar || 0) * scalingFactor,
      fiber: (analysis.nutritionPer100g?.fiber || 0) * scalingFactor,
      // Scale micronutrients based on actual serving size (real data from USDA when available)
      iron: (analysis.nutritionPer100g?.iron || 0) * scalingFactor,
      calcium: (analysis.nutritionPer100g?.calcium || 0) * scalingFactor,
      zinc: (analysis.nutritionPer100g?.zinc || 0) * scalingFactor,
      magnesium: (analysis.nutritionPer100g?.magnesium || 0) * scalingFactor,
      vitaminC: (analysis.nutritionPer100g?.vitaminC || 0) * scalingFactor,
      vitaminD: (analysis.nutritionPer100g?.vitaminD || 0) * scalingFactor,
      vitaminB12: (analysis.nutritionPer100g?.vitaminB12 || 0) * scalingFactor,
      folate: (analysis.nutritionPer100g?.folate || 0) * scalingFactor,
      date: getLocalDateKey(now),
      time: formatLocalTime(now),
      mealType,
      category: mealType,
      timestamp: now.toISOString(),
      source: 'calculator'
    };



    // Store in localStorage for weekly logger to access  
    const weeklyMeals = JSON.parse(localStorage.getItem('weeklyMeals') || '[]');
    weeklyMeals.push(mealData);
    localStorage.setItem('weeklyMeals', JSON.stringify(weeklyMeals));
    
    // CRITICAL FIX: Also save meal to database for achievement system
    try {
      const result = await logMeal({
        name: mealData.name,
        date: mealData.date, // Use local date key (YYYY-MM-DD) for proper date handling
        mealType: mealData.mealType,
        totalCalories: mealData.calories,
        totalProtein: mealData.protein,
        totalCarbs: mealData.carbs,
        totalFat: mealData.fat,
        totalSugar: mealData.sugar,
        totalFiber: mealData.fiber,
        // Include micronutrients in API request
        iron: mealData.iron,
        calcium: mealData.calcium,
        zinc: mealData.zinc,
        magnesium: mealData.magnesium,
        vitaminC: mealData.vitaminC,
        vitaminD: mealData.vitaminD,
        vitaminB12: mealData.vitaminB12,
        folate: mealData.folate
      });
      
      // If achievements were earned from the database call, trigger UI notifications
      if (result.newAchievements && result.newAchievements.length > 0) {
        
        // Dispatch achievement notifications for each new achievement
        result.newAchievements.forEach((achievement: any) => {
          // Dispatch event that ModernFoodLayout is listening for
          window.dispatchEvent(new CustomEvent('achievement-unlocked', {
            detail: {
              type: 'milestone',
              title: achievement.title,
              message: achievement.description || achievement.title,
              description: achievement.description || achievement.title,
              points: 10,
              icon: achievement.iconName || 'trophy'
            }
          }));
        });
      }
      
    } catch (error) {
      // Meal save error handled by user feedback system
      // Still check achievements even if database save fails (fallback)
      checkAchievements.mutate();
      // logMeal already fires calories-logged on success; only emit on failure so the UI still refreshes.
      window.dispatchEvent(new CustomEvent('calories-logged', { detail: mealData }));
    }
    
    // UI refresh only — do not re-fire calories-logged (that triples notifications with logMeal).
    window.dispatchEvent(new CustomEvent('meal-logged-success', { detail: mealData }));
    window.dispatchEvent(new CustomEvent('refresh-weekly-data'));
    // Show success animation
    setLoggedData({
      name: mealData.name,
      calories: mealData.calories,
      mealType,
      protein: mealData.protein,
      carbs: mealData.carbs,
      fat: mealData.fat
    });
    setShowLoggedAnimation(true);
    
    // Auto-hide animation after 3 seconds
    setTimeout(() => {
      setShowLoggedAnimation(false);
      setLoggedData(null);
    }, 3000);
    
    // Show success toast notification
    window.dispatchEvent(new CustomEvent('show-toast', {
      detail: { 
        message: `✅ Logged ${analysis.ingredient} to ${mealType}!`,
        type: 'success'
      }
    }));

    // Call the original callback if it exists
    if (onLogToWeekly) {
      onLogToWeekly({
        name: mealData.name,
        calories: mealData.calories,
        protein: mealData.protein,
        carbs: mealData.carbs,
        fat: mealData.fat,
        date: mealData.date,
        time: mealData.time,
        category: mealType
      });
    }
  };

  // Compact view for smaller spaces
  if (isCompact) {
    return (
      <Card className="p-4 bg-gradient-to-br from-amber-50 to-amber-100 backdrop-blur-sm border-amber-200/40 shadow-lg">
        <div className="flex items-center gap-2 mb-3">
          <Calculator className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-bold text-gray-900">Quick Calorie Calculator</h3>
        </div>
        
        <form onSubmit={handleCalculate} className="space-y-3">
          <div className="grid grid-cols-1 gap-2">
            <FoodSearchWithHistory
              onSelectFood={async (food) => {
                // Quick re-log from history
                const now = new Date(); // Use actual current date
                const mealType = getMealTypeByTime(now);
                
                if (!user) {
                  promptGuestToCreateAccount();
                  return;
                }

                const mealData: LoggedMealData = {
                  id: `relogged-${Date.now()}`,
                  name: food.name,
                  calories: food.calories,
                  protein: food.protein,
                  carbs: food.carbs,
                  fat: food.fat,
                  date: getLocalDateKey(now),
                  time: formatLocalTime(now),
                  mealType,
                  category: mealType,
                  timestamp: now.toISOString(),
                  source: 'history'
                };
                
                const weeklyMeals = JSON.parse(localStorage.getItem('weeklyMeals') || '[]');
                weeklyMeals.push(mealData);
                localStorage.setItem('weeklyMeals', JSON.stringify(weeklyMeals));
                
                window.dispatchEvent(new CustomEvent('calories-logged'));
                window.dispatchEvent(new CustomEvent('meals-updated'));
                
                // Show toast
                window.dispatchEvent(new CustomEvent('show-toast', {
                  detail: { 
                    message: `✅ Re-logged ${food.name}!`,
                    type: 'success'
                  }
                }));
              }}
              onSearchChange={(query) => setIngredient(query)}
              value={ingredient}
              placeholder="e.g. grilled salmon, brown rice, and broccoli"
              className="text-base bg-amber-50/90 border-2 border-amber-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-lg pr-4 py-3 text-gray-950 placeholder-gray-700"
            />
            <p className="text-xs text-gray-800 leading-snug" data-testid="calculator-search-tip-compact">
              Tip: Describe the meal as it is — e.g. curry chicken with white rice, steamed carrots, peas, cabbage, and plantain.
            </p>
            <Input
              placeholder="Measurement (e.g., 1 cup, 100g, 1 medium)"
              value={measurement}
              onChange={(e) => setMeasurement(e.target.value)}
              className="text-base bg-white/80 border-2 border-amber-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-lg px-4 py-3 text-gray-950 placeholder-gray-700"
              data-testid="input-measurement-compact"
            />
          </div>
          
          {/* Portion Warning Alert */}
          {portionWarning && (
            <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="flex items-start gap-2">
                <Scale className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-orange-800 font-medium">
                    ⚠️ Portion Size Check
                  </p>
                  <p className="text-xs text-orange-700 mt-1">
                    {portionWarning.warning}
                  </p>
                  <p className="text-xs text-orange-600 mt-1 font-medium">
                    {portionWarning.suggestion}
                  </p>
                </div>
              </div>
            </div>
          )}

          <Button 
            type="submit" 
            disabled={calculateCalories.isPending || !ingredient.trim() || !measurement.trim()}
            className="on-color w-full"
          >
            {calculateCalories.isPending ? (
              <>
                <Search className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Calculator className="w-4 h-4 mr-2" />
                Calculate
              </>
            )}
          </Button>
        </form>

        {calculateCalories.isError && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <span className="text-sm text-red-700">
                Could not analyze ingredient. Please check spelling or try a simpler description.
              </span>
            </div>
          </div>
        )}

        {recentAnalyses.length > 0 && (
          <div className="mt-4 space-y-2">
            <h4 className="text-sm font-medium text-gray-700">Recent Analysis</h4>
            {recentAnalyses.slice(0, 2).map((analysis, index) => (
              <div key={index} className="p-3 bg-amber-50/60 rounded-lg">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{analysis.ingredient}</p>
                    <p className="text-sm text-gray-600">{analysis.measurement}</p>
                    <FoodQualityTags quality={analysis.quality} className="mt-1.5" />
                  </div>
                  <Badge variant="secondary" className="shrink-0 rounded-md bg-orange-100 text-orange-800">
                    <Flame className="w-3 h-3 mr-1" />
                    {analysis.estimatedCalories} cal
                  </Badge>
                </div>
                
                <div className="mt-2 space-y-2">
                  {onAddToMeal && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onAddToMeal(analysis)}
                      className="w-full"
                    >
                      Add to Meal
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => logToWeeklyTracker(analysis)}
                    className="on-color w-full bg-orange-700 hover:bg-orange-800"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Log to Weekly Tracker
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    );
  }

  // Full view
  return (
    <div className="space-y-6 relative">
      {/* Success Animation Modal */}
      {showLoggedAnimation && loggedData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-2xl p-8 mx-4 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-500">
            <div className="text-center space-y-4">
              <div className="relative">
                <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto animate-pulse">
                  <Trophy className="w-10 h-10 text-amber-600" />
                </div>
                <div className="absolute -top-2 -right-2">
                  <Sparkles className="w-6 h-6 text-yellow-400 animate-spin" />
                </div>
              </div>
              
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Successfully Logged!</h3>
                <p className="text-gray-600 font-medium">{loggedData.name}</p>
                <p className="text-2xl font-bold text-green-600 mt-2">{loggedData.calories} calories</p>
              </div>
              
              <div className="flex justify-around text-sm">
                <div className="text-center">
                  <div className="text-green-600 font-bold">{loggedData.protein?.toFixed(1)}g</div>
                  <div className="text-gray-900">Protein</div>
                </div>
                <div className="text-center">
                  <div className="text-yellow-600 font-bold">{loggedData.carbs?.toFixed(1)}g</div>
                  <div className="text-gray-900">Carbs</div>
                </div>
                <div className="text-center">
                  <div className="text-purple-600 font-bold">{loggedData.fat?.toFixed(1)}g</div>
                  <div className="text-gray-900">Fat</div>
                </div>
              </div>
              
              <div className="pt-2">
                <Badge className="bg-green-100 text-green-700 border-green-200">
                  Added to {loggedData.mealType}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* How to use — steps first so the tools below follow the same order */}
      <Card
        className="p-5 sm:p-6 bg-gradient-to-br from-amber-50 to-amber-100 backdrop-blur-sm border-amber-200/40 shadow-lg"
        data-testid="tracker-how-to-use"
      >
        <div className="flex items-start gap-3 mb-5">
          <div className="p-2 rounded-lg bg-amber-200/70 shrink-0">
            <Info className="w-5 h-5 text-amber-900" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 leading-tight">How to log food</h3>
            <p className="text-sm text-gray-700 mt-1">
              Three steps — find it, set the amount, then save it to today.
            </p>
          </div>
        </div>

        <ol className="space-y-4 lg:grid lg:grid-cols-3 lg:gap-6 lg:space-y-0">
          {[
            {
              step: 1,
              title: 'Find your food',
              body: 'Scan a barcode, search by name, or describe the meal as you ate it — for example, curry chicken with rice and plantain.',
              icon: Search,
            },
            {
              step: 2,
              title: 'Set the amount',
              body: 'Add how much you had. Weight, cups, pieces, and servings all work.',
              icon: Scale,
            },
            {
              step: 3,
              title: 'Calculate & log',
              body: 'Review calories and macros, then log the meal so it counts toward today’s totals.',
              icon: CheckCircle,
            },
          ].map(({ step, title, body, icon: StepIcon }) => (
            <li key={step} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-900 text-amber-50 text-sm font-bold">
                {step}
              </span>
              <div className="min-w-0 pt-0.5">
                <div className="flex items-center gap-2 mb-1">
                  <StepIcon className="w-4 h-4 text-amber-800 shrink-0" aria-hidden />
                  <h4 className="font-semibold text-gray-900">{title}</h4>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed">{body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-5 pt-4 border-t border-amber-300/60">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-2">
            Amount examples
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              '100g',
              '2 oz',
              '1 cup',
              '2 tbsp',
              '1 medium',
              '1 slice',
              '1 serving',
            ].map((example) => (
              <span
                key={example}
                className="inline-flex items-center rounded-md bg-white/70 px-2.5 py-1 text-sm text-gray-800 border border-amber-200/80"
              >
                {example}
              </span>
            ))}
          </div>
        </div>
      </Card>

      <PackagedFoodScanner />

      {/* Main Calculator */}
      <Card className="p-6 bg-gradient-to-br from-amber-50 to-amber-100 backdrop-blur-sm border-amber-200/40 shadow-lg" data-testid="calorie-calculator">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Calculator className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Universal Calorie Calculator</h2>
            <p className="text-sm text-gray-600">Calculate calories for any food item with smart nutrition estimates</p>
          </div>
        </div>

        <form onSubmit={handleCalculate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            {/* Enhanced Food Search with History */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Food
              </label>
              <FoodSearchWithHistory
                onSelectFood={async (food) => {
                  if (!user) {
                    promptGuestToCreateAccount();
                    return;
                  }

                  const now = new Date(); // Use actual current date
                  const mealType = getMealTypeByTime(now);
                  
                  // Create the logged meal data
                  const mealData: LoggedMealData = {
                    id: `relogged-${Date.now()}`,
                    name: food.name,
                    calories: food.calories,
                    protein: food.protein,
                    carbs: food.carbs,
                    fat: food.fat,
                    sugar: food.sugar ?? 0,
                    fiber: food.fiber ?? 0,
                    iron: food.iron,
                    calcium: food.calcium,
                    zinc: food.zinc,
                    magnesium: food.magnesium,
                    vitaminC: food.vitaminC,
                    vitaminD: food.vitaminD,
                    vitaminB12: food.vitaminB12,
                    folate: food.folate,
                    date: getLocalDateKey(now),
                    time: formatLocalTime(now),
                    mealType,
                    category: mealType,
                    timestamp: now.toISOString(),
                    source: 'history'
                  };
                  
                  // Store in localStorage
                  const weeklyMeals = JSON.parse(localStorage.getItem('weeklyMeals') || '[]');
                  weeklyMeals.push(mealData);
                  localStorage.setItem('weeklyMeals', JSON.stringify(weeklyMeals));
                  
                  // Save to database
                  try {
                    await logMeal({
                      name: mealData.name,
                      date: mealData.date,
                      mealType: mealData.mealType,
                      totalCalories: mealData.calories,
                      totalProtein: mealData.protein,
                      totalCarbs: mealData.carbs,
                      totalFat: mealData.fat,
                      totalSugar: mealData.sugar,
                      totalFiber: mealData.fiber,
                      iron: mealData.iron,
                      calcium: mealData.calcium,
                      zinc: mealData.zinc,
                      magnesium: mealData.magnesium,
                      vitaminC: mealData.vitaminC,
                      vitaminD: mealData.vitaminD,
                      vitaminB12: mealData.vitaminB12,
                      folate: mealData.folate,
                    });
                    
                    // Show success animation
                    setLoggedData(mealData);
                    setShowLoggedAnimation(true);
                    setTimeout(() => setShowLoggedAnimation(false), 3000);
                    
                    // Dispatch events for other components
                    window.dispatchEvent(new CustomEvent('calories-logged'));
                    window.dispatchEvent(new CustomEvent('meals-updated'));
                    
                    // Check achievements
                    checkAchievements.mutate();
                  } catch (error) {
                    // Silent fail - meal is already saved to localStorage
                  }
                }}
                onSearchChange={(query) => {
                  setIngredient(query);
                  // Clear USDA suggestions for historical search
                  setIngredientSuggestions([]);
                }}
                value={ingredient}
                placeholder="e.g. grilled salmon, brown rice, and broccoli"
                className="text-base bg-amber-50/90 border-2 border-amber-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-lg pr-4 py-3 text-gray-950 placeholder-gray-700"
              />
              
              <p className="text-xs text-gray-800 mt-1.5 leading-snug" data-testid="calculator-search-tip">
                Tip: Describe the meal as it is — e.g. curry chicken with white rice, steamed carrots, peas, cabbage, and plantain.
              </p>
            </div>
            
            {/* Measurement Input - Simplified */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Measurement
              </label>
              <Input
                placeholder="e.g., 1 cup, 100g, 1 medium, 2 tablespoons, 1 slice"
                value={measurement}
                onChange={(e) => setMeasurement(e.target.value)}
                className="text-base bg-white/80 border-2 border-amber-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-lg px-4 py-3 text-gray-950 placeholder-gray-700"
                data-testid="input-measurement"
              />
              <p className="text-xs text-gray-900 mt-1">
                Any measurement works - the system will provide the best estimate
              </p>
            </div>
            <UserFoodSuggestions
              meals={meals}
              onSelectFood={(food) => {
                const fields = fieldsFromLoggedFood(food.name);
                setIngredient(fields.ingredient);
                setMeasurement(fields.measurement);
                setIngredientSuggestions([]);
                requestAnimationFrame(() => {
                  document.querySelector<HTMLElement>('[data-testid="nutrition-food-search"]')
                    ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
                });
              }}
            />
          </div>

          {/* Real-time Portion Warning */}
          {portionWarning && (
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="flex items-start gap-3">
                <Scale className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-orange-800 font-medium mb-1">
                    ⚠️ Portion Size Check
                  </p>
                  <p className="text-xs text-orange-700 mb-1">
                    {portionWarning.warning}
                  </p>
                  <p className="text-xs text-orange-600 font-medium">
                    {portionWarning.suggestion}
                  </p>
                </div>
              </div>
            </div>
          )}

          <Button 
            type="submit" 
            disabled={calculateCalories.isPending || !ingredient.trim() || !measurement.trim()}
            className="on-color w-full text-lg py-6 disabled:opacity-75"
          >
            {calculateCalories.isPending ? (
              <>
                <Search className="w-5 h-5 mr-2 animate-spin" />
                Analyzing with Bytewise Food Database...
              </>
            ) : (
              <>
                <Calculator className="w-5 h-5 mr-2" />
                Calculate Calories
              </>
            )}
          </Button>
        </form>

        {calculateCalories.isError && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <div>
                <p className="font-medium text-red-700">Analysis Failed</p>
                <p className="text-sm text-red-600">
                  Could not find nutrition data for this ingredient. Try using a more common name or check spelling.
                </p>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Results */}
      {recentAnalyses.length > 0 && (
        <Card className="p-6 bg-gradient-to-br from-amber-50 to-amber-100 backdrop-blur-sm border-amber-200/40 shadow-lg">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Analyses</h3>
          
          <div className="space-y-4">
            {recentAnalyses.map((analysis, index) => (
              <div key={index} className="p-4 border border-gray-200 rounded-lg">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">{analysis.ingredient}</h4>
                    <p className="text-gray-600 text-sm">{analysis.measurement}</p>
                  </div>
                  <div className="on-color shrink-0 rounded-lg bg-orange-700 px-3 py-2 text-right">
                    <p className="flex items-center justify-end gap-1 text-lg font-semibold text-white whitespace-nowrap">
                      <Flame className="w-4 h-4 shrink-0" />
                      {analysis.estimatedCalories} cal
                    </p>
                    <p className="text-xs text-orange-100 whitespace-nowrap">Total for this portion</p>
                  </div>
                </div>
                <FoodQualityTags quality={analysis.quality} className="-mt-2 mb-4" />

                {/* Portion Warning Display */}
                {(() => {
                  console.log(`Analysis ${index} portionInfo:`, analysis.portionInfo);
                  return analysis.portionInfo?.warning && (
                    <div className="mb-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm text-yellow-800 font-medium mb-1">
                            {analysis.portionInfo.warning}
                          </p>
                          {analysis.portionInfo.suggestion && (
                            <p className="text-xs text-yellow-700">
                              {analysis.portionInfo.suggestion}
                            </p>
                          )}
                          {analysis.portionInfo.recommendedServing && (
                            <p className="text-xs text-yellow-700 mt-1">
                              <strong>Suggested:</strong> {analysis.portionInfo.recommendedServing}
                              {analysis.portionInfo.recommendedCalories && (
                                <span> ({analysis.portionInfo.recommendedCalories} cal)</span>
                              )}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {analysis.equivalentMeasurement && (
                  <div className="mb-3 p-2 bg-blue-50 border border-blue-200 rounded">
                    <p className="text-sm text-blue-700 font-medium">
                      <Scale className="w-4 h-4 inline mr-1" />
                      Reference: {analysis.equivalentMeasurement}
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      This shows nutritional density for comparison
                    </p>
                  </div>
                )}

                {analysis.fdaServing && (
                  <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded">
                    <p className="text-sm text-green-700 font-medium">
                      <Droplets className="w-4 h-4 inline mr-1" />
                      FDA Standard Serving: {analysis.fdaServing}
                    </p>
                    <p className="text-xs text-green-600 mt-1">
                      Based on FDA Reference Amounts Customarily Consumed (RACC)
                    </p>
                  </div>
                )}

                {/* Portion Size Warnings from API */}
                {analysis.portionInfo && analysis.portionInfo.warning && analysis.portionInfo.warning !== 'No warning' && (
                  <div className="mb-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-start space-x-2">
                      <div className="text-yellow-600">⚠️</div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-yellow-800">
                          {analysis.portionInfo.warning}
                        </p>
                        {analysis.portionInfo.suggestion && analysis.portionInfo.suggestion !== 'No suggestion' && (
                          <p className="text-sm text-yellow-700 mt-1">
                            {analysis.portionInfo.suggestion}
                          </p>
                        )}
                        {analysis.portionInfo.recommendedServing && (
                          <p className="text-sm text-yellow-700 mt-1">
                            Suggested serving: {analysis.portionInfo.recommendedServing} 
                            {analysis.portionInfo.recommendedCalories && (
                              <span> ({analysis.portionInfo.recommendedCalories} cal)</span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {analysis.components && analysis.components.length > 1 && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-900 mb-2 font-medium">On this plate:</p>
                    <ul className="divide-y divide-gray-100 rounded bg-amber-50/60">
                      {analysis.components.map((component, index) => (
                        <li key={`${component.name}-${index}`} className="flex items-center justify-between gap-3 px-3 py-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{component.name}</p>
                            <p className="text-xs text-gray-600 truncate">{component.measurement}</p>
                          </div>
                          <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">{component.estimatedCalories} cal</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {editingIndex === index ? (
                  <EditNutritionForm
                    analysis={analysis}
                    onSave={(next) => {
                      updateAnalysis(index, next);
                      setEditingIndex(null);
                    }}
                    onCancel={() => setEditingIndex(null)}
                  />
                ) : (() => {
                  const portion = portionValues(analysis);
                  const grams = (value: number) => Math.round(value);
                  return (
                    <div className="mb-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="text-xs text-gray-900 font-medium">Nutrition for this portion:</p>
                        <button
                          type="button"
                          onClick={() => setEditingIndex(index)}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#1f4aa6] hover:bg-amber-100"
                          data-testid="button-edit-result"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      </div>
                      {analysis.original && (
                        <p className="mb-2 text-xs text-gray-700" data-testid="text-result-edited">
                          You corrected this result (calculated: {analysis.original.estimatedCalories} cal).{' '}
                          <button
                            type="button"
                            onClick={() => updateAnalysis(index, { ...analysis.original!, mealType: analysis.mealType })}
                            className="inline bg-transparent p-0 text-xs font-semibold text-[#1f4aa6] underline-offset-2 hover:underline"
                            data-testid="button-undo-edit"
                          >
                            Undo
                          </button>
                        </p>
                      )}
                      <div className="grid grid-cols-4 gap-2">
                        <div className="text-center p-2 bg-amber-50/60 rounded">
                          <Beef className="w-4 h-4 mx-auto text-red-500 mb-1" />
                          <p className="text-xs text-gray-600">Protein</p>
                          <p className="font-bold text-gray-900">{grams(portion.protein)}g</p>
                        </div>
                        <div className="text-center p-2 bg-amber-50/60 rounded">
                          <Wheat className="w-4 h-4 mx-auto text-[#faed39] mb-1" />
                          <p className="text-xs text-gray-600">Carbs</p>
                          <p className="font-bold text-gray-900">{grams(portion.carbs)}g</p>
                        </div>
                        <div className="text-center p-2 bg-amber-50/60 rounded">
                          <Droplets className="w-4 h-4 mx-auto text-[#1f4aa6] mb-1" />
                          <p className="text-xs text-gray-600">Fat</p>
                          <p className="font-bold text-gray-900">{grams(portion.fat)}g</p>
                        </div>
                        <div className="text-center p-2 bg-amber-50/60 rounded" data-testid="calculator-fiber">
                          <Leaf className="w-4 h-4 mx-auto text-green-700 mb-1" />
                          <p className="text-xs text-gray-600">Fibre</p>
                          <p className="font-bold text-gray-900">{grams(portion.fiber)}g</p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {analysis.note && (
                  <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded">
                    <div className="flex items-start gap-2">
                      <Info className="w-4 h-4 text-blue-600 mt-0.5" />
                      <p className="text-sm text-blue-700">{analysis.note}</p>
                    </div>
                  </div>
                )}

                <div className="mb-3" data-testid="meal-type-picker">
                  <p className="mb-1.5 text-xs font-medium text-gray-900">Log as</p>
                  <div className="grid grid-cols-4 gap-1 rounded-md bg-amber-200/70 p-0.5" role="group" aria-label="Meal">
                    {MEAL_SLOTS.map(({ value, label }) => {
                      const selected = (analysis.mealType ?? getMealTypeByTime()) === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => updateAnalysis(index, { ...analysis, mealType: value })}
                          className={`rounded-md px-1 py-1.5 text-xs font-semibold ${selected ? 'bg-orange-700 on-color' : 'bg-amber-100 text-gray-800'}`}
                          aria-pressed={selected}
                          data-testid={`button-meal-${value}`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  {onAddToMeal && (
                    <Button
                      onClick={() => onAddToMeal(analysis)}
                      className="on-color w-full bg-green-700 hover:bg-green-800 shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Add to Current Meal
                    </Button>
                  )}
                  <Button
                    onClick={() => logToWeeklyTracker(analysis)}
                    className="on-color w-full bg-gradient-to-r from-purple-700 to-blue-700 hover:from-purple-800 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02]"
                  >
                    <Calendar className="w-5 h-5 mr-2" />
                    Log to Weekly Tracker
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <FastFoodMenu />
    </div>
  );
}

export default CalorieCalculator;