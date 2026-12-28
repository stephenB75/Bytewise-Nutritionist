import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Camera, ChevronLeft, Loader2, PenLine, Plus, ScanBarcode, Search, Store, X } from 'lucide-react';
import { addMeal, removeMeal } from '@/app/data';
import { useSnack } from '@/app/snack';
import { Choices, FullSheet, Panel } from '@/app/ui';
import { dayName } from '@/screens/Today';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BarcodeCamera } from '@/features/food/BarcodeCamera';
import { FoodDetail, type FoodEntry } from '@/features/food/FoodDetail';
import {
  foodFromAnalysis, foodFromMenuItem, foodFromPackaged, mealName, nutrients, pastFoods, SLOT_LABEL, SLOTS,
  type Food, type Slot,
} from '@/features/food/food';
import { lookUpBarcode, searchPackagedFoods } from '@/features/food/packagedFoods';
import { foodsFromPhoto } from '@/features/food/photo';
import { useAiPermission } from '@/components/AiPermission';
import { FoodMarkers } from '@/components/FoodQualityTags';
import { qualityFromName } from '@/utils/foodWatch';
import { calculateFood, type LoggedMeal } from '@/lib/mealsApi';

const Restaurants = lazy(() => import('@/features/food/Restaurants').then((module) => ({ default: module.Restaurants })));
const SLOT_OPTIONS = SLOTS.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));
const PORTIONS = ['1 serving', '1 cup', '100 g', '1 piece', '1 slice'];

type View =
  | { kind: 'search' }
  | { kind: 'restaurants'; place: string | null }
  | { kind: 'photo'; foods: Food[] }
  | { kind: 'lookup'; query: string }
  | { kind: 'food'; food: Food; back: View }
  | { kind: 'manual' };

const TITLES: Record<View['kind'], string> = {
  search: 'Add food',
  restaurants: 'Restaurants',
  photo: 'In your photo',
  lookup: 'Look up food',
  food: 'Add food',
  manual: 'Enter it yourself',
};

type Props = {
  open: boolean;
  onClose: () => void;
  slot: Slot;
  date: string;
  today: string;
  meals: LoggedMeal[];
  signedIn: boolean;
  onNeedAccount: () => void;
};

export function AddFoodSheet(props: Props) {
  const [view, setView] = useState<View>({ kind: 'search' });
  useEffect(() => {
    if (props.open) setView({ kind: 'search' });
  }, [props.open]);

  const back: View = view.kind === 'food' ? view.back
    : view.kind === 'restaurants' && view.place ? { kind: 'restaurants', place: null }
    : { kind: 'search' };
  const title = view.kind === 'restaurants' && view.place ? view.place : props.date === props.today || view.kind !== 'search'
    ? TITLES[view.kind]
    : `Add food, ${dayName(props.date, props.today)}`;

  return (
    <FullSheet
      open={props.open}
      onClose={props.onClose}
      title={title}
      testId="add-food"
      left={
        view.kind !== 'search' && (
          <button type="button" onClick={() => setView(back)} className="flex h-11 w-11 items-center justify-center" aria-label="Back" data-testid="button-back">
            <ChevronLeft className="h-6 w-6" />
          </button>
        )
      }
    >
      <AddFood {...props} view={view} setView={setView} />
    </FullSheet>
  );
}

function AddFood({
  slot: initialSlot, date, meals, signedIn, onNeedAccount, view, setView,
}: Props & { view: View; setView: (view: View) => void }) {
  const snack = useSnack();
  const [slot, setSlot] = useState(initialSlot);
  const [query, setQuery] = useState('');
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const { withPermission, permissionSheet } = useAiPermission();
  // A slow scan or photo must not take over once the person has moved on.
  const latestTask = useRef(0);

  const save = async (entry: FoodEntry, shownName: string): Promise<boolean> => {
    if (!signedIn) {
      onNeedAccount();
      return false;
    }
    try {
      const meal = await addMeal(entry.name, entry.values, entry.slot, entry.date);
      snack(`Added ${shownName}, ${Math.round(entry.values.calories)} cal`, {
        action: {
          label: 'Undo',
          run: () => void removeMeal(meal.id).catch(() => snack("That couldn't be undone. Please try again.", { tone: 'error' })),
        },
      });
      return true;
    } catch {
      snack("That food couldn't be saved. Check your connection and try again.", { tone: 'error' });
      return false;
    }
  };

  const quickAdd = async (food: Food) => {
    if (saving) return;
    setSaving(food.id);
    const quantity = food.quantity ?? 1;
    await save(
      { name: mealName(food.name, food.portion, quantity), values: nutrients(food.nutrients, quantity), slot, date },
      food.name,
    );
    setSaving(null);
  };

  const run = async (message: string, task: () => Promise<View>) => {
    const id = ++latestTask.current;
    setBusy(message);
    setProblem(null);
    try {
      const next = await task();
      if (id === latestTask.current) setView(next);
    } catch (error) {
      if (id === latestTask.current) setProblem(error instanceof Error ? error.message : 'That didn’t work. Please try again.');
    } finally {
      if (id === latestTask.current) setBusy(null);
    }
  };

  const onBarcode = useRef((code: string) => {
    setScanning(false);
    void run('Finding that product…', async () => {
      const food = foodFromPackaged(await lookUpBarcode(code));
      if (!food) throw new Error('That product has no nutrition facts listed yet. Search for it by name instead.');
      return { kind: 'food', food, back: { kind: 'search' } };
    });
  }).current;

  const openFood = (food: Food) => {
    latestTask.current += 1;
    setBusy(null);
    setView({ kind: 'food', food, back: view });
  };

  if (view.kind === 'manual') {
    return (
      <ManualFood
        slot={slot}
        onSave={async (values, name, chosen) => {
          if (await save({ name, values, slot: chosen, date }, name)) {
            setSlot(chosen);
            setView({ kind: 'search' });
          }
        }}
      />
    );
  }

  if (view.kind === 'food') {
    return (
      <FoodDetail
        key={view.food.id}
        food={view.food}
        slot={slot}
        date={date}
        submitLabel={(calories, chosen) => `Add ${calories} cal to ${SLOT_LABEL[chosen].toLowerCase()}`}
        onSubmit={async (entry) => {
          if (await save(entry, view.food.name)) {
            setSlot(entry.slot);
            setQuery('');
            setView(view.back);
          }
        }}
      />
    );
  }

  if (view.kind === 'lookup') {
    return (
      <LookUpFood
        query={view.query}
        slot={slot}
        date={date}
        onSave={async (entry) => {
          if (await save(entry, entry.name)) {
            setSlot(entry.slot);
            setQuery('');
            setView({ kind: 'search' });
          }
        }}
      />
    );
  }

  if (view.kind === 'restaurants') {
    return (
      <div className="flex-1 overflow-y-auto p-4">
        <Suspense fallback={<Waiting text="Opening menus…" />}>
          <Restaurants
            key={view.place}
            place={view.place}
            onPlace={(place) => setView({ kind: 'restaurants', place })}
            onPick={(item) => openFood(foodFromMenuItem(item))}
          />
        </Suspense>
      </div>
    );
  }

  if (view.kind === 'photo') {
    return (
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <p className="text-[15px] text-soft">
          {view.foods.length
            ? 'Amounts are estimates. Tap a food to check it, or + to add it as it is.'
            : 'No food was found in that photo. Try a closer picture, or search instead.'}
        </p>
        <FoodList foods={view.foods} saving={saving} onOpen={openFood} onAdd={quickAdd} />
      </div>
    );
  }

  return (
    <>
      <div className="shrink-0 space-y-3 px-4 pb-3 pt-1">
        <Choices label="Meal" value={slot} options={SLOT_OPTIONS} onChange={setSlot} />
        <form
          role="search"
          className="relative"
          onSubmit={(event) => {
            event.preventDefault();
            if (query.trim().length >= 2) setView({ kind: 'lookup', query: query.trim() });
          }}
        >
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-soft" aria-hidden />
          <Input
            autoFocus
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search food"
            placeholder="Search, or describe your meal"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-[52px] rounded-xl pl-12 pr-12"
            data-testid="input-food-search"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center" aria-label="Clear search">
              <X className="h-5 w-5" />
            </button>
          )}
        </form>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 pb-24">
        {busy && <Waiting text={busy} />}
        {problem && (
          <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-[15px] text-danger">
            {problem}
          </p>
        )}
        {query.trim().length < 2 ? (
          <>
            <div className="grid grid-cols-4 gap-2">
              <Shortcut icon={ScanBarcode} label="Barcode" onClick={() => setScanning(true)} testId="button-scan-barcode" />
              <Shortcut
                icon={Camera}
                label="Photo"
                onClick={() => (signedIn ? withPermission(() => photoInput.current?.click()) : onNeedAccount())}
                testId="button-photo"
              />
              <Shortcut icon={Store} label="Restaurants" onClick={() => setView({ kind: 'restaurants', place: null })} testId="button-restaurants" />
              <Shortcut icon={PenLine} label="Enter it" onClick={() => setView({ kind: 'manual' })} testId="button-manual" />
            </div>
            <p className="!mt-2 text-xs text-soft">Photos go to Google Gemini to find the food in them. Bytewise doesn't keep them.</p>
            <input
              ref={photoInput}
              type="file"
              accept="image/*"
              className="hidden"
              data-testid="input-photo"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void run('Looking at your photo…', async () => ({ kind: 'photo', foods: await foodsFromPhoto(file) }));
              }}
            />
            <PastFoods meals={meals} slot={slot} saving={saving} onOpen={openFood} onAdd={quickAdd} />
          </>
        ) : (
          <SearchResults
            query={query.trim()}
            meals={meals}
            slot={slot}
            saving={saving}
            onOpen={openFood}
            onAdd={quickAdd}
            onLookUp={() => setView({ kind: 'lookup', query: query.trim() })}
          />
        )}
      </div>
      {permissionSheet}
      {scanning && <BarcodeCamera onDetected={onBarcode} onClose={() => setScanning(false)} />}
    </>
  );
}

function Waiting({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-2 py-2 text-[15px] text-soft" role="status">
      <Loader2 className="h-5 w-5 animate-spin" /> {text}
    </p>
  );
}

function Shortcut({ icon: Icon, label, onClick, testId }: { icon: typeof Search; label: string; onClick: () => void; testId: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border border-line bg-surface text-[13px] font-medium active:bg-ink/5"
    >
      <Icon className="h-6 w-6" aria-hidden />
      {label}
    </button>
  );
}

type ListProps = { saving: string | null; onOpen: (food: Food) => void; onAdd: (food: Food) => void };

function FoodList({ foods, title, saving, onOpen, onAdd }: ListProps & { foods: Food[]; title?: string }) {
  if (foods.length === 0) return null;
  return (
    <div>
      {title && <h2 className="mb-1.5 px-1 text-sm font-semibold text-soft">{title}</h2>}
      <Panel>
        <ul className="divide-y divide-line">
          {foods.map((food) => {
            const quantity = food.quantity ?? 1;
            const amount = quantity === 1 ? food.portion : `${quantity} × ${food.portion || 'serving'}`;
            return (
              <li key={food.id} className="flex items-center">
                <button type="button" onClick={() => onOpen(food)} className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3 py-2 pl-4 text-left" data-testid="food-result">
                  {food.imageUrl && <img src={food.imageUrl} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg object-contain" />}
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-base leading-snug">{food.name}</span>
                    <span className="block truncate text-sm text-soft">
                      {[`${Math.round(food.nutrients.calories * quantity)} cal`, amount].filter(Boolean).join(', ')}
                    </span>
                    <FoodMarkers quality={food.quality ?? qualityFromName(food.name)} />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onAdd(food)}
                  disabled={!!saving}
                  className="flex h-14 w-14 shrink-0 items-center justify-center"
                  aria-label={`Add ${food.name}`}
                  data-testid="button-quick-add"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand">
                    {saving === food.id ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}

function PastFoods({ meals, slot, ...list }: ListProps & { meals: LoggedMeal[]; slot: Slot }) {
  const foods = useMemo(() => pastFoods(meals, slot).slice(0, 20), [meals, slot]);
  if (foods.length === 0) {
    return <p className="text-[15px] text-soft">Foods you log show up here, so next time they're one tap away.</p>;
  }
  return <FoodList title="Your foods" foods={foods} {...list} />;
}

function useSettled(value: string, delay: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function SearchResults({
  query, meals, slot, onLookUp, ...list
}: ListProps & { query: string; meals: LoggedMeal[]; slot: Slot; onLookUp: () => void }) {
  const settled = useSettled(query, 350);
  const mine = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/);
    return pastFoods(meals, slot).filter((food) => words.every((word) => food.name.toLowerCase().includes(word))).slice(0, 5);
  }, [meals, slot, query]);

  // The menus are a large file, so they load with the first search.
  const menus = useQuery({
    queryKey: ['menu-data'],
    queryFn: () => import('@shared/fastFoodMenu'),
    staleTime: Infinity,
  });
  const restaurant = useMemo(() => {
    if (!menus.data || query.length < 3) return [];
    // Dishes named after the search come before ones that only relate to it.
    const words = query.toLowerCase().split(/\s+/);
    const matches = (name: string) => words.filter((word) => name.toLowerCase().includes(word)).length;
    return menus.data.searchFastFood(query)
      .sort((a, b) => matches(b.name) - matches(a.name))
      .slice(0, 8)
      .map(foodFromMenuItem);
  }, [menus.data, query]);
  const packaged = useQuery({
    queryKey: ['packaged-search', settled.toLowerCase()],
    queryFn: ({ signal }) => searchPackagedFoods(settled, signal),
    enabled: settled.length >= 3,
    staleTime: 10 * 60_000,
    retry: false,
  });
  const products = (packaged.data ?? []).map(foodFromPackaged).filter((food): food is Food => !!food).slice(0, 12);
  const searching = query.length >= 3 && (packaged.isFetching || settled !== query);

  return (
    <>
      <button
        type="button"
        onClick={onLookUp}
        className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-ink px-4 text-left text-white"
        data-testid="button-look-up"
      >
        <Search className="h-5 w-5 shrink-0 text-brand" aria-hidden />
        <span className="min-w-0">
          <span className="block truncate text-base font-semibold">{query}</span>
          <span className="block text-sm text-white/75">Work out the calories for any amount</span>
        </span>
      </button>
      <FoodList title="Your foods" foods={mine} {...list} />
      <FoodList title="Restaurants" foods={restaurant} {...list} />
      <FoodList title="Packaged foods" foods={products} {...list} />
      {searching && <Waiting text="Searching packaged foods…" />}
      {!searching && packaged.isError && <p className="text-[15px] text-soft">Packaged foods can't be searched right now.</p>}
    </>
  );
}

function LookUpFood({
  query, slot, date, onSave,
}: { query: string; slot: Slot; date: string; onSave: (entry: FoodEntry) => Promise<void> }) {
  const [name, setName] = useState(query);
  const [portion, setPortion] = useState('1 serving');
  const [asked, setAsked] = useState({ name: query, portion: '1 serving' });
  const lookup = useQuery({
    queryKey: ['food-lookup', asked.name.toLowerCase(), asked.portion.toLowerCase()],
    queryFn: async () => {
      const data = await calculateFood({ ingredients: asked.name, measurement: asked.portion });
      return foodFromAnalysis(data.result || data);
    },
    staleTime: 10 * 60_000,
    retry: false,
  });
  const changed = name.trim() !== asked.name || portion.trim() !== asked.portion;
  const ask = (nextPortion = portion) => {
    if (!name.trim() || !nextPortion.trim()) return;
    setPortion(nextPortion);
    setAsked({ name: name.trim(), portion: nextPortion.trim() });
  };

  const form = (
    <div className="space-y-3">
      <div
        className="flex items-end gap-2"
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          ask();
        }}
      >
        <label className="min-w-0 flex-[3] text-sm font-medium text-soft">
          Food
          <Input value={name} onChange={(event) => setName(event.target.value)} className="mt-1" data-testid="input-lookup-name" />
        </label>
        <label className="min-w-0 flex-[2] text-sm font-medium text-soft">
          How much
          <Input value={portion} onChange={(event) => setPortion(event.target.value)} className="mt-1" data-testid="input-lookup-portion" />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        {PORTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => ask(option)}
            className={`min-h-[36px] rounded-full border px-3 text-sm ${asked.portion === option && !changed ? 'border-ink bg-ink text-white' : 'border-line bg-surface'}`}
          >
            {option}
          </button>
        ))}
      </div>
      {changed && (
        <Button type="button" onClick={() => ask()} className="w-full" data-testid="button-recalculate">
          Work out calories
        </Button>
      )}
    </div>
  );

  if (lookup.data && !changed) {
    return (
      <FoodDetail
        key={lookup.data.id}
        food={lookup.data}
        slot={slot}
        date={date}
        before={form}
        submitLabel={(calories, chosen) => `Add ${calories} cal to ${SLOT_LABEL[chosen].toLowerCase()}`}
        onSubmit={onSave}
      />
    );
  }
  return (
    <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-6 pt-2">
      {form}
      {!changed && lookup.isFetching && <Waiting text="Working out the calories…" />}
      {!changed && lookup.isError && (
        <p role="alert" className="text-[15px] text-danger">
          We couldn't work that one out. Try simpler words, or go back and enter the numbers yourself.
        </p>
      )}
    </div>
  );
}

function ManualFood({ slot: initialSlot, onSave }: { slot: Slot; onSave: (values: Food['nutrients'], name: string, slot: Slot) => Promise<void> }) {
  const [name, setName] = useState('');
  const [slot, setSlot] = useState(initialSlot);
  const [numbers, setNumbers] = useState({ calories: '', protein: '', carbs: '', fat: '' });
  const [saving, setSaving] = useState(false);
  const valid = Number(numbers.calories) > 0 && Object.values(numbers).every((value) => Number.isFinite(Number(value)));

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!valid || saving) return;
        setSaving(true);
        try {
          await onSave(nutrients(numbers), name.trim() || 'Quick add', slot);
        } finally {
          setSaving(false);
        }
      }}
    >
      <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-6 pt-2">
        <label className="block text-sm font-medium text-soft">
          Calories
          <Input
            autoFocus
            inputMode="decimal"
            value={numbers.calories}
            onChange={(event) => setNumbers({ ...numbers, calories: event.target.value.replace(/[^\d.]/g, '') })}
            className="font-display mt-1 h-16 pt-4 text-4xl font-bold"
            data-testid="input-manual-calories"
          />
        </label>
        <label className="block text-sm font-medium text-soft">
          Name (optional)
          <Input value={name} onChange={(event) => setName(event.target.value)} className="mt-1" data-testid="input-manual-name" />
        </label>
        <div className="grid grid-cols-3 gap-2">
          {(['protein', 'carbs', 'fat'] as const).map((key) => (
            <label key={key} className="text-sm font-medium text-soft">
              {key[0].toUpperCase() + key.slice(1)}, g
              <Input
                inputMode="decimal"
                value={numbers[key]}
                onChange={(event) => setNumbers({ ...numbers, [key]: event.target.value.replace(/[^\d.]/g, '') })}
                className="mt-1"
                data-testid={`input-manual-${key}`}
              />
            </label>
          ))}
        </div>
        <Choices label="Meal" value={slot} options={SLOT_OPTIONS} onChange={setSlot} />
      </div>
      <div className="shrink-0 border-t border-line bg-surface px-5 pb-[max(env(safe-area-inset-bottom,0px),0.75rem)] pt-3">
        <Button type="submit" disabled={!valid || saving} className="h-[52px] w-full bg-brand text-base font-semibold text-ink hover:bg-brand/90" data-testid="button-save-manual">
          Add to {SLOT_LABEL[slot].toLowerCase()}
        </Button>
      </div>
    </form>
  );
}
