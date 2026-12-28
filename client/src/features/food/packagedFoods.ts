import { authFetch } from '@/lib/queryClient';
import type { FoodQuality } from '@shared/foodQuality';
import type { NutrientKey } from './food';

type LabelNutrients = Partial<Record<NutrientKey, number>> & { calories: number; sodium?: number };

export type PackagedFood = {
  id: string;
  barcode: string | null;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  serving: { grams: number | null; label: string };
  per100g: LabelNutrients | null;
  perServing: LabelNutrients | null;
  source: 'usda' | 'openfoodfacts';
  ingredients?: string | null;
  quality?: FoodQuality | null;
};

async function readJson(url: string, fallback: string, signal?: AbortSignal) {
  const response = await authFetch(url, { signal });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new Error(body?.message || fallback);
  return body;
}

export async function lookUpBarcode(code: string): Promise<PackagedFood> {
  return (await readJson(`/api/foods/barcode/${encodeURIComponent(code)}`, 'Barcode lookup failed. Please try again.')).product;
}

export async function searchPackagedFoods(query: string, signal?: AbortSignal): Promise<PackagedFood[]> {
  const body = await readJson(`/api/foods/packaged/search?q=${encodeURIComponent(query)}`, 'Search failed.', signal);
  return body.results || [];
}
