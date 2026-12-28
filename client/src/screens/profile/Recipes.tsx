import { useState, type ChangeEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useSnack } from '@/app/snack';
import { FullSheet, Panel } from '@/app/ui';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { getLocalDateKey, getMealTypeByTime } from '@/utils/dateUtils';
import { errorText, Field } from './fields';

type Recipe = {
  id: number; name: string; description?: string | null; servings: number; instructions?: string | null;
  totalCalories?: string | null; totalProtein?: string | null; totalCarbs?: string | null; totalFat?: string | null;
};
const RECIPES_KEY = ['/api/recipes'];

export function RecipesSection() {
  const snack = useSnack();
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<Recipe | null>(null);
  const { data, isPending, isError } = useQuery<{ recipes: Recipe[] }>({ queryKey: RECIPES_KEY });
  const recipes = data?.recipes ?? [];

  const log = useMutation({
    mutationFn: (recipe: Recipe) =>
      apiRequest('POST', `/api/recipes/${recipe.id}/log`, { date: getLocalDateKey(), mealType: getMealTypeByTime(), servings: 1 }),
    onSuccess: (_result, recipe) => {
      window.dispatchEvent(new CustomEvent('reload-meal-data'));
      setOpen(null);
      snack(`Added one serving of ${recipe.name} to today.`);
    },
    onError: (error) => snack(errorText(error, "That recipe couldn't be added. Try again."), { tone: 'error' }),
  });

  return (
    <div className="space-y-4">
      <Button className="h-12 w-full text-base font-semibold" onClick={() => setAdding(true)} data-testid="button-new-recipe"><Plus /> New recipe</Button>
      {isPending ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-soft" aria-label="Loading" />
        : isError ? <p className="text-[15px] text-danger">Your recipes couldn't be loaded. Pull down to try again.</p>
        : recipes.length === 0 ? <p className="text-[15px] text-soft">Save a meal you make often and add it with one tap.</p>
        : (
          <Panel>
            <ul className="divide-y divide-line">
              {recipes.map((recipe) => (
                <li key={recipe.id} className="flex items-center">
                  <button type="button" className="min-w-0 flex-1 p-4 text-left" onClick={() => setOpen(recipe)} data-testid={`recipe-${recipe.id}`}>
                    <span className="block truncate text-base">{recipe.name}</span>
                    <span className="block text-sm text-soft">
                      {Math.round(Number(recipe.totalCalories || 0) / Math.max(1, recipe.servings))} cal a serving, makes {recipe.servings}
                    </span>
                  </button>
                  <Button variant="outline" className="mr-3" disabled={log.isPending} onClick={() => log.mutate(recipe)} aria-label={`Add one serving of ${recipe.name}`}>
                    <Plus /> Add
                  </Button>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      <FullSheet open={adding} onClose={() => setAdding(false)} title="New recipe" testId="recipe-form">
        <RecipeForm onSaved={() => setAdding(false)} />
      </FullSheet>
      <FullSheet open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''} testId="recipe-details">
        {open && <RecipeDetails recipe={open} adding={log.isPending} onAdd={() => log.mutate(open)} onDeleted={() => setOpen(null)} />}
      </FullSheet>
    </div>
  );
}

function RecipeDetails({ recipe, adding, onAdd, onDeleted }: { recipe: Recipe; adding: boolean; onAdd: () => void; onDeleted: () => void }) {
  const snack = useSnack();
  const [confirming, setConfirming] = useState(false);
  const each = (total?: string | null) => Math.round(Number(total || 0) / Math.max(1, recipe.servings));
  const remove = useMutation({
    mutationFn: () => apiRequest('DELETE', `/api/recipes/${recipe.id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: RECIPES_KEY });
      onDeleted();
      snack('Recipe deleted.');
    },
    onError: (error) => snack(errorText(error, "That recipe couldn't be deleted. Try again."), { tone: 'error' }),
  });

  return (
    <div className="flex-1 space-y-5 overflow-y-auto p-5">
      <p className="text-[15px] text-soft">
        One serving: {each(recipe.totalCalories)} cal, {each(recipe.totalProtein)} g protein, {each(recipe.totalCarbs)} g carbs, {each(recipe.totalFat)} g fat.
        Makes {recipe.servings}.
      </p>
      {recipe.description && <p className="whitespace-pre-line text-base">{recipe.description}</p>}
      {recipe.instructions && (
        <div>
          <h3 className="font-display text-lg font-semibold">Method</h3>
          <p className="whitespace-pre-line text-base">{recipe.instructions}</p>
        </div>
      )}
      <Button className="h-12 w-full text-base font-semibold" onClick={onAdd} disabled={adding}>Add one serving to today</Button>
      <Button variant="outline" className="h-12 w-full text-base text-danger" disabled={remove.isPending} data-testid="button-delete-recipe"
        onClick={() => (confirming ? remove.mutate() : setConfirming(true))}>
        <Trash2 /> {confirming ? 'Tap again to delete' : 'Delete recipe'}
      </Button>
    </div>
  );
}

const EMPTY = { name: '', description: '', servings: '1', calories: '', protein: '', carbs: '', fat: '', instructions: '' };

function RecipeForm({ onSaved }: { onSaved: () => void }) {
  const snack = useSnack();
  const [form, setForm] = useState(EMPTY);
  const servings = Math.max(1, Math.round(Number(form.servings)) || 1);
  const amount = (key: keyof typeof EMPTY) => Number(form[key]) || 0;
  const field = (key: keyof typeof EMPTY) => ({
    value: form[key],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: event.target.value }),
  });
  const save = useMutation({
    mutationFn: () =>
      apiRequest('POST', '/api/recipes', {
        name: form.name.trim(), description: form.description.trim(), instructions: form.instructions.trim(), servings,
        totalCalories: amount('calories'), totalProtein: amount('protein'), totalCarbs: amount('carbs'), totalFat: amount('fat'),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: RECIPES_KEY });
      onSaved();
      snack('Recipe saved.');
    },
    onError: (error) => snack(errorText(error, "Your recipe couldn't be saved. Try again."), { tone: 'error' }),
  });

  return (
    <form className="flex-1 space-y-4 overflow-y-auto p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (form.name.trim() && !save.isPending) save.mutate();
      }}>
      <Field label="Name" {...field('name')} data-testid="input-recipe-name" />
      <Field label="How many servings it makes" inputMode="numeric" {...field('servings')} />
      <fieldset>
        <legend className="pb-2 text-[15px]">Totals for the whole recipe</legend>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Calories" unit="cal" inputMode="decimal" {...field('calories')} data-testid="input-recipe-calories" />
          <Field label="Protein" unit="g" inputMode="decimal" {...field('protein')} />
          <Field label="Carbs" unit="g" inputMode="decimal" {...field('carbs')} />
          <Field label="Fat" unit="g" inputMode="decimal" {...field('fat')} />
        </div>
      </fieldset>
      {servings > 1 && amount('calories') > 0 && <p className="text-[15px] text-soft">{Math.round(amount('calories') / servings)} cal a serving.</p>}
      <label className="block text-sm font-medium text-soft">Ingredients or notes<Textarea className="mt-1" {...field('description')} /></label>
      <label className="block text-sm font-medium text-soft">Method<Textarea className="mt-1" {...field('instructions')} /></label>
      <Button type="submit" disabled={!form.name.trim() || save.isPending} className="h-12 w-full text-base font-semibold" data-testid="button-save-recipe">
        {save.isPending && <Loader2 className="animate-spin" />} Save recipe
      </Button>
    </form>
  );
}
