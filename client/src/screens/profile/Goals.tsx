import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useGoals, type Goals } from '@/app/data';
import { useSnack } from '@/app/snack';
import { Panel } from '@/app/ui';
import { Button } from '@/components/ui/button';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { errorText, Field } from './fields';

const FIELDS: Array<{ key: keyof Goals; column: string; label: string; unit: string; min: number; max: number }> = [
  { key: 'calories', column: 'dailyCalorieGoal', label: 'Calories', unit: 'cal', min: 1000, max: 5000 },
  { key: 'protein', column: 'dailyProteinGoal', label: 'Protein', unit: 'g', min: 10, max: 500 },
  { key: 'carbs', column: 'dailyCarbGoal', label: 'Carbs', unit: 'g', min: 10, max: 800 },
  { key: 'fat', column: 'dailyFatGoal', label: 'Fat', unit: 'g', min: 10, max: 300 },
];

export function GoalsSection() {
  const goals = useGoals();
  const snack = useSnack();
  const [typed, setTyped] = useState<Partial<Record<keyof Goals, string>>>({});
  const [saving, setSaving] = useState(false);
  const value = (key: keyof Goals) => typed[key] ?? String(goals[key]);
  const number = (key: keyof Goals) => Math.round(Number(value(key)));
  const wrong = FIELDS.find(({ key, min, max }) => !(number(key) >= min && number(key) <= max));
  const changed = FIELDS.some(({ key }) => number(key) !== goals[key]);
  const fromMacros = number('protein') * 4 + number('carbs') * 4 + number('fat') * 9;

  const save = async () => {
    setSaving(true);
    const body = Object.fromEntries(FIELDS.map(({ key, column }) => [column, number(key)]));
    try {
      await apiRequest('PUT', '/api/user/goals', body);
      queryClient.setQueryData(['/api/auth/user'], (user: any) => (user ? { ...user, ...body } : user));
      setTyped({});
      snack('Goals saved.');
    } catch (error) {
      snack(errorText(error, "Your goals couldn't be saved. Try again."), { tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!wrong && changed && !saving) void save();
      }}
    >
      <Panel className="space-y-4 p-4" data-testid="profile-goals">
        <p className="text-[15px] text-soft">Goals for one day. Your weekly view uses seven times these.</p>
        <div className="grid grid-cols-2 gap-3 wide:grid-cols-4">
          {FIELDS.map(({ key, label, unit }) => (
            <Field
              key={key}
              label={label}
              unit={unit}
              inputMode="numeric"
              value={value(key)}
              onChange={(event) => setTyped({ ...typed, [key]: event.target.value.replace(/\D/g, '') })}
              data-testid={`input-goal-${key}`}
            />
          ))}
        </div>
        <p className={`text-sm ${wrong ? 'text-danger' : 'text-soft'}`} role={wrong ? 'alert' : undefined}>
          {wrong
            ? `${wrong.label} should be between ${wrong.min.toLocaleString('en-US')} and ${wrong.max.toLocaleString('en-US')} ${wrong.unit}.`
            : `These protein, carb and fat goals add up to about ${fromMacros.toLocaleString('en-US')} cal.`}
        </p>
        <Button type="submit" disabled={!!wrong || !changed || saving} className="h-12 w-full text-base font-semibold" data-testid="button-save-goals">
          {saving && <Loader2 className="animate-spin" />} Save goals
        </Button>
      </Panel>
    </form>
  );
}
