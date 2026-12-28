import { Trash2 } from 'lucide-react';
import { addMeal, removeMeal, saveMeal } from '@/app/data';
import { useSnack } from '@/app/snack';
import { FullSheet } from '@/app/ui';
import { FoodDetail } from '@/features/food/FoodDetail';
import { foodFromMeal, nutrients, slotOf } from '@/features/food/food';
import type { LoggedMeal } from '@/lib/mealsApi';

/** Change or delete a meal that is already logged. */
export function EditMealSheet({ meal, today, onClose }: { meal: LoggedMeal | null; today: string; onClose: () => void }) {
  const snack = useSnack();

  const remove = async (target: LoggedMeal) => {
    onClose();
    try {
      await removeMeal(target.id);
      snack(`Deleted ${foodFromMeal(target).name}`, {
        action: {
          label: 'Undo',
          run: () =>
            void addMeal(target.name, nutrients(target), slotOf(target.mealType), target.date).catch(() =>
              snack("That meal couldn't be put back.", { tone: 'error' })),
        },
      });
    } catch {
      snack("That meal couldn't be deleted. Please try again.", { tone: 'error' });
    }
  };

  return (
    <FullSheet open={!!meal} onClose={onClose} title="Edit meal" testId="edit-meal">
      {meal && (
        <FoodDetail
          key={meal.id}
          food={foodFromMeal(meal)}
          slot={slotOf(meal.mealType)}
          date={meal.date}
          dateField={{ max: today }}
          submitLabel={() => 'Save changes'}
          onSubmit={async (entry) => {
            try {
              await saveMeal(meal, entry);
              onClose();
              snack('Changes saved');
            } catch {
              snack("Your changes couldn't be saved. Please try again.", { tone: 'error' });
            }
          }}
          after={
            <button
              type="button"
              onClick={() => void remove(meal)}
              className="flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-danger"
              data-testid="button-delete-meal"
            >
              <Trash2 className="h-5 w-5" /> Delete meal
            </button>
          }
        />
      )}
    </FullSheet>
  );
}
