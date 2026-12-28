import { assessFoodQuality, type FoodQuality } from '@shared/foodQuality';

/** FDA Daily Value for dietary fiber (2,000-calorie diet). */
export const FIBER_DAILY_GOAL_G = 28;
export const SUGAR_DAILY_LIMIT_G = 50;

export type WatchId = 'processed-meat' | 'red-meat' | 'alcohol';

/** Foods, rather than single additives, that IARC links to cancer. */
export const WATCH_ITEMS: Array<{ id: WatchId; label: string; evidence: string; guide: string; swap: string }> = [
  {
    id: 'processed-meat',
    label: 'Processed meat',
    evidence: 'Strong evidence',
    guide: 'Best kept for now and then',
    swap: 'Roast chicken, tuna, eggs or beans work in most of the same meals.',
  },
  {
    id: 'red-meat',
    label: 'Red meat',
    evidence: 'Probable link',
    guide: 'Up to about 3 portions a week',
    swap: 'Fish, poultry, beans or lentils are good on other days.',
  },
  {
    id: 'alcohol',
    label: 'Alcohol',
    evidence: 'Strong evidence',
    guide: 'The less, the better',
    swap: 'Sparkling water with lime or an alcohol-free version is an easy switch.',
  },
];

export const SOURCES = [
  { label: 'IARC on red and processed meat', url: 'https://www.iarc.who.int/wp-content/uploads/2018/11/Monographs-QA_Vol114.pdf' },
  { label: 'WHO on alcohol and cancer', url: 'https://www.who.int/europe/news-room/fact-sheets/item/alcohol-and-cancer' },
  { label: 'World Cancer Research Fund on meat', url: 'https://www.wcrf.org/research-policy/evidence-for-our-recommendations/limit-red-processed-meat' },
  { label: 'World Cancer Research Fund on ultra-processed foods', url: 'https://www.wcrf.org/preventing-cancer/topics/upfs-and-cancer/' },
  { label: '2025 research review of ultra-processed foods and cancer', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12680586' },
] as const;

/** What is and isn't known about ultra-processed food. It has no cancer classification of its own. */
export const UPF_EVIDENCE =
  'Ultra-processed is about how a food is made. It is not a cancer rating. Studies link eating a lot of these foods with poorer health, but they haven’t shown that ultra-processed food in general causes cancer. The links are clearest for sugary drinks and processed meats, while some breads and cereals show none.';

const cache = new Map<string, FoodQuality>();

/** The food's quality judged from its name alone, which is all a logged meal keeps. */
export function qualityFromName(name: string): FoodQuality {
  let quality = cache.get(name);
  if (!quality) {
    quality = assessFoodQuality({ name });
    cache.set(name, quality);
  }
  return quality;
}

export const watchedIn = (quality: FoodQuality) =>
  WATCH_ITEMS.filter((item) => quality.concerns.some((concern) => concern.id === item.id));
