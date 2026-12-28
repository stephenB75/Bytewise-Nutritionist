import { useMemo, useState } from 'react';
import { ChevronRight, MapPin, MapPinPlus, Search } from 'lucide-react';
import { Panel } from '@/app/ui';
import { SuggestPlaceDialog, useApprovedPlaces } from '@/components/SuggestPlaceDialog';
import { FoodMarkers } from '@/components/FoodQualityTags';
import { Input } from '@/components/ui/input';
import { qualityFromName } from '@/utils/foodWatch';
import {
  availableCuisines, CUISINE_LABELS, FAST_FOOD_RESTAURANTS, featuredNearbyRestaurants, REGION_LABELS, regionFromCoords,
  restaurantsForCuisine, searchFastFood, suggestFastFoodRestaurants,
  type FastFoodItem, type FoodCuisine, type UsFoodRegion,
} from '@/data/fastFoodMenu';

const CUISINE_ORDER: FoodCuisine[] = [
  'caribbean', 'asian', 'mexican', 'italian', 'spanish', 'chicken', 'burgers', 'bbq', 'steakhouse', 'mediterranean',
  'seafood', 'cafe', 'bakery',
];
const POPULAR = [
  "McDonald's", 'Chick-fil-A', 'Taco Bell', "Wendy's", 'Chipotle', 'Starbucks', 'Subway', 'Burger King', 'Popeyes',
  'Olive Garden', 'Panda Express', "Dunkin'", 'KFC', 'IHOP', "Chili's", 'Golden Krust', 'Pollo Tropical', 'Bahama Breeze',
].filter((name) => FAST_FOOD_RESTAURANTS.includes(name));

/** Browse a restaurant's menu: pick a place, then a dish. */
export function Restaurants({
  place,
  onPlace,
  onPick,
}: {
  place: string | null;
  onPlace: (place: string) => void;
  onPick: (item: FastFoodItem) => void;
}) {
  const [query, setQuery] = useState('');
  const [cuisine, setCuisine] = useState<FoodCuisine | null>(null);
  const [region, setRegion] = useState<UsFoodRegion | null>(null);
  const [locating, setLocating] = useState<'idle' | 'asking' | 'failed'>('idle');
  const [suggesting, setSuggesting] = useState(false);
  const approved = useApprovedPlaces();
  const cuisines = useMemo(() => {
    const available = new Set(availableCuisines(FAST_FOOD_RESTAURANTS));
    return CUISINE_ORDER.filter((id) => available.has(id));
  }, []);

  const groups = useMemo(() => {
    const search = query.trim();
    if (search) return [{ title: 'Matching places', places: suggestFastFoodRestaurants(search, 30) }];
    if (cuisine) return [{ title: CUISINE_LABELS[cuisine], places: restaurantsForCuisine(cuisine, FAST_FOOD_RESTAURANTS) }];
    const nearby = region ? featuredNearbyRestaurants(region, FAST_FOOD_RESTAURANTS, 8) : [];
    return [
      ...(region ? [{ title: REGION_LABELS[region], places: nearby }] : []),
      { title: 'Popular', places: POPULAR },
      { title: 'All places', places: [...FAST_FOOD_RESTAURANTS].sort((a, b) => a.localeCompare(b)) },
    ];
  }, [query, cuisine, region]);

  const items = useMemo(
    () => (place ? searchFastFood(query, 'all', place).filter((item) => item.restaurant === place) : []),
    [place, query],
  );

  const locate = () => {
    if (!navigator.geolocation) {
      setLocating('failed');
      return;
    }
    setLocating('asking');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setRegion(regionFromCoords(coords.latitude, coords.longitude));
        setLocating('idle');
      },
      () => setLocating('failed'),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 30 * 60_000 },
    );
  };

  const search = (
    <div className="relative">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-soft" aria-hidden />
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={place ? 'Search this menu' : 'Search places'}
        aria-label={place ? `Search the ${place} menu` : 'Search places'}
        autoComplete="off"
        className="h-[52px] rounded-xl pl-12"
        data-testid="fastfood-search"
      />
    </div>
  );

  if (place) {
    const estimated = items.some((item) => item.keywords?.includes('estimated'));
    return (
      <div className="space-y-4" data-testid="fastfood-menu">
        {search}
        {items.length === 0 ? (
          <p className="text-[15px] text-soft">Nothing on this menu matches.</p>
        ) : (
          <Panel>
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onPick(item)}
                    className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2 text-left active:bg-ink/5"
                    data-testid={`fastfood-item-${item.id}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-base leading-snug">{item.name}</span>
                      <span className="block truncate text-sm text-soft">{item.serving}</span>
                      <FoodMarkers quality={qualityFromName(item.name)} />
                    </span>
                    <span className="shrink-0 tabular-nums">{item.calories} cal</span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <p className="text-sm text-soft">
          {estimated
            ? `${place} doesn't publish nutrition, so these are estimates from similar dishes.`
            : 'From the nutrition this chain publishes.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="fastfood-menu">
      {search}
      {!query.trim() && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" aria-label="Food styles">
          <button
            type="button"
            onClick={locate}
            disabled={locating === 'asking'}
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-[15px]"
            data-testid="fastfood-use-location"
          >
            <MapPin className="h-4 w-4" /> {locating === 'asking' ? 'Finding you…' : 'Near you'}
          </button>
          {cuisines.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={cuisine === id}
              onClick={() => setCuisine(cuisine === id ? null : id)}
              className={`min-h-[40px] shrink-0 rounded-full border px-3.5 text-[15px] ${cuisine === id ? 'border-ink bg-ink text-white' : 'border-line bg-surface'}`}
              data-testid={`fastfood-cuisine-${id}`}
            >
              {CUISINE_LABELS[id]}
            </button>
          ))}
        </div>
      )}
      {locating === 'failed' && <p className="text-sm text-soft">Your location isn't available. You can still search or browse every place.</p>}

      {groups.map(({ title, places }) => (
        <div key={title}>
          <h2 className="mb-1.5 px-1 text-sm font-semibold text-soft">{title}</h2>
          {places.length === 0 ? (
            <p className="px-1 text-[15px] text-soft">No places match.</p>
          ) : (
            <Panel>
              <ul className="divide-y divide-line">
                {places.map((name) => (
                  <li key={name}>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        onPlace(name);
                      }}
                      className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 text-left active:bg-ink/5"
                      data-testid={`fastfood-restaurant-${name}`}
                    >
                      {name}
                      <ChevronRight className="h-5 w-5 shrink-0 text-soft" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      ))}

      {!!approved.data?.length && (
        <div data-testid="fastfood-community-places">
          <h2 className="mb-1.5 px-1 text-sm font-semibold text-soft">Added by the community, menus coming</h2>
          <Panel>
            <ul className="divide-y divide-line">
              {approved.data.map((spot) => (
                <li key={spot.id} className="px-4 py-3">
                  {spot.name}
                  <span className="block text-sm text-soft">
                    {[`${spot.city}, ${spot.state}`, spot.popularItems && `known for ${spot.popularItems}`].filter(Boolean).join(', ')}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
      <button
        type="button"
        onClick={() => setSuggesting(true)}
        className="flex min-h-[44px] items-center gap-2 px-1 text-[15px] font-medium underline underline-offset-4"
        data-testid="fastfood-suggest-place"
      >
        <MapPinPlus className="h-5 w-5" /> Suggest a missing place
      </button>
      <SuggestPlaceDialog open={suggesting} onOpenChange={setSuggesting} initialName={query.trim()} />
    </div>
  );
}
