import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import {
  changeWaterContainers,
  clampWaterGlasses,
  readLocalWaterContainers,
  readLocalWaterGlasses,
  reconcileWaterContainers,
  writeLocalWaterContainers,
  writeLocalWaterGlasses,
} from '@/components/WaterCard';
import type { Food, Nutrients, Slot } from '@/features/food/food';
import { mealInput } from '@/features/food/food';
import { APP_DATA_REFRESH_EVENT, refreshAppData } from '@/lib/appRefresh';
import { ACTIVE_FAST_QUERY_KEY, fetchActiveFast } from '@/lib/fastingApi';
import { deleteLoggedMeal, listLoggedMeals, logMeal, updateLoggedMeal, type LoggedMeal } from '@/lib/mealsApi';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { getLocalDateKey } from '@/utils/dateUtils';

/** Today's date key. Changes at local midnight, or when the app is reopened on a new day. */
export function useToday(): string {
  const [today, setToday] = useState(getLocalDateKey);
  useEffect(() => {
    const check = () => setToday(getLocalDateKey());
    const interval = window.setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  useEffect(() => {
    void refreshAppData();
  }, [today]);
  return today;
}

export type Goals = { calories: number; protein: number; carbs: number; fat: number };

export function useGoals(): Goals {
  const { user } = useAuth();
  const u = user as any;
  return {
    calories: Number(u?.dailyCalorieGoal) || 2000,
    protein: Number(u?.dailyProteinGoal) || 150,
    carbs: Number(u?.dailyCarbGoal) || 200,
    fat: Number(u?.dailyFatGoal) || 70,
  };
}

/*
 * Meals. The key starts with '/api/meals/logged' so existing invalidations of that key reach it,
 * and the extra part keeps these mapped rows apart from the raw rows other screens cache there.
 */
const MEALS_KEY = ['/api/meals/logged', 'mapped'] as const;
const NO_MEALS: LoggedMeal[] = [];

export function useMeals() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: MEALS_KEY,
    queryFn: listLoggedMeals,
    enabled: !!user,
    retry: 1,
  });
  useEffect(() => {
    const reload = () => void queryClient.invalidateQueries({ queryKey: MEALS_KEY });
    window.addEventListener('reload-meal-data', reload);
    return () => window.removeEventListener('reload-meal-data', reload);
  }, []);
  return {
    meals: (user && query.data) || NO_MEALS,
    isLoading: !!user && query.isPending,
    // A failed refresh keeps the meals already on screen.
    failed: query.isError && !query.data,
    retry: query.refetch,
  };
}

const changeCachedMeals = async (change: (meals: LoggedMeal[]) => LoggedMeal[]) => {
  // A refresh already on its way would bring the old list back.
  await queryClient.cancelQueries({ queryKey: MEALS_KEY });
  queryClient.setQueryData<LoggedMeal[]>(MEALS_KEY, (meals) => (meals ? change(meals) : meals));
};

export async function addMeal(name: string, values: Nutrients, slot: Slot, date: string): Promise<LoggedMeal> {
  const { newAchievements, ...meal } = await logMeal(mealInput(name, values, slot, date));
  await changeCachedMeals((meals) => [meal, ...meals.filter((other) => other.id !== meal.id)]);
  void queryClient.invalidateQueries({ queryKey: MEALS_KEY });
  for (const achievement of newAchievements ?? []) {
    window.dispatchEvent(new CustomEvent('achievement-unlocked', {
      detail: {
        type: 'milestone',
        title: achievement.title,
        message: achievement.description || achievement.title,
        icon: achievement.iconName || 'trophy',
      },
    }));
  }
  return meal;
}

export async function saveMeal(
  meal: LoggedMeal,
  changes: { name: string; values: Nutrients; slot: Slot; date: string },
): Promise<void> {
  const saved = await updateLoggedMeal(meal.id, mealInput(changes.name, changes.values, changes.slot, changes.date));
  await changeCachedMeals((meals) => meals.map((other) => (other.id === saved.id ? saved : other)));
  void queryClient.invalidateQueries({ queryKey: MEALS_KEY });
}

export async function removeMeal(id: number): Promise<void> {
  await changeCachedMeals((meals) => meals.filter((meal) => meal.id !== id));
  try {
    await deleteLoggedMeal(id);
  } finally {
    // Puts the meal back if the server refused.
    void queryClient.invalidateQueries({ queryKey: MEALS_KEY });
  }
}

export type DayTotals = Nutrients;

export function sumMeals(meals: LoggedMeal[]): DayTotals {
  const total = {
    calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0,
    iron: 0, calcium: 0, zinc: 0, magnesium: 0, vitaminC: 0, vitaminD: 0, vitaminB12: 0, folate: 0,
  };
  for (const meal of meals) {
    for (const key of Object.keys(total) as Array<keyof typeof total>) total[key] += meal[key] || 0;
  }
  return total;
}

export type AddableFood = Pick<Food, 'name' | 'portion' | 'nutrients' | 'quantity'>;

/*
 * Water. Counted in 8 oz glasses and kept on the device first, so taps feel instant and work offline.
 */
const RECENT_WRITE_MS = 8000;

export function useWater(today: string, onSaveFailed: () => void) {
  const { user } = useAuth();
  const userId = user?.id;
  const [glasses, setGlasses] = useState(readLocalWaterGlasses);
  const pendingSaves = useRef(0);
  const lastWriteAt = useRef(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const load = useCallback(async () => {
    setGlasses(readLocalWaterGlasses());
    if (!userId) return;
    const day = getLocalDateKey();
    try {
      const response = await apiRequest('GET', `/api/users/${userId}/daily-stats?date=${day}`);
      const stats = await response.json();
      // The server is behind while a tap is still being saved, and `day` may have ended meanwhile.
      if (pendingSaves.current > 0 || Date.now() - lastWriteAt.current < RECENT_WRITE_MS || getLocalDateKey() !== day) return;
      const saved = clampWaterGlasses(stats.waterGlasses || 0);
      writeLocalWaterGlasses(saved);
      if (stats.waterContainers) {
        writeLocalWaterContainers(reconcileWaterContainers(stats.waterContainers, saved), day);
      }
      setGlasses(saved);
    } catch (error) {
      console.warn('Could not refresh water; keeping the count on this device:', error);
    }
  }, [userId]);

  useEffect(() => {
    void load();
    const refresh = () => void load();
    window.addEventListener(APP_DATA_REFRESH_EVENT, refresh);
    return () => window.removeEventListener(APP_DATA_REFRESH_EVENT, refresh);
  }, [load, today]);

  const change = useCallback((delta: number, containerOz: number) => {
    const day = getLocalDateKey();
    const before = readLocalWaterGlasses();
    const after = clampWaterGlasses(before + delta);
    if (after === before) return;
    const containers = changeWaterContainers(
      reconcileWaterContainers(readLocalWaterContainers(day), before), before, after, containerOz,
    );
    lastWriteAt.current = Date.now();
    writeLocalWaterGlasses(after);
    writeLocalWaterContainers(containers, day);
    setGlasses(after);
    if (!userId) return;

    // One save at a time, so a slow earlier request can't overwrite a newer count.
    pendingSaves.current += 1;
    saveQueue.current = saveQueue.current.then(async () => {
      try {
        await apiRequest('POST', '/api/daily-stats', { waterGlasses: after, containers, date: day });
      } catch (error) {
        console.error('Failed to save water intake:', error);
        onSaveFailed();
      } finally {
        pendingSaves.current -= 1;
      }
    });
  }, [userId, onSaveFailed]);

  return { glasses, change };
}

/* Fasting: the running fast, shared between the account and this device. */
const SESSION_KEY = 'bytewise_fasting_session';
const ACTIVE_KEY = 'bytewise_fasting_active';
const PLAN_NAMES: Record<string, string> = {
  '14-10': '14:10', '16-8': '16:8', '18-6': '18:6', '20-4': '20:4', '24-0': '24 hour',
};

export type RunningFast = { planName: string; startTime: number; targetDuration: number };

function readLocalFast(): RunningFast | null {
  try {
    if (localStorage.getItem(ACTIVE_KEY) !== 'true') return null;
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    const startTime = new Date(session?.startTime).getTime();
    const targetDuration = Number(session?.targetDuration);
    if (!Number.isFinite(startTime) || !(targetDuration > 0)) return null;
    if (startTime + targetDuration <= Date.now()) return null;
    return { planName: PLAN_NAMES[session.planId] ?? 'Custom', startTime, targetDuration };
  } catch {
    return null;
  }
}

export function useRunningFast(): RunningFast | null {
  const { user } = useAuth();
  const [fast, setFast] = useState(readLocalFast);
  const { data: serverFast, dataUpdatedAt } = useQuery({
    queryKey: ACTIVE_FAST_QUERY_KEY,
    queryFn: fetchActiveFast,
    enabled: !!user,
    retry: false,
    staleTime: 10_000,
  });

  useEffect(() => {
    // Copy a fast started on another device. "No active fast" never clears one that is running here.
    if (serverFast && new Date(serverFast.startTime).getTime() + serverFast.targetDuration > Date.now()) {
      let localId: string | undefined;
      try {
        localId = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')?.id;
      } catch {
        localId = undefined;
      }
      if (localId !== serverFast.id) {
        const { id, planId, startTime, targetDuration } = serverFast;
        localStorage.setItem(SESSION_KEY, JSON.stringify({ id, planId, startTime, targetDuration, status: 'active' }));
        localStorage.setItem(ACTIVE_KEY, 'true');
      }
    }
    setFast(readLocalFast());
  }, [serverFast, dataUpdatedAt]);

  useEffect(() => {
    const read = () => setFast(readLocalFast());
    const changed = () => {
      read();
      void queryClient.invalidateQueries({ queryKey: ACTIVE_FAST_QUERY_KEY });
    };
    const interval = window.setInterval(read, 30_000);
    window.addEventListener('fasting-status-changed', changed);
    window.addEventListener('fasting-completed', changed);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('fasting-status-changed', changed);
      window.removeEventListener('fasting-completed', changed);
    };
  }, []);

  return fast;
}

export function useDay(meals: LoggedMeal[], date: string) {
  return useMemo(() => {
    const dayMeals = meals
      .filter((meal) => meal.date === date)
      .sort((a, b) => (a.loggedAt ?? '').localeCompare(b.loggedAt ?? ''));
    return { meals: dayMeals, totals: sumMeals(dayMeals) };
  }, [meals, date]);
}
