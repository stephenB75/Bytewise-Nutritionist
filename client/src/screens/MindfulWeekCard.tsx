import { useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { Panel } from '@/app/ui';
import { SourceLinks } from '@/components/FoodQualityTags';
import { splitMealName } from '@/features/food/food';
import type { LoggedMeal } from '@/lib/mealsApi';
import { qualityFromName, UPF_EVIDENCE, WATCH_ITEMS, watchedIn, type WatchId } from '@/utils/foodWatch';

function review(meals: LoggedMeal[]) {
  const upf: string[] = [];
  const watched: Record<WatchId, string[]> = { 'processed-meat': [], 'red-meat': [], alcohol: [] };
  for (const meal of meals) {
    const quality = qualityFromName(meal.name);
    const { name } = splitMealName(meal.name);
    if (quality.nova === 4) upf.push(name);
    for (const item of watchedIn(quality)) watched[item.id].push(name);
  }
  return { upf, watched, share: meals.length ? Math.round((upf.length / meals.length) * 100) : 0 };
}

const times = (count: number) => (count === 0 ? 'None' : count === 1 ? 'Once' : `${count} times`);

function comparison(share: number, before: number): string {
  const change = share - before;
  if (Math.abs(change) < 5) return `About the same as the week before (${before}%).`;
  return `${change < 0 ? 'Down' : 'Up'} from ${before}% the week before.`;
}

/** Ultra-processed foods and foods with a cancer link in one week, with the evidence one tap away. */
export function MindfulWeekCard({ meals, previous }: { meals: LoggedMeal[]; previous: LoggedMeal[] }) {
  const week = useMemo(() => review(meals), [meals]);
  const before = useMemo(() => review(previous), [previous]);
  if (meals.length === 0) return null;

  return (
    <Panel className="p-4" data-testid="mindful-week-card">
      <h2 className="font-display text-lg font-semibold">Eating mindfully</h2>

      <Line title="Likely ultra-processed" value={`${week.upf.length} of ${meals.length} foods`} foods={week.upf} testId="week-upf">
        <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-ink/10" aria-hidden>
          <span className="block h-full rounded-full bg-ink" style={{ width: `${week.share}%` }} />
        </span>
        {previous.length > 0 && <span className="mt-1.5 block text-sm text-soft">{comparison(week.share, before.share)}</span>}
      </Line>

      <h3 className="mt-4 border-t border-line pt-4 text-base font-semibold">Foods with a cancer link</h3>
      <p className="text-sm text-soft">One serving isn’t a cause for worry. What adds up is how much and how often, over years.</p>
      {WATCH_ITEMS.map((item) => (
        <Line key={item.id} title={item.label} value={times(week.watched[item.id].length)} foods={week.watched[item.id]} testId={`week-${item.id}`}>
          <span className="block text-sm text-soft">{item.guide}. {item.evidence}.</span>
        </Line>
      ))}

      <details className="group mt-2 border-t border-line pt-1">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-[15px] font-medium underline underline-offset-4 [&::-webkit-details-marker]:hidden" data-testid="button-week-evidence">
          How sure is this?
          <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="space-y-3 pt-1 text-[15px] leading-relaxed">
          <p>These counts are estimated from the names of the foods you logged, so some will be missed or wrong.</p>
          <p>{UPF_EVIDENCE}</p>
          <p>“Strong evidence” means experts agree a food can cause cancer. It describes how sure the science is, not how big the risk is. “Probable link” means some evidence in people, but not enough to be certain.</p>
          <SourceLinks />
        </div>
      </details>
    </Panel>
  );
}

/** A count that opens to show which foods it came from. */
function Line({ title, value, foods, testId, children }: {
  title: string;
  value: string;
  foods: string[];
  testId: string;
  children: React.ReactNode;
}) {
  const counted = Array.from(foods.reduce((map, name) => map.set(name, (map.get(name) ?? 0) + 1), new Map<string, number>()));
  const summary = (
    <span className="block w-full">
      <span className="flex items-center justify-between gap-3 text-base">
        <span className="font-medium">{title}</span>
        <span className="flex items-center gap-1.5 tabular-nums">
          {value}
          {foods.length > 0 && <ChevronDown className="h-4 w-4 text-soft transition-transform group-open/line:rotate-180" aria-hidden />}
        </span>
      </span>
      {children}
    </span>
  );
  if (foods.length === 0) return <div className="mt-3" data-testid={testId}>{summary}</div>;
  return (
    <details className="group/line mt-3" data-testid={testId}>
      <summary className="min-h-[44px] cursor-pointer list-none [&::-webkit-details-marker]:hidden">{summary}</summary>
      <ul className="mt-2 rounded-xl bg-page px-3 py-2 text-[15px]">
        {counted.map(([name, count]) => (
          <li key={name} className="flex justify-between gap-3 py-0.5">
            <span className="min-w-0 truncate">{name}</span>
            {count > 1 && <span className="shrink-0 text-soft">{count}×</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}
