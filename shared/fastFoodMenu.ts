/**
 * Popular fast food items with per-item nutrition from each chain's published menu data.
 * Values are for the standard build of one menu item; recipes vary by region and over time.
 */

import { MORE_FAST_FOOD_ITEMS } from './fastFoodMenuMore';
import { FULL_FAST_FOOD_ITEMS } from './fastFoodMenuFull';
import { ASIAN_FAST_FOOD_ITEMS } from './fastFoodMenuAsian';
import { CAFE_FAST_FOOD_ITEMS } from './fastFoodMenuCafes';
import { MORE_PLACES_FAST_FOOD_ITEMS } from './fastFoodMenuMorePlaces';
import { CARIBBEAN_FAST_FOOD_ITEMS } from './fastFoodMenuCaribbean';
import { FLORIDA_FAST_FOOD_ITEMS } from './fastFoodMenuFlorida';
import { SOUTHEAST_FAST_FOOD_ITEMS } from './fastFoodMenuSoutheast';
import { CULTURAL_FAST_FOOD_ITEMS } from './fastFoodMenuCultural';
import { DESSERT_FAST_FOOD_ITEMS } from './fastFoodMenuDesserts';
import { CASUAL_MORE_FAST_FOOD_ITEMS } from './fastFoodMenuCasualMore';
import { STEAKHOUSE_FAST_FOOD_ITEMS } from './fastFoodMenuSteakhouses';
import { BRUNCH_TAPAS_FAST_FOOD_ITEMS } from './fastFoodMenuBrunchTapas';
import { BAGEL_FAST_FOOD_ITEMS } from './fastFoodMenuBagels';
import { FLORIDA_LOCALS_FAST_FOOD_ITEMS } from './fastFoodMenuFloridaLocals';
import { MORE_LOCALS_FAST_FOOD_ITEMS } from './fastFoodMenuMoreLocals';
import { CASUAL_LOCALS_FAST_FOOD_ITEMS } from './fastFoodMenuCasualLocals';
import { CHAINS_MORE_FAST_FOOD_ITEMS } from './fastFoodMenuChainsMore';
import { SPANISH_FAST_FOOD_ITEMS } from './fastFoodMenuSpanish';
import { FRANCHISE_FAST_FOOD_ITEMS } from './fastFoodMenuFranchises';
import { NATIONWIDE_FAST_FOOD_ITEMS } from './fastFoodMenuNationwide';
import { KNOWN_CHAINS_FAST_FOOD_ITEMS } from './fastFoodMenuKnownChains';
import { REGIONAL_FAVORITES_FAST_FOOD_ITEMS } from './fastFoodMenuRegionalFavorites';
import { ORLANDO_LOCALS_FAST_FOOD_ITEMS } from './fastFoodMenuOrlandoLocals';
import { AMERICAN_ICONS_FAST_FOOD_ITEMS } from './fastFoodMenuAmericanIcons';
import { ORLANDO_EATS_FAST_FOOD_ITEMS } from './fastFoodMenuOrlandoEats';
import { ORLANDO_FAVORITES_FAST_FOOD_ITEMS } from './fastFoodMenuOrlandoFavorites';
import { LATEST_FAST_FOOD_ITEMS } from './fastFoodMenuLatest';
import { RISING_FAST_FOOD_ITEMS } from './fastFoodMenuRising';
import { REFRESH_FAST_FOOD_ITEMS } from './fastFoodMenuRefresh';
import { REFRESH2_FAST_FOOD_ITEMS } from './fastFoodMenuRefresh2';
import { REFRESH3_FAST_FOOD_ITEMS } from './fastFoodMenuRefresh3';
import { POPULAR_ADDS_FAST_FOOD_ITEMS } from './fastFoodMenuPopularAdds';
import {
  ASIAN_RESTAURANTS,
  BAKERY_RESTAURANTS,
  BBQ_RESTAURANTS,
  BURGER_RESTAURANTS,
  CAFE_RESTAURANTS,
  CARIBBEAN_RESTAURANTS,
  CHICKEN_RESTAURANTS,
  ITALIAN_RESTAURANTS,
  MEDITERRANEAN_RESTAURANTS,
  MEXICAN_RESTAURANTS,
  SEAFOOD_RESTAURANTS,
  SPANISH_RESTAURANTS,
  STEAKHOUSE_RESTAURANTS,
  type FoodCuisine,
} from './fastFoodRegions';

/** Cuisine keyword → restaurant list (kept here so menu search never depends on a separate binding). */
const CUISINE_RESTAURANTS: Record<FoodCuisine, readonly string[]> = {
  caribbean: CARIBBEAN_RESTAURANTS,
  asian: ASIAN_RESTAURANTS,
  mexican: MEXICAN_RESTAURANTS,
  italian: ITALIAN_RESTAURANTS,
  chicken: CHICKEN_RESTAURANTS,
  burgers: BURGER_RESTAURANTS,
  bbq: BBQ_RESTAURANTS,
  steakhouse: STEAKHOUSE_RESTAURANTS,
  mediterranean: MEDITERRANEAN_RESTAURANTS,
  spanish: SPANISH_RESTAURANTS,
  seafood: SEAFOOD_RESTAURANTS,
  cafe: CAFE_RESTAURANTS,
  bakery: BAKERY_RESTAURANTS,
};

const CUISINE_SEARCH_WORDS: Record<string, FoodCuisine> = {
  // Caribbean
  caribbean: 'caribbean',
  carribean: 'caribbean',
  westindian: 'caribbean',
  jamaican: 'caribbean',
  jamaica: 'caribbean',
  haitian: 'caribbean',
  haiti: 'caribbean',
  trinidad: 'caribbean',
  trinidadian: 'caribbean',
  tobagonian: 'caribbean',
  cuban: 'caribbean',
  cuba: 'caribbean',
  jerk: 'caribbean',
  // Asian
  asian: 'asian',
  chinese: 'asian',
  japanese: 'asian',
  korean: 'asian',
  thai: 'asian',
  vietnamese: 'asian',
  teriyaki: 'asian',
  sushi: 'asian',
  // Mexican / Latin
  mexican: 'mexican',
  mexico: 'mexican',
  texmex: 'mexican',
  latino: 'mexican',
  latin: 'mexican',
  taco: 'mexican',
  tacos: 'mexican',
  // Italian
  italian: 'italian',
  italy: 'italian',
  pizza: 'italian',
  pasta: 'italian',
  // Chicken
  chicken: 'chicken',
  wings: 'chicken',
  // Burgers
  burger: 'burgers',
  burgers: 'burgers',
  hamburger: 'burgers',
  // BBQ
  bbq: 'bbq',
  barbecue: 'bbq',
  barbeque: 'bbq',
  southern: 'bbq',
  // Steakhouse
  steakhouse: 'steakhouse',
  steakhouses: 'steakhouse',
  steak: 'steakhouse',
  steaks: 'steakhouse',
  churrasco: 'steakhouse',
  brazilian: 'steakhouse',
  // Mediterranean
  mediterranean: 'mediterranean',
  greek: 'mediterranean',
  middleeastern: 'mediterranean',
  halal: 'mediterranean',
  // Spanish (Spain — tapas / paella)
  spanish: 'spanish',
  spain: 'spanish',
  tapas: 'spanish',
  paella: 'spanish',
  // Seafood
  seafood: 'seafood',
  fish: 'seafood',
  // Cafe / coffee / sweets
  cafe: 'cafe',
  coffee: 'cafe',
  bagel: 'cafe',
  bagels: 'cafe',
  smoothie: 'cafe',
  // Bakery / sweets
  bakery: 'bakery',
  bakeries: 'bakery',
  pastry: 'bakery',
  pastries: 'bakery',
  donut: 'bakery',
  donuts: 'bakery',
  doughnut: 'bakery',
  doughnuts: 'bakery',
  cookie: 'bakery',
  cookies: 'bakery',
  cupcake: 'bakery',
  cupcakes: 'bakery',
  cake: 'bakery',
  dessert: 'bakery',
  desserts: 'bakery',
  kolache: 'bakery',
};

export function cuisineFromSearchQuery(query: string): FoodCuisine | null {
  const key = query.trim().toLowerCase().replace(/[^a-z]/g, '');
  return CUISINE_SEARCH_WORDS[key] ?? null;
}

export function restaurantsForCuisine(cuisine: FoodCuisine, catalog: string[]): string[] {
  const wanted = CUISINE_RESTAURANTS[cuisine] || [];
  return wanted.filter((name) => catalog.includes(name));
}

/** All cuisine ids that have at least one place in the catalog (for UI chips). */
export function availableCuisines(catalog: string[]): FoodCuisine[] {
  return (Object.keys(CUISINE_RESTAURANTS) as FoodCuisine[]).filter(
    (cuisine) => restaurantsForCuisine(cuisine, catalog).length > 0
  );
}

export type FastFoodCategory = 'breakfast' | 'sandwiches' | 'lunch' | 'dinner' | 'snacks';

export interface FastFoodItem {
  id: string;
  name: string;
  restaurant: string;
  category: FastFoodCategory;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sodium: number; // mg
  keywords?: string[];
}

export const FAST_FOOD_CATEGORIES: { id: FastFoodCategory; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'sandwiches', label: 'Sandwiches' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
];

const CORE_FAST_FOOD_ITEMS: FastFoodItem[] = [
  // Breakfast
  { id: 'mcd-egg-mcmuffin', name: 'Egg McMuffin', restaurant: "McDonald's", category: 'breakfast', serving: '1 sandwich', calories: 310, protein: 17, carbs: 30, fat: 13, sodium: 770 },
  { id: 'mcd-sausage-mcmuffin-egg', name: 'Sausage McMuffin with Egg', restaurant: "McDonald's", category: 'breakfast', serving: '1 sandwich', calories: 480, protein: 20, carbs: 30, fat: 31, sodium: 830 , keywords: ['sausage egg and cheese mcmuffin', 'cheese'] },
  { id: 'mcd-hotcakes', name: 'Hotcakes with Butter & Syrup', restaurant: "McDonald's", category: 'breakfast', serving: '3 hotcakes', calories: 580, protein: 9, carbs: 101, fat: 15, sodium: 530, keywords: ['pancakes'] },
  { id: 'mcd-sausage-burrito', name: 'Sausage Burrito', restaurant: "McDonald's", category: 'breakfast', serving: '1 burrito', calories: 310, protein: 13, carbs: 25, fat: 17, sodium: 800 },
  { id: 'cfa-chicken-biscuit', name: 'Chicken Biscuit', restaurant: 'Chick-fil-A', category: 'breakfast', serving: '1 biscuit', calories: 460, protein: 19, carbs: 45, fat: 23, sodium: 1510 },
  { id: 'cfa-egg-white-grill', name: 'Egg White Grill', restaurant: 'Chick-fil-A', category: 'breakfast', serving: '1 sandwich', calories: 300, protein: 27, carbs: 30, fat: 8, sodium: 990 },
  { id: 'bk-croissanwich-sec', name: "Sausage, Egg & Cheese Croissan'wich", restaurant: 'Burger King', category: 'breakfast', serving: '1 sandwich', calories: 500, protein: 19, carbs: 28, fat: 34, sodium: 1040 },
  { id: 'wendys-breakfast-baconator', name: 'Breakfast Baconator', restaurant: "Wendy's", category: 'breakfast', serving: '1 sandwich', calories: 680, protein: 34, carbs: 36, fat: 45, sodium: 1580 },
  { id: 'sbux-bacon-gouda', name: 'Bacon, Gouda & Egg Sandwich', restaurant: 'Starbucks', category: 'breakfast', serving: '1 sandwich', calories: 360, protein: 18, carbs: 35, fat: 18, sodium: 710 },
  { id: 'sbux-spinach-feta-wrap', name: 'Spinach, Feta & Egg White Wrap', restaurant: 'Starbucks', category: 'breakfast', serving: '1 wrap', calories: 290, protein: 20, carbs: 34, fat: 8, sodium: 840 },
  { id: 'sbux-egg-bites-bacon', name: 'Bacon & Gruyère Egg Bites', restaurant: 'Starbucks', category: 'breakfast', serving: '2 bites', calories: 300, protein: 19, carbs: 9, fat: 20, sodium: 680 },
  { id: 'dunkin-sec-croissant', name: 'Sausage, Egg & Cheese on Croissant', restaurant: "Dunkin'", category: 'breakfast', serving: '1 sandwich', calories: 700, protein: 23, carbs: 38, fat: 51, sodium: 1270 },
  { id: 'dunkin-wake-up-wrap', name: 'Bacon, Egg & Cheese Wake-Up Wrap', restaurant: "Dunkin'", category: 'breakfast', serving: '1 wrap', calories: 220, protein: 10, carbs: 15, fat: 13, sodium: 590 },
  { id: 'tb-breakfast-crunchwrap', name: 'Breakfast Crunchwrap (Sausage)', restaurant: 'Taco Bell', category: 'breakfast', serving: '1 crunchwrap', calories: 740, protein: 21, carbs: 55, fat: 49, sodium: 1270 },

  // Sandwiches & burgers
  { id: 'mcd-big-mac', name: 'Big Mac', restaurant: "McDonald's", category: 'sandwiches', serving: '1 burger', calories: 580, protein: 25, carbs: 45, fat: 34, sodium: 1060, keywords: ['burger'] },
  { id: 'mcd-qpc', name: 'Quarter Pounder with Cheese', restaurant: "McDonald's", category: 'sandwiches', serving: '1 burger', calories: 520, protein: 30, carbs: 42, fat: 26, sodium: 1140, keywords: ['burger', 'cheeseburger'] },
  { id: 'mcd-cheeseburger', name: 'Cheeseburger', restaurant: "McDonald's", category: 'sandwiches', serving: '1 burger', calories: 300, protein: 15, carbs: 31, fat: 13, sodium: 720, keywords: ['burger'] },
  { id: 'mcd-mcchicken', name: 'McChicken', restaurant: "McDonald's", category: 'sandwiches', serving: '1 sandwich', calories: 390, protein: 14, carbs: 38, fat: 21, sodium: 560, keywords: ['chicken sandwich'] },
  { id: 'mcd-mccrispy', name: 'McCrispy Chicken Sandwich', restaurant: "McDonald's", category: 'sandwiches', serving: '1 sandwich', calories: 470, protein: 26, carbs: 46, fat: 20, sodium: 1140, keywords: ['chicken sandwich'] },
  { id: 'mcd-filet-o-fish', name: 'Filet-O-Fish', restaurant: "McDonald's", category: 'sandwiches', serving: '1 sandwich', calories: 380, protein: 16, carbs: 38, fat: 19, sodium: 580, keywords: ['fish sandwich'] },
  { id: 'cfa-chicken-sandwich', name: 'Chick-fil-A Chicken Sandwich', restaurant: 'Chick-fil-A', category: 'sandwiches', serving: '1 sandwich', calories: 420, protein: 29, carbs: 41, fat: 16, sodium: 1470, keywords: ['chicken sandwich'] },
  { id: 'cfa-spicy-chicken-sandwich', name: 'Spicy Chicken Sandwich', restaurant: 'Chick-fil-A', category: 'sandwiches', serving: '1 sandwich', calories: 450, protein: 28, carbs: 44, fat: 18, sodium: 1740, keywords: ['chicken sandwich'] },
  { id: 'cfa-grilled-chicken-sandwich', name: 'Grilled Chicken Sandwich', restaurant: 'Chick-fil-A', category: 'sandwiches', serving: '1 sandwich', calories: 390, protein: 28, carbs: 45, fat: 11, sodium: 765, keywords: ['chicken sandwich'] },
  { id: 'bk-whopper', name: 'Whopper', restaurant: 'Burger King', category: 'sandwiches', serving: '1 burger', calories: 710, protein: 34, carbs: 57, fat: 42, sodium: 1250, keywords: ['burger'] },
  { id: 'bk-whopper-jr', name: 'Whopper Jr.', restaurant: 'Burger King', category: 'sandwiches', serving: '1 burger', calories: 340, protein: 15, carbs: 30, fat: 19, sodium: 630, keywords: ['burger'] },
  { id: 'bk-original-chicken', name: 'Original Chicken Sandwich', restaurant: 'Burger King', category: 'sandwiches', serving: '1 sandwich', calories: 680, protein: 23, carbs: 63, fat: 39, sodium: 1380, keywords: ['chicken sandwich'] },
  { id: 'wendys-daves-single', name: "Dave's Single", restaurant: "Wendy's", category: 'sandwiches', serving: '1 burger', calories: 560, protein: 31, carbs: 37, fat: 34, sodium: 1170, keywords: ['burger', 'cheeseburger'] },
  { id: 'wendys-baconator', name: 'Baconator', restaurant: "Wendy's", category: 'sandwiches', serving: '1 burger', calories: 890, protein: 59, carbs: 36, fat: 58, sodium: 1580, keywords: ['burger', 'bacon'] },
  { id: 'wendys-jr-bacon-cheeseburger', name: 'Jr. Bacon Cheeseburger', restaurant: "Wendy's", category: 'sandwiches', serving: '1 burger', calories: 350, protein: 18, carbs: 24, fat: 21, sodium: 650, keywords: ['burger'] },
  { id: 'wendys-spicy-chicken', name: 'Spicy Chicken Sandwich', restaurant: "Wendy's", category: 'sandwiches', serving: '1 sandwich', calories: 560, protein: 28, carbs: 55, fat: 26, sodium: 1500, keywords: ['chicken sandwich'] },
  { id: 'popeyes-chicken-sandwich', name: 'Classic Chicken Sandwich', restaurant: 'Popeyes', category: 'sandwiches', serving: '1 sandwich', calories: 700, protein: 28, carbs: 50, fat: 42, sodium: 1440, keywords: ['chicken sandwich'] },
  { id: 'subway-turkey-6', name: 'Oven-Roasted Turkey (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 470, protein: 25, carbs: 42, fat: 22, sodium: 1120, keywords: ['sub', 'hoagie', 'turkey breast'] },
  { id: 'subway-italian-bmt-6', name: 'Italian B.M.T. (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 590, protein: 26, carbs: 44, fat: 35, sodium: 1470, keywords: ['sub', 'bmt'] },
  { id: 'subway-meatball-6', name: 'Meatball Marinara (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 550, protein: 26, carbs: 52, fat: 27, sodium: 1330, keywords: ['sub'] },
  { id: 'subway-spicy-italian-6', name: 'Spicy Italian (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 660, protein: 26, carbs: 44, fat: 43, sodium: 1660, keywords: ['sub'] },
  { id: 'subway-tuna-6', name: 'Tuna Sub (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 560, protein: 27, carbs: 42, fat: 32, sodium: 920, keywords: ['sub'] },
  { id: 'subway-steak-cheese-6', name: 'Steak Philly (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 510, protein: 28, carbs: 43, fat: 25, sodium: 1320, keywords: ['sub', 'philly', 'steak and cheese'] },
  { id: 'subway-teriyaki-6', name: 'Sweet Onion Chicken Teriyaki (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 430, protein: 29, carbs: 55, fat: 11, sodium: 1250, keywords: ['sub'] },

  // Lunch
  { id: 'mcd-nuggets-10', name: 'Chicken McNuggets (10 pc)', restaurant: "McDonald's", category: 'lunch', serving: '10 pieces', calories: 410, protein: 23, carbs: 26, fat: 24, sodium: 850, keywords: ['nuggets'] },
  { id: 'cfa-nuggets-8', name: 'Chick-fil-A Nuggets (8 ct)', restaurant: 'Chick-fil-A', category: 'lunch', serving: '8 nuggets', calories: 250, protein: 27, carbs: 11, fat: 11, sodium: 1210, keywords: ['nuggets'] },
  { id: 'cfa-grilled-nuggets-8', name: 'Grilled Nuggets (8 ct)', restaurant: 'Chick-fil-A', category: 'lunch', serving: '8 nuggets', calories: 130, protein: 25, carbs: 1, fat: 3, sodium: 440, keywords: ['nuggets'] },
  { id: 'popeyes-tenders-3', name: 'Chicken Tenders (3 pc)', restaurant: 'Popeyes', category: 'lunch', serving: '3 tenders', calories: 390, protein: 35, carbs: 25, fat: 19, sodium: 1700, keywords: ['strips'] },
  { id: 'tb-crunchwrap', name: 'Crunchwrap Supreme', restaurant: 'Taco Bell', category: 'lunch', serving: '1 crunchwrap', calories: 530, protein: 15, carbs: 74, fat: 20, sodium: 1210 },
  { id: 'tb-chicken-quesadilla', name: 'Chicken Quesadilla', restaurant: 'Taco Bell', category: 'lunch', serving: '1 quesadilla', calories: 490, protein: 26, carbs: 44, fat: 23, sodium: 1240 },
  { id: 'tb-crunchy-taco', name: 'Crunchy Taco', restaurant: 'Taco Bell', category: 'lunch', serving: '1 taco', calories: 170, protein: 7, carbs: 13, fat: 9, sodium: 310 },
  { id: 'tb-cheesy-gordita', name: 'Cheesy Gordita Crunch', restaurant: 'Taco Bell', category: 'lunch', serving: '1 gordita', calories: 480, protein: 20, carbs: 44, fat: 26, sodium: 830, keywords: ['taco'] },
  { id: 'tb-bean-burrito', name: 'Bean Burrito', restaurant: 'Taco Bell', category: 'lunch', serving: '1 burrito', calories: 360, protein: 13, carbs: 54, fat: 10, sodium: 1080 },
  { id: 'tb-power-bowl', name: 'Cantina Chicken Bowl', restaurant: 'Taco Bell', category: 'lunch', serving: '1 bowl', calories: 580, protein: 26, carbs: 55, fat: 29, sodium: 1320 },
  { id: 'chipotle-chicken-burrito', name: 'Chicken Burrito (rice, black beans, salsa, cheese)', restaurant: 'Chipotle', category: 'lunch', serving: '1 burrito', calories: 975, protein: 58, carbs: 117, fat: 30, sodium: 2210 },
  { id: 'chipotle-chicken-bowl', name: 'Chicken Burrito Bowl (rice, black beans, salsa, cheese)', restaurant: 'Chipotle', category: 'lunch', serving: '1 bowl', calories: 660, protein: 50, carbs: 68, fat: 20.5, sodium: 1610 },
  { id: 'panera-broccoli-cheddar', name: 'Broccoli Cheddar Soup (bowl)', restaurant: 'Panera Bread', category: 'lunch', serving: '1 bowl', calories: 360, protein: 14, carbs: 30, fat: 21, sodium: 1330, keywords: ['soup'] },
  { id: 'wendys-chili-small', name: 'Chili (small)', restaurant: "Wendy's", category: 'lunch', serving: 'small cup', calories: 280, protein: 19, carbs: 24, fat: 12, sodium: 1050 },

  // Dinner
  { id: 'panda-orange-chicken', name: 'Orange Chicken', restaurant: 'Panda Express', category: 'dinner', serving: '1 entrée', calories: 510, protein: 26, carbs: 53, fat: 24, sodium: 850 },
  { id: 'panda-broccoli-beef', name: 'Broccoli Beef', restaurant: 'Panda Express', category: 'dinner', serving: '1 entrée', calories: 150, protein: 9, carbs: 13, fat: 7, sodium: 520 },
  { id: 'panda-kung-pao', name: 'Kung Pao Chicken', restaurant: 'Panda Express', category: 'dinner', serving: '1 entrée', calories: 320, protein: 17, carbs: 15, fat: 19, sodium: 970 },
  { id: 'panda-teriyaki', name: 'Grilled Teriyaki Chicken', restaurant: 'Panda Express', category: 'dinner', serving: '1 entrée', calories: 300, protein: 36, carbs: 8, fat: 13, sodium: 530 },
  { id: 'panda-chow-mein', name: 'Chow Mein', restaurant: 'Panda Express', category: 'dinner', serving: '1 side', calories: 510, protein: 13, carbs: 80, fat: 20, sodium: 860, keywords: ['noodles'] },
  { id: 'panda-fried-rice', name: 'Fried Rice', restaurant: 'Panda Express', category: 'dinner', serving: '1 side', calories: 520, protein: 11, carbs: 85, fat: 16, sodium: 850 },
  { id: 'kfc-original-breast', name: 'Original Recipe Chicken Breast', restaurant: 'KFC', category: 'dinner', serving: '1 piece', calories: 390, protein: 39, carbs: 11, fat: 21, sodium: 1190, keywords: ['fried chicken'] },
  { id: 'kfc-famous-bowl', name: 'Famous Bowl', restaurant: 'KFC', category: 'dinner', serving: '1 bowl', calories: 590, protein: 31, carbs: 67, fat: 22, sodium: 2160 },
  { id: 'dominos-pepperoni-slice', name: 'Pepperoni Pizza (large, hand tossed)', restaurant: "Domino's", category: 'dinner', serving: '1 slice', calories: 295, protein: 11, carbs: 33, fat: 12, sodium: 665, keywords: ['pizza'] },
  { id: 'dominos-cheese-slice', name: 'Cheese Pizza (large, hand tossed)', restaurant: "Domino's", category: 'dinner', serving: '1 slice', calories: 285, protein: 11, carbs: 34, fat: 10.5, sodium: 595, keywords: ['pizza'] },
  { id: 'tb-nachos-bellgrande', name: 'Nachos BellGrande', restaurant: 'Taco Bell', category: 'dinner', serving: '1 order', calories: 730, protein: 17, carbs: 81, fat: 38, sodium: 1180, keywords: ['nachos'] },

  // Snacks & sides
  { id: 'mcd-fries-medium', name: 'World Famous Fries (medium)', restaurant: "McDonald's", category: 'snacks', serving: 'medium', calories: 320, protein: 5, carbs: 43, fat: 15, sodium: 260, keywords: ['french fries'] },
  { id: 'mcd-hash-brown', name: 'Hash Brown', restaurant: "McDonald's", category: 'snacks', serving: '1 hash brown', calories: 140, protein: 2, carbs: 18, fat: 8, sodium: 310 },
  { id: 'mcd-apple-pie', name: 'Baked Apple Pie', restaurant: "McDonald's", category: 'snacks', serving: '1 pie', calories: 230, protein: 2, carbs: 33, fat: 11, sodium: 100, keywords: ['dessert'] },
  { id: 'mcd-mcflurry-oreo', name: 'McFlurry with Oreo (regular)', restaurant: "McDonald's", category: 'snacks', serving: 'regular', calories: 510, protein: 12, carbs: 80, fat: 16, sodium: 280, keywords: ['dessert', 'ice cream'] },
  { id: 'cfa-waffle-fries-medium', name: 'Waffle Potato Fries (medium)', restaurant: 'Chick-fil-A', category: 'snacks', serving: 'medium', calories: 420, protein: 5, carbs: 45, fat: 24, sodium: 240, keywords: ['french fries'] },
  { id: 'wendys-frosty-small', name: 'Classic Chocolate Frosty (small)', restaurant: "Wendy's", category: 'snacks', serving: 'small', calories: 310, protein: 9, carbs: 49, fat: 9, sodium: 180, keywords: ['dessert', 'shake'] },
  { id: 'wendys-baked-potato', name: 'Plain Baked Potato', restaurant: "Wendy's", category: 'snacks', serving: '1 potato', calories: 270, protein: 7, carbs: 61, fat: 0, sodium: 40 },
  { id: 'tb-cinnamon-twists', name: 'Cinnamon Twists', restaurant: 'Taco Bell', category: 'snacks', serving: '1 order', calories: 170, protein: 2, carbs: 27, fat: 6, sodium: 150, keywords: ['dessert'] },
  { id: 'chipotle-chips-guac', name: 'Chips & Guacamole', restaurant: 'Chipotle', category: 'snacks', serving: '1 order', calories: 770, protein: 9, carbs: 81, fat: 47, sodium: 760 },
  { id: 'dunkin-glazed-donut', name: 'Glazed Donut', restaurant: "Dunkin'", category: 'snacks', serving: '1 donut', calories: 240, protein: 4, carbs: 33, fat: 11, sodium: 270, keywords: ['doughnut'] },
  { id: 'sbux-butter-croissant', name: 'Butter Croissant', restaurant: 'Starbucks', category: 'snacks', serving: '1 croissant', calories: 250, protein: 5, carbs: 26, fat: 14, sodium: 300 },
  { id: 'sbux-blueberry-muffin', name: 'Blueberry Streusel Muffin', restaurant: 'Starbucks', category: 'snacks', serving: '1 muffin', calories: 370, protein: 5, carbs: 47, fat: 18, sodium: 330 },
  { id: 'sbux-cake-pop', name: 'Birthday Cake Pop', restaurant: 'Starbucks', category: 'snacks', serving: '1 pop', calories: 160, protein: 2, carbs: 21, fat: 8, sodium: 95, keywords: ['dessert'] },

  // More breakfast
  { id: 'whataburger-honey-butter-biscuit', name: 'Honey Butter Chicken Biscuit', restaurant: 'Whataburger', category: 'breakfast', serving: '1 biscuit', calories: 755, protein: 16, carbs: 71, fat: 46, sodium: 1500 },
  { id: 'jitb-breakfast-jack', name: 'Breakfast Jack', restaurant: 'Jack in the Box', category: 'breakfast', serving: '1 sandwich', calories: 280, protein: 16, carbs: 30, fat: 11, sodium: 780 },
  { id: 'bojangles-cajun-filet-biscuit', name: 'Cajun Filet Biscuit', restaurant: 'Bojangles', category: 'breakfast', serving: '1 biscuit', calories: 570, protein: 23, carbs: 57, fat: 27, sodium: 1720 },
  { id: 'krispy-kreme-glazed', name: 'Original Glazed Doughnut', restaurant: 'Krispy Kreme', category: 'breakfast', serving: '1 doughnut', calories: 190, protein: 3, carbs: 22, fat: 10, sodium: 100, keywords: ['donut'] },

  // More sandwiches & burgers
  { id: 'five-guys-cheeseburger', name: 'Cheeseburger', restaurant: 'Five Guys', category: 'sandwiches', serving: '1 burger', calories: 840, protein: 47, carbs: 40, fat: 55, sodium: 1050, keywords: ['burger'] },
  { id: 'five-guys-bacon-cheeseburger', name: 'Bacon Cheeseburger', restaurant: 'Five Guys', category: 'sandwiches', serving: '1 burger', calories: 920, protein: 51, carbs: 40, fat: 62, sodium: 1310, keywords: ['burger'] },
  { id: 'five-guys-little-hamburger', name: 'Little Hamburger', restaurant: 'Five Guys', category: 'sandwiches', serving: '1 burger', calories: 480, protein: 23, carbs: 39, fat: 26, sodium: 380, keywords: ['burger'] },
  { id: 'innout-double-double', name: 'Double-Double', restaurant: 'In-N-Out', category: 'sandwiches', serving: '1 burger', calories: 610, protein: 34, carbs: 42, fat: 34, sodium: 1670, keywords: ['burger', 'cheeseburger'] },
  { id: 'innout-cheeseburger', name: 'Cheeseburger', restaurant: 'In-N-Out', category: 'sandwiches', serving: '1 burger', calories: 430, protein: 20, carbs: 40, fat: 21, sodium: 1080, keywords: ['burger'] },
  { id: 'innout-hamburger', name: 'Hamburger', restaurant: 'In-N-Out', category: 'sandwiches', serving: '1 burger', calories: 360, protein: 16, carbs: 38, fat: 16, sodium: 670, keywords: ['burger'] },
  { id: 'whataburger-original', name: 'Whataburger', restaurant: 'Whataburger', category: 'sandwiches', serving: '1 burger', calories: 590, protein: 29, carbs: 62, fat: 25, sodium: 1220, keywords: ['burger'] },
  { id: 'shake-shack-shackburger', name: 'ShackBurger', restaurant: 'Shake Shack', category: 'sandwiches', serving: '1 burger', calories: 500, protein: 29, carbs: 26, fat: 30, sodium: 1250, keywords: ['burger'] },
  { id: 'shake-shack-chicken-shack', name: 'Chicken Shack', restaurant: 'Shake Shack', category: 'sandwiches', serving: '1 sandwich', calories: 550, protein: 33, carbs: 34, fat: 31, sodium: 1170, keywords: ['chicken sandwich'] },
  { id: 'culvers-butterburger-cheese', name: 'ButterBurger Cheese (single)', restaurant: "Culver's", category: 'sandwiches', serving: '1 burger', calories: 460, protein: 24, carbs: 38, fat: 24, sodium: 760, keywords: ['burger'] },
  { id: 'carls-famous-star', name: 'Famous Star with Cheese', restaurant: "Carl's Jr.", category: 'sandwiches', serving: '1 burger', calories: 680, protein: 28, carbs: 57, fat: 38, sodium: 1270, keywords: ['burger'] },
  { id: 'jitb-jumbo-jack', name: 'Jumbo Jack', restaurant: 'Jack in the Box', category: 'sandwiches', serving: '1 burger', calories: 520, protein: 22, carbs: 37, fat: 32, sodium: 830, keywords: ['burger'] },
  { id: 'arbys-classic-roast-beef', name: 'Classic Roast Beef', restaurant: "Arby's", category: 'sandwiches', serving: '1 sandwich', calories: 360, protein: 23, carbs: 37, fat: 14, sodium: 970 },
  { id: 'arbys-beef-n-cheddar', name: "Classic Beef 'n Cheddar", restaurant: "Arby's", category: 'sandwiches', serving: '1 sandwich', calories: 450, protein: 23, carbs: 45, fat: 20, sodium: 1310, keywords: ['roast beef'] },
  { id: 'jersey-mikes-13-italian', name: '#13 Original Italian (regular, Mike’s Way)', restaurant: "Jersey Mike's", category: 'sandwiches', serving: 'regular sub', calories: 960, protein: 47, carbs: 71, fat: 55, sodium: 2570, keywords: ['sub', 'hoagie'] },
  { id: 'jersey-mikes-7-turkey', name: '#7 Turkey & Provolone (regular, Mike’s Way)', restaurant: "Jersey Mike's", category: 'sandwiches', serving: 'regular sub', calories: 820, protein: 45, carbs: 66, fat: 41, sodium: 1980, keywords: ['sub', 'hoagie'] },
  { id: 'jimmy-johns-turkey-tom', name: '#4 Turkey Tom (8")', restaurant: "Jimmy John's", category: 'sandwiches', serving: '8-inch sub', calories: 470, protein: 24, carbs: 47, fat: 20, sodium: 1160, keywords: ['sub'] },

  // More lunch
  { id: 'canes-3-finger-combo', name: '3 Finger Combo (fries, toast, sauce)', restaurant: "Raising Cane's", category: 'lunch', serving: '1 combo', calories: 1110, protein: 48, carbs: 91, fat: 60, sodium: 1500, keywords: ['chicken fingers', 'tenders'] },
  { id: 'canes-chicken-fingers-3', name: 'Chicken Fingers (3 only)', restaurant: "Raising Cane's", category: 'lunch', serving: '3 fingers', calories: 390, protein: 39, carbs: 15, fat: 18, sodium: 870, keywords: ['tenders'] },
  { id: 'wingstop-classic-6', name: 'Classic Wings, Original Hot (6)', restaurant: 'Wingstop', category: 'lunch', serving: '6 wings', calories: 426, protein: 45, carbs: 3, fat: 27, sodium: 1374, keywords: ['chicken wings'] },
  { id: 'jitb-tacos-2', name: 'Tacos (2)', restaurant: 'Jack in the Box', category: 'lunch', serving: '2 tacos', calories: 360, protein: 12, carbs: 34, fat: 20, sodium: 580 },
  { id: 'chipotle-steak-bowl', name: 'Steak Burrito Bowl (rice, black beans, salsa, cheese)', restaurant: 'Chipotle', category: 'lunch', serving: '1 bowl', calories: 625, protein: 39, carbs: 68, fat: 20, sodium: 1630 },
  { id: 'sweetgreen-harvest-bowl', name: 'Harvest Bowl', restaurant: 'Sweetgreen', category: 'lunch', serving: '1 bowl', calories: 760, protein: 40, carbs: 60, fat: 42, sodium: 1265, keywords: ['salad'] },
  { id: 'cfa-mac-cheese-medium', name: 'Mac & Cheese (medium)', restaurant: 'Chick-fil-A', category: 'lunch', serving: 'medium', calories: 450, protein: 20, carbs: 28, fat: 29, sodium: 1190 },

  // More dinner
  { id: 'panda-beijing-beef', name: 'Beijing Beef', restaurant: 'Panda Express', category: 'dinner', serving: '1 entrée', calories: 470, protein: 13, carbs: 46, fat: 26, sodium: 660 },
  { id: 'panda-honey-walnut-shrimp', name: 'Honey Walnut Shrimp', restaurant: 'Panda Express', category: 'dinner', serving: '1 entrée', calories: 430, protein: 13, carbs: 35, fat: 28, sodium: 440 },
  { id: 'pizzahut-pepperoni-personal-pan', name: 'Pepperoni Personal Pan Pizza', restaurant: 'Pizza Hut', category: 'dinner', serving: '1 personal pizza', calories: 620, protein: 25, carbs: 69, fat: 27, sodium: 1300, keywords: ['pizza'] },
  { id: 'papa-johns-pepperoni-slice', name: 'Pepperoni Pizza (large, original crust)', restaurant: "Papa John's", category: 'dinner', serving: '1 slice', calories: 330, protein: 13, carbs: 37, fat: 14, sodium: 810, keywords: ['pizza'] },
  { id: 'little-caesars-pepperoni-slice', name: 'Classic Pepperoni Pizza (large)', restaurant: 'Little Caesars', category: 'dinner', serving: '1 slice', calories: 280, protein: 12, carbs: 32, fat: 11, sodium: 520, keywords: ['pizza'] },

  // More snacks & sides
  { id: 'five-guys-fries-regular', name: 'Fries (regular)', restaurant: 'Five Guys', category: 'snacks', serving: 'regular', calories: 950, protein: 13, carbs: 131, fat: 41, sodium: 960, keywords: ['french fries'] },
  { id: 'innout-fries', name: 'French Fries', restaurant: 'In-N-Out', category: 'snacks', serving: '1 order', calories: 360, protein: 6, carbs: 49, fat: 15, sodium: 150, keywords: ['fries'] },
  { id: 'shake-shack-fries', name: 'Crinkle Cut Fries', restaurant: 'Shake Shack', category: 'snacks', serving: '1 order', calories: 470, protein: 6, carbs: 63, fat: 22, sodium: 740, keywords: ['french fries'] },
  { id: 'arbys-curly-fries-small', name: 'Curly Fries (small)', restaurant: "Arby's", category: 'snacks', serving: 'small', calories: 410, protein: 5, carbs: 49, fat: 22, sodium: 950, keywords: ['french fries'] },
  { id: 'sonic-tots-medium', name: 'Tots (medium)', restaurant: 'Sonic', category: 'snacks', serving: 'medium', calories: 390, protein: 4, carbs: 41, fat: 23, sodium: 780, keywords: ['tater tots'] },
  { id: 'sonic-corn-dog', name: 'Corn Dog', restaurant: 'Sonic', category: 'snacks', serving: '1 corn dog', calories: 230, protein: 6, carbs: 24, fat: 12, sodium: 510, keywords: ['hot dog'] },
  { id: 'dq-oreo-blizzard-small', name: 'Oreo Blizzard (small)', restaurant: 'Dairy Queen', category: 'snacks', serving: 'small', calories: 610, protein: 12, carbs: 90, fat: 23, sodium: 450, keywords: ['dessert', 'ice cream'] },
  { id: 'culvers-cheese-curds', name: 'Wisconsin Cheese Curds (regular)', restaurant: "Culver's", category: 'snacks', serving: 'regular', calories: 510, protein: 24, carbs: 38, fat: 29, sodium: 1380 },
  { id: 'auntie-annes-original', name: 'Original Pretzel', restaurant: "Auntie Anne's", category: 'snacks', serving: '1 pretzel', calories: 340, protein: 9, carbs: 72, fat: 5, sodium: 990 },

  // Signature items that round out each chain
  // McDonald's
  { id: 'mcd-double-qpc', name: 'Double Quarter Pounder with Cheese', restaurant: "McDonald's", category: 'sandwiches', serving: '1 burger', calories: 740, protein: 48, carbs: 43, fat: 42, sodium: 1360, keywords: ['burger'] },
  { id: 'mcd-double-cheeseburger', name: 'Double Cheeseburger', restaurant: "McDonald's", category: 'sandwiches', serving: '1 burger', calories: 440, protein: 25, carbs: 34, fat: 24, sodium: 1120, keywords: ['burger'] },
  { id: 'mcd-hamburger', name: 'Hamburger', restaurant: "McDonald's", category: 'sandwiches', serving: '1 burger', calories: 250, protein: 12, carbs: 30, fat: 9, sodium: 510, keywords: ['burger'] },
  { id: 'mcd-spicy-mccrispy', name: 'Spicy McCrispy', restaurant: "McDonald's", category: 'sandwiches', serving: '1 sandwich', calories: 530, protein: 27, carbs: 48, fat: 26, sodium: 1320, keywords: ['chicken sandwich'] },
  { id: 'mcd-nuggets-6', name: 'Chicken McNuggets (6 pc)', restaurant: "McDonald's", category: 'lunch', serving: '6 pieces', calories: 250, protein: 14, carbs: 15, fat: 15, sodium: 500, keywords: ['nuggets'] },
  { id: 'mcd-bec-biscuit', name: 'Bacon, Egg & Cheese Biscuit', restaurant: "McDonald's", category: 'breakfast', serving: '1 biscuit', calories: 460, protein: 17, carbs: 39, fat: 26, sodium: 1330 },
  { id: 'mcd-sausage-biscuit', name: 'Sausage Biscuit', restaurant: "McDonald's", category: 'breakfast', serving: '1 biscuit', calories: 460, protein: 12, carbs: 37, fat: 30, sodium: 1090 },
  { id: 'mcd-big-breakfast-hotcakes', name: 'Big Breakfast with Hotcakes', restaurant: "McDonald's", category: 'breakfast', serving: '1 platter', calories: 1340, protein: 36, carbs: 158, fat: 63, sodium: 2070, keywords: ['pancakes'] },
  { id: 'mcd-oatmeal', name: 'Fruit & Maple Oatmeal', restaurant: "McDonald's", category: 'breakfast', serving: '1 bowl', calories: 320, protein: 6, carbs: 64, fat: 4.5, sodium: 150 },
  { id: 'mcd-fries-large', name: 'World Famous Fries (large)', restaurant: "McDonald's", category: 'snacks', serving: 'large', calories: 480, protein: 7, carbs: 65, fat: 23, sodium: 400, keywords: ['french fries'] },
  { id: 'mcd-vanilla-cone', name: 'Vanilla Cone', restaurant: "McDonald's", category: 'snacks', serving: '1 cone', calories: 200, protein: 5, carbs: 33, fat: 5, sodium: 80, keywords: ['dessert', 'ice cream'] },
  { id: 'mcd-chocolate-shake', name: 'Chocolate Shake (medium)', restaurant: "McDonald's", category: 'snacks', serving: 'medium', calories: 650, protein: 15, carbs: 107, fat: 17, sodium: 310, keywords: ['dessert', 'milkshake'] },

  // Chick-fil-A
  { id: 'cfa-deluxe-sandwich', name: 'Deluxe Chicken Sandwich', restaurant: 'Chick-fil-A', category: 'sandwiches', serving: '1 sandwich', calories: 490, protein: 32, carbs: 43, fat: 21, sodium: 1710, keywords: ['chicken sandwich'] },
  { id: 'cfa-strips-3', name: 'Chick-n-Strips (3 ct)', restaurant: 'Chick-fil-A', category: 'lunch', serving: '3 strips', calories: 310, protein: 29, carbs: 16, fat: 14, sodium: 870, keywords: ['tenders'] },
  { id: 'cfa-cobb-salad', name: 'Cobb Salad (no dressing)', restaurant: 'Chick-fil-A', category: 'lunch', serving: '1 salad', calories: 530, protein: 40, carbs: 27, fat: 28, sodium: 1340, keywords: ['salad'] },
  { id: 'cfa-chick-n-minis-4', name: 'Chick-n-Minis (4 ct)', restaurant: 'Chick-fil-A', category: 'breakfast', serving: '4 minis', calories: 360, protein: 19, carbs: 41, fat: 13, sodium: 1060 },
  { id: 'cfa-hash-brown-scramble-burrito', name: 'Hash Brown Scramble Burrito', restaurant: 'Chick-fil-A', category: 'breakfast', serving: '1 burrito', calories: 700, protein: 34, carbs: 50, fat: 40, sodium: 1750 },
  { id: 'cfa-cookie', name: 'Chocolate Chunk Cookie', restaurant: 'Chick-fil-A', category: 'snacks', serving: '1 cookie', calories: 370, protein: 4, carbs: 49, fat: 17, sodium: 290, keywords: ['dessert'] },
  { id: 'cfa-icedream-cone', name: 'Icedream Cone', restaurant: 'Chick-fil-A', category: 'snacks', serving: '1 cone', calories: 180, protein: 5, carbs: 31, fat: 4, sodium: 90, keywords: ['dessert', 'ice cream'] },

  // Taco Bell
  { id: 'tb-doritos-locos', name: 'Nacho Cheese Doritos Locos Taco', restaurant: 'Taco Bell', category: 'lunch', serving: '1 taco', calories: 170, protein: 7, carbs: 13, fat: 10, sodium: 370 },
  { id: 'tb-soft-taco', name: 'Soft Taco', restaurant: 'Taco Bell', category: 'lunch', serving: '1 taco', calories: 180, protein: 9, carbs: 18, fat: 8, sodium: 500 },
  { id: 'tb-chalupa-supreme', name: 'Chalupa Supreme (beef)', restaurant: 'Taco Bell', category: 'lunch', serving: '1 chalupa', calories: 350, protein: 12, carbs: 32, fat: 20, sodium: 570 },
  { id: 'tb-burrito-supreme', name: 'Burrito Supreme (beef)', restaurant: 'Taco Bell', category: 'lunch', serving: '1 burrito', calories: 390, protein: 16, carbs: 52, fat: 14, sodium: 1160 },
  { id: 'tb-beefy-5-layer', name: 'Beefy 5-Layer Burrito', restaurant: 'Taco Bell', category: 'lunch', serving: '1 burrito', calories: 490, protein: 17, carbs: 65, fat: 18, sodium: 1290 },
  { id: 'tb-cheesy-bean-rice', name: 'Cheesy Bean and Rice Burrito', restaurant: 'Taco Bell', category: 'lunch', serving: '1 burrito', calories: 400, protein: 9, carbs: 56, fat: 16, sodium: 950 },
  { id: 'tb-mexican-pizza', name: 'Mexican Pizza', restaurant: 'Taco Bell', category: 'dinner', serving: '1 pizza', calories: 530, protein: 19, carbs: 51, fat: 27, sodium: 1000 },
  { id: 'tb-nacho-fries', name: 'Nacho Fries (regular)', restaurant: 'Taco Bell', category: 'snacks', serving: 'regular', calories: 350, protein: 4, carbs: 36, fat: 21, sodium: 790, keywords: ['french fries'] },
  { id: 'tb-chips-cheese', name: 'Chips and Nacho Cheese Sauce', restaurant: 'Taco Bell', category: 'snacks', serving: '1 order', calories: 220, protein: 3, carbs: 24, fat: 13, sodium: 280 },

  // Wendy's
  { id: 'wendys-daves-double', name: "Dave's Double", restaurant: "Wendy's", category: 'sandwiches', serving: '1 burger', calories: 810, protein: 50, carbs: 37, fat: 52, sodium: 1410, keywords: ['burger'] },
  { id: 'wendys-nuggets-10', name: 'Chicken Nuggets (10 pc)', restaurant: "Wendy's", category: 'lunch', serving: '10 pieces', calories: 430, protein: 23, carbs: 22, fat: 27, sodium: 900, keywords: ['nuggets'] },
  { id: 'wendys-honey-butter-biscuit', name: 'Honey Butter Chicken Biscuit', restaurant: "Wendy's", category: 'breakfast', serving: '1 biscuit', calories: 490, protein: 14, carbs: 48, fat: 27, sodium: 1040 },
  { id: 'wendys-fries-medium', name: 'Natural-Cut Fries (medium)', restaurant: "Wendy's", category: 'snacks', serving: 'medium', calories: 350, protein: 5, carbs: 47, fat: 16, sodium: 330, keywords: ['french fries'] },

  // Burger King
  { id: 'bk-double-whopper', name: 'Double Whopper', restaurant: 'Burger King', category: 'sandwiches', serving: '1 burger', calories: 980, protein: 56, carbs: 57, fat: 62, sodium: 1320, keywords: ['burger'] },
  { id: 'bk-impossible-whopper', name: 'Impossible Whopper', restaurant: 'Burger King', category: 'sandwiches', serving: '1 burger', calories: 670, protein: 32, carbs: 64, fat: 35, sodium: 1490, keywords: ['burger', 'plant based', 'vegetarian'] },
  { id: 'bk-fries-medium', name: 'French Fries (medium)', restaurant: 'Burger King', category: 'snacks', serving: 'medium', calories: 370, protein: 5, carbs: 53, fat: 17, sodium: 570, keywords: ['fries'] },
  { id: 'bk-onion-rings-medium', name: 'Onion Rings (medium)', restaurant: 'Burger King', category: 'snacks', serving: 'medium', calories: 410, protein: 5, carbs: 50, fat: 21, sodium: 740 },

  // Subway
  { id: 'subway-black-forest-ham-6', name: 'Black Forest Ham (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 480, protein: 25, carbs: 44, fat: 22, sodium: 1160, keywords: ['sub'] },
  { id: 'subway-rotisserie-chicken-6', name: 'Rotisserie-Style Chicken Fresh Fit (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 310, protein: 24, carbs: 40, fat: 6, sodium: 750, keywords: ['sub'] },
  { id: 'subway-cold-cut-combo-6', name: 'Cold Cut Combo (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 520, protein: 24, carbs: 43, fat: 28, sodium: 1290, keywords: ['sub'] },
  { id: 'subway-chicken-bacon-ranch-6', name: 'Chicken & Bacon Ranch (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 580, protein: 35, carbs: 44, fat: 29, sodium: 1230, keywords: ['sub'] },
  { id: 'subway-veggie-delite-6', name: 'Veggie Delite (6")', restaurant: 'Subway', category: 'sandwiches', serving: '6-inch sub', calories: 310, protein: 16, carbs: 40, fat: 10, sodium: 580, keywords: ['sub', 'vegetarian'] },

  // Chipotle
  { id: 'chipotle-steak-burrito', name: 'Steak Burrito (rice, black beans, salsa, cheese)', restaurant: 'Chipotle', category: 'dinner', serving: '1 burrito', calories: 945, protein: 47, carbs: 118, fat: 29, sodium: 2230 },
  { id: 'chipotle-carnitas-bowl', name: 'Carnitas Burrito Bowl (rice, black beans, salsa, cheese)', restaurant: 'Chipotle', category: 'lunch', serving: '1 bowl', calories: 685, protein: 41, carbs: 67, fat: 26, sodium: 1750 },
  { id: 'chipotle-sofritas-bowl', name: 'Sofritas Burrito Bowl (rice, black beans, salsa, cheese)', restaurant: 'Chipotle', category: 'lunch', serving: '1 bowl', calories: 625, protein: 26, carbs: 76, fat: 24, sodium: 1860, keywords: ['vegetarian', 'tofu'] },
  { id: 'chipotle-chicken-salad', name: 'Chicken Salad (fajita veggies, salsa, cheese)', restaurant: 'Chipotle', category: 'lunch', serving: '1 salad', calories: 340, protein: 39, carbs: 8, fat: 16, sodium: 1210, keywords: ['salad', 'low carb'] },

  // Starbucks
  { id: 'sbux-turkey-bacon-egg-white', name: 'Turkey Bacon, Cheddar & Egg White Sandwich', restaurant: 'Starbucks', category: 'breakfast', serving: '1 sandwich', calories: 260, protein: 17, carbs: 30, fat: 9, sodium: 600 },
  { id: 'sbux-classic-oatmeal', name: 'Rolled & Steel-Cut Oatmeal', restaurant: 'Starbucks', category: 'breakfast', serving: '1 bowl', calories: 160, protein: 5, carbs: 28, fat: 2.5, sodium: 125 },
  { id: 'sbux-eggs-cheese-protein-box', name: 'Eggs & Cheddar Protein Box', restaurant: 'Starbucks', category: 'lunch', serving: '1 box', calories: 470, protein: 23, carbs: 41, fat: 24, sodium: 490 },
  { id: 'sbux-chocolate-croissant', name: 'Chocolate Croissant', restaurant: 'Starbucks', category: 'snacks', serving: '1 croissant', calories: 300, protein: 5, carbs: 34, fat: 18, sodium: 300 },
  { id: 'sbux-banana-nut-bread', name: 'Banana Walnut & Pecan Loaf', restaurant: 'Starbucks', category: 'snacks', serving: '1 slice', calories: 380, protein: 6, carbs: 46, fat: 20, sodium: 300, keywords: ['banana bread'] },

  // Dunkin'
  { id: 'dunkin-bagel-cream-cheese', name: 'Everything Bagel with Cream Cheese', restaurant: "Dunkin'", category: 'breakfast', serving: '1 bagel', calories: 500, protein: 14, carbs: 69, fat: 17, sodium: 890 },
  { id: 'dunkin-avocado-toast', name: 'Avocado Toast', restaurant: "Dunkin'", category: 'breakfast', serving: '1 order', calories: 240, protein: 6, carbs: 34, fat: 11, sodium: 530 },
  { id: 'dunkin-hash-browns', name: 'Hash Browns (6 pc)', restaurant: "Dunkin'", category: 'snacks', serving: '6 pieces', calories: 110, protein: 1, carbs: 13, fat: 6, sodium: 360 },
  { id: 'dunkin-boston-kreme', name: 'Boston Kreme Donut', restaurant: "Dunkin'", category: 'snacks', serving: '1 donut', calories: 300, protein: 4, carbs: 38, fat: 15, sodium: 330, keywords: ['doughnut'] },
  { id: 'dunkin-munchkins-glazed-5', name: 'Glazed Munchkins (5)', restaurant: "Dunkin'", category: 'snacks', serving: '5 pieces', calories: 250, protein: 3, carbs: 33, fat: 12, sodium: 230, keywords: ['donut holes'] },

  // Popeyes
  { id: 'popeyes-spicy-chicken-sandwich', name: 'Spicy Chicken Sandwich', restaurant: 'Popeyes', category: 'sandwiches', serving: '1 sandwich', calories: 700, protein: 28, carbs: 50, fat: 42, sodium: 1470, keywords: ['chicken sandwich'] },
  { id: 'popeyes-spicy-breast', name: 'Spicy Chicken Breast', restaurant: 'Popeyes', category: 'dinner', serving: '1 piece', calories: 620, protein: 52, carbs: 17, fat: 30, sodium: 1780, keywords: ['fried chicken'] },
  { id: 'popeyes-red-beans-rice', name: 'Red Beans & Rice (regular)', restaurant: 'Popeyes', category: 'dinner', serving: 'regular', calories: 260, protein: 7, carbs: 29, fat: 16, sodium: 580 },
  { id: 'popeyes-cajun-fries', name: 'Cajun Fries (regular)', restaurant: 'Popeyes', category: 'snacks', serving: 'regular', calories: 270, protein: 3, carbs: 31, fat: 15, sodium: 620, keywords: ['french fries'] },
  { id: 'popeyes-biscuit', name: 'Buttermilk Biscuit', restaurant: 'Popeyes', category: 'snacks', serving: '1 biscuit', calories: 230, protein: 3, carbs: 24, fat: 14, sodium: 520 },

  // KFC
  { id: 'kfc-extra-crispy-breast', name: 'Extra Crispy Chicken Breast', restaurant: 'KFC', category: 'dinner', serving: '1 piece', calories: 530, protein: 35, carbs: 18, fat: 35, sodium: 1150, keywords: ['fried chicken'] },
  { id: 'kfc-pot-pie', name: 'Chicken Pot Pie', restaurant: 'KFC', category: 'dinner', serving: '1 pie', calories: 720, protein: 26, carbs: 60, fat: 41, sodium: 1750 },
  { id: 'kfc-chicken-sandwich', name: 'Classic Chicken Sandwich', restaurant: 'KFC', category: 'sandwiches', serving: '1 sandwich', calories: 650, protein: 34, carbs: 49, fat: 35, sodium: 1260, keywords: ['chicken sandwich'] },
  { id: 'kfc-mashed-potatoes', name: 'Mashed Potatoes & Gravy (individual)', restaurant: 'KFC', category: 'snacks', serving: 'individual', calories: 130, protein: 3, carbs: 20, fat: 4.5, sodium: 520 },
  { id: 'kfc-mac-cheese', name: 'Mac & Cheese (individual)', restaurant: 'KFC', category: 'snacks', serving: 'individual', calories: 140, protein: 5, carbs: 17, fat: 6, sodium: 590 },
  { id: 'kfc-coleslaw', name: 'Coleslaw (individual)', restaurant: 'KFC', category: 'snacks', serving: 'individual', calories: 170, protein: 1, carbs: 14, fat: 12, sodium: 180 },
  { id: 'kfc-biscuit', name: 'Biscuit', restaurant: 'KFC', category: 'snacks', serving: '1 biscuit', calories: 180, protein: 4, carbs: 22, fat: 8, sodium: 520 },

  // Panda Express
  { id: 'panda-mushroom-chicken', name: 'Mushroom Chicken', restaurant: 'Panda Express', category: 'dinner', serving: '1 entrée', calories: 220, protein: 13, carbs: 10, fat: 14, sodium: 760 },
  { id: 'panda-string-bean-chicken', name: 'String Bean Chicken Breast', restaurant: 'Panda Express', category: 'dinner', serving: '1 entrée', calories: 210, protein: 12, carbs: 13, fat: 12, sodium: 590 },
  { id: 'panda-white-rice', name: 'White Steamed Rice', restaurant: 'Panda Express', category: 'dinner', serving: '1 side', calories: 380, protein: 7, carbs: 87, fat: 0, sodium: 0 },
  { id: 'panda-super-greens', name: 'Super Greens', restaurant: 'Panda Express', category: 'dinner', serving: '1 side', calories: 90, protein: 6, carbs: 10, fat: 3, sodium: 260, keywords: ['vegetables'] },
  { id: 'panda-egg-roll', name: 'Chicken Egg Roll', restaurant: 'Panda Express', category: 'snacks', serving: '1 roll', calories: 200, protein: 6, carbs: 20, fat: 10, sodium: 390 },
  { id: 'panda-rangoon', name: 'Cream Cheese Rangoon (3)', restaurant: 'Panda Express', category: 'snacks', serving: '3 pieces', calories: 190, protein: 5, carbs: 24, fat: 8, sodium: 180 },

  // Panera Bread
  { id: 'panera-chicken-noodle-soup', name: 'Chicken Noodle Soup (bowl)', restaurant: 'Panera Bread', category: 'lunch', serving: '1 bowl', calories: 150, protein: 10, carbs: 16, fat: 5, sodium: 1240, keywords: ['soup'] },
  { id: 'panera-chocolate-chipper', name: 'Chocolate Chipper Cookie', restaurant: 'Panera Bread', category: 'snacks', serving: '1 cookie', calories: 390, protein: 4, carbs: 53, fat: 19, sodium: 290, keywords: ['dessert'] },

  // Five Guys
  { id: 'five-guys-hot-dog', name: 'Hot Dog', restaurant: 'Five Guys', category: 'lunch', serving: '1 hot dog', calories: 520, protein: 18, carbs: 40, fat: 35, sodium: 1130 },
  { id: 'five-guys-grilled-cheese', name: 'Grilled Cheese', restaurant: 'Five Guys', category: 'sandwiches', serving: '1 sandwich', calories: 470, protein: 11, carbs: 41, fat: 26, sodium: 715, keywords: ['vegetarian'] },
  { id: 'five-guys-little-fries', name: 'Little Fries', restaurant: 'Five Guys', category: 'snacks', serving: 'little', calories: 530, protein: 8, carbs: 72, fat: 23, sodium: 530, keywords: ['french fries'] },

  // In-N-Out
  { id: 'innout-protein-style', name: 'Double-Double Protein Style (lettuce wrap)', restaurant: 'In-N-Out', category: 'sandwiches', serving: '1 burger', calories: 460, protein: 30, carbs: 12, fat: 32, sodium: 1390, keywords: ['burger', 'low carb'] },
  { id: 'innout-animal-fries', name: 'Animal Style Fries', restaurant: 'In-N-Out', category: 'snacks', serving: '1 order', calories: 750, protein: 19, carbs: 54, fat: 42, sodium: 1100, keywords: ['french fries'] },

  // Whataburger
  { id: 'whataburger-patty-melt', name: 'Patty Melt', restaurant: 'Whataburger', category: 'sandwiches', serving: '1 sandwich', calories: 950, protein: 49, carbs: 51, fat: 61, sodium: 1920, keywords: ['burger'] },
  { id: 'whataburger-taquito', name: 'Bacon & Egg Taquito with Cheese', restaurant: 'Whataburger', category: 'breakfast', serving: '1 taquito', calories: 390, protein: 20, carbs: 30, fat: 21, sodium: 950 },

  // Raising Cane's
  { id: 'canes-box-combo', name: 'Box Combo (4 fingers, fries, toast, slaw, sauce)', restaurant: "Raising Cane's", category: 'dinner', serving: '1 combo', calories: 1390, protein: 62, carbs: 108, fat: 78, sodium: 2500, keywords: ['chicken fingers', 'tenders'] },
  { id: 'canes-texas-toast', name: 'Texas Toast', restaurant: "Raising Cane's", category: 'snacks', serving: '1 slice', calories: 140, protein: 4, carbs: 19, fat: 6, sodium: 280 },

  // Wingstop
  { id: 'wingstop-boneless-8', name: 'Boneless Wings, Original Hot (8)', restaurant: 'Wingstop', category: 'lunch', serving: '8 wings', calories: 640, protein: 40, carbs: 40, fat: 34, sodium: 2000, keywords: ['chicken wings'] },
  { id: 'wingstop-fries', name: 'Seasoned Fries (regular)', restaurant: 'Wingstop', category: 'snacks', serving: 'regular', calories: 390, protein: 7, carbs: 53, fat: 17, sodium: 1090, keywords: ['french fries'] },

  // Arby's
  { id: 'arbys-smokehouse-brisket', name: 'Smokehouse Brisket', restaurant: "Arby's", category: 'sandwiches', serving: '1 sandwich', calories: 600, protein: 34, carbs: 50, fat: 30, sodium: 1600 },
  { id: 'arbys-mozzarella-sticks', name: 'Mozzarella Sticks (4 pc)', restaurant: "Arby's", category: 'snacks', serving: '4 sticks', calories: 440, protein: 18, carbs: 38, fat: 24, sodium: 1170 },
  { id: 'arbys-potato-cakes', name: 'Potato Cakes (2 pc)', restaurant: "Arby's", category: 'snacks', serving: '2 cakes', calories: 250, protein: 2, carbs: 26, fat: 15, sodium: 470 },

  // Sonic
  { id: 'sonic-cheeseburger', name: 'SONIC Cheeseburger', restaurant: 'Sonic', category: 'sandwiches', serving: '1 burger', calories: 710, protein: 32, carbs: 50, fat: 43, sodium: 1260, keywords: ['burger'] },
  { id: 'sonic-chili-cheese-coney', name: 'Chili Cheese Coney', restaurant: 'Sonic', category: 'lunch', serving: '1 hot dog', calories: 470, protein: 18, carbs: 34, fat: 29, sodium: 1260, keywords: ['hot dog'] },

  // Dairy Queen
  { id: 'dq-chicken-strip-basket', name: 'Chicken Strip Basket (4 pc)', restaurant: 'Dairy Queen', category: 'dinner', serving: '1 basket', calories: 1010, protein: 44, carbs: 91, fat: 51, sodium: 2300, keywords: ['tenders'] },
  { id: 'dq-vanilla-cone-small', name: 'Vanilla Cone (small)', restaurant: 'Dairy Queen', category: 'snacks', serving: 'small', calories: 230, protein: 6, carbs: 38, fat: 7, sodium: 95, keywords: ['dessert', 'ice cream'] },
  { id: 'dq-dilly-bar', name: 'Dilly Bar', restaurant: 'Dairy Queen', category: 'snacks', serving: '1 bar', calories: 220, protein: 3, carbs: 23, fat: 13, sodium: 60, keywords: ['dessert', 'ice cream'] },

  // Jersey Mike's & Jimmy John's
  { id: 'jersey-mikes-17-philly', name: "#17 Mike's Famous Philly (regular)", restaurant: "Jersey Mike's", category: 'sandwiches', serving: 'regular sub', calories: 750, protein: 46, carbs: 74, fat: 30, sodium: 2170, keywords: ['sub', 'cheesesteak'] },
  { id: 'jimmy-johns-pepe', name: '#1 Pepe (8")', restaurant: "Jimmy John's", category: 'sandwiches', serving: '8-inch sub', calories: 590, protein: 30, carbs: 50, fat: 30, sodium: 1570, keywords: ['sub', 'ham'] },
  { id: 'jimmy-johns-vito', name: '#5 Vito (8")', restaurant: "Jimmy John's", category: 'sandwiches', serving: '8-inch sub', calories: 550, protein: 33, carbs: 51, fat: 24, sodium: 1880, keywords: ['sub', 'italian'] },

  // Carl's Jr., Culver's, Shake Shack, Jack in the Box
  { id: 'carls-western-bacon', name: 'Western Bacon Cheeseburger', restaurant: "Carl's Jr.", category: 'sandwiches', serving: '1 burger', calories: 770, protein: 35, carbs: 77, fat: 36, sodium: 1490, keywords: ['burger'] },
  { id: 'culvers-butterburger-double', name: 'ButterBurger Cheese (double)', restaurant: "Culver's", category: 'sandwiches', serving: '1 burger', calories: 690, protein: 40, carbs: 39, fat: 41, sodium: 1110, keywords: ['burger'] },
  { id: 'culvers-crinkle-fries', name: 'Crinkle Cut Fries (regular)', restaurant: "Culver's", category: 'snacks', serving: 'regular', calories: 360, protein: 4, carbs: 45, fat: 18, sodium: 310, keywords: ['french fries'] },
  { id: 'shake-shack-smokeshack', name: 'SmokeShack', restaurant: 'Shake Shack', category: 'sandwiches', serving: '1 burger', calories: 600, protein: 36, carbs: 28, fat: 38, sodium: 1880, keywords: ['burger', 'bacon'] },
  { id: 'jitb-sourdough-jack', name: 'Sourdough Jack', restaurant: 'Jack in the Box', category: 'sandwiches', serving: '1 burger', calories: 690, protein: 31, carbs: 38, fat: 46, sodium: 1290, keywords: ['burger'] },
  { id: 'jitb-egg-rolls-3', name: 'Jumbo Egg Rolls (3)', restaurant: 'Jack in the Box', category: 'snacks', serving: '3 rolls', calories: 570, protein: 21, carbs: 60, fat: 30, sodium: 1470 },

  // Pizza chains
  { id: 'pizzahut-pepperoni-pan-slice', name: 'Pepperoni Pizza (large, pan)', restaurant: 'Pizza Hut', category: 'dinner', serving: '1 slice', calories: 340, protein: 13, carbs: 30, fat: 19, sodium: 690, keywords: ['pizza'] },
  { id: 'pizzahut-breadstick', name: 'Breadstick', restaurant: 'Pizza Hut', category: 'snacks', serving: '1 stick', calories: 140, protein: 4, carbs: 19, fat: 5, sodium: 250 },
  { id: 'papa-johns-cheese-slice', name: 'Cheese Pizza (large, original crust)', restaurant: "Papa John's", category: 'dinner', serving: '1 slice', calories: 300, protein: 12, carbs: 37, fat: 11, sodium: 700, keywords: ['pizza'] },
  { id: 'little-caesars-cheese-slice', name: 'Classic Cheese Pizza (large)', restaurant: 'Little Caesars', category: 'dinner', serving: '1 slice', calories: 250, protein: 11, carbs: 32, fat: 9, sodium: 420, keywords: ['pizza'] },
  { id: 'little-caesars-crazy-bread', name: 'Crazy Bread', restaurant: 'Little Caesars', category: 'snacks', serving: '1 stick', calories: 100, protein: 3, carbs: 15, fat: 3, sodium: 150, keywords: ['breadstick'] },

  // Bakery & snack chains
  { id: 'krispy-kreme-chocolate-iced', name: 'Chocolate Iced Glazed Doughnut', restaurant: 'Krispy Kreme', category: 'snacks', serving: '1 doughnut', calories: 240, protein: 3, carbs: 33, fat: 11, sodium: 95, keywords: ['donut'] },
  { id: 'bojangles-bo-berry-biscuit', name: 'Bo-Berry Biscuit', restaurant: 'Bojangles', category: 'breakfast', serving: '1 biscuit', calories: 370, protein: 5, carbs: 49, fat: 17, sodium: 720 },
  { id: 'auntie-annes-cinnamon-sugar', name: 'Cinnamon Sugar Pretzel', restaurant: "Auntie Anne's", category: 'snacks', serving: '1 pretzel', calories: 470, protein: 8, carbs: 84, fat: 12, sodium: 400 },
  { id: 'auntie-annes-pretzel-dog', name: 'Original Pretzel Dog', restaurant: "Auntie Anne's", category: 'lunch', serving: '1 pretzel dog', calories: 400, protein: 12, carbs: 38, fat: 22, sodium: 820, keywords: ['hot dog'] },
  { id: 'sweetgreen-kale-caesar', name: 'Kale Caesar', restaurant: 'Sweetgreen', category: 'lunch', serving: '1 bowl', calories: 545, protein: 41, carbs: 18, fat: 35, sodium: 1549, keywords: ['salad'] },
];

export const FAST_FOOD_ITEMS: FastFoodItem[] = [...CORE_FAST_FOOD_ITEMS, ...MORE_FAST_FOOD_ITEMS, ...FULL_FAST_FOOD_ITEMS, ...ASIAN_FAST_FOOD_ITEMS, ...CAFE_FAST_FOOD_ITEMS, ...MORE_PLACES_FAST_FOOD_ITEMS, ...CARIBBEAN_FAST_FOOD_ITEMS, ...FLORIDA_FAST_FOOD_ITEMS, ...SOUTHEAST_FAST_FOOD_ITEMS, ...CULTURAL_FAST_FOOD_ITEMS, ...DESSERT_FAST_FOOD_ITEMS, ...CASUAL_MORE_FAST_FOOD_ITEMS, ...STEAKHOUSE_FAST_FOOD_ITEMS, ...BRUNCH_TAPAS_FAST_FOOD_ITEMS, ...BAGEL_FAST_FOOD_ITEMS, ...FLORIDA_LOCALS_FAST_FOOD_ITEMS, ...MORE_LOCALS_FAST_FOOD_ITEMS, ...CASUAL_LOCALS_FAST_FOOD_ITEMS, ...CHAINS_MORE_FAST_FOOD_ITEMS, ...SPANISH_FAST_FOOD_ITEMS, ...FRANCHISE_FAST_FOOD_ITEMS, ...NATIONWIDE_FAST_FOOD_ITEMS, ...KNOWN_CHAINS_FAST_FOOD_ITEMS, ...REGIONAL_FAVORITES_FAST_FOOD_ITEMS, ...ORLANDO_LOCALS_FAST_FOOD_ITEMS, ...AMERICAN_ICONS_FAST_FOOD_ITEMS, ...ORLANDO_EATS_FAST_FOOD_ITEMS, ...ORLANDO_FAVORITES_FAST_FOOD_ITEMS, ...LATEST_FAST_FOOD_ITEMS, ...RISING_FAST_FOOD_ITEMS, ...REFRESH_FAST_FOOD_ITEMS, ...REFRESH2_FAST_FOOD_ITEMS, ...REFRESH3_FAST_FOOD_ITEMS, ...POPULAR_ADDS_FAST_FOOD_ITEMS];

export const FAST_FOOD_RESTAURANTS: string[] = Array.from(new Set(FAST_FOOD_ITEMS.map((item) => item.restaurant))).sort(
  (a, b) => a.localeCompare(b)
);

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function compact(text: string): string {
  return normalize(text).replace(/ /g, '');
}

const SEARCH_ALIASES: Record<string, string> = {
  lagrandra: 'la granja',
  lagranja: 'la granja',
  tropicalpollo: 'pollo tropical',
  pollotropical: 'pollo tropical',
  trueisland: 'true island grille',
  trueislandgrille: 'true island grille',
  truisland: 'true island grille',
  tasteofjamaica: 'taste of jamaica',
  tastejamaica: 'taste of jamaica',
  caribbeansunshine: 'caribbean sunshine bakery',
  sunshinebakery: 'caribbean sunshine bakery',
  misslilys: "miss lily's",
  misslily: "miss lily's",
  jerkatnite: 'jerk at nite',
  jerknite: 'jerk at nite',
  jerkking: 'jerk king',
  jagrill: "ja' grill",
  jaggrill: "ja' grill",
  jerkshack: 'the jerk shack',
  thejerkshack: 'the jerk shack',
  jamaicanjerkbiz: 'jamaican jerk biz',
  jerkbiz: 'jamaican jerk biz',
  marksjamaican: "mark's jamaican bar & grill",
  marksjamaicangrille: "mark's jamaican bar & grill",
  marksjamaicanbar: "mark's jamaican bar & grill",
  marksgrill: "mark's jamaican bar & grill",
  marksgrille: "mark's jamaican bar & grill",
  markgrille: "mark's jamaican bar & grill",
  markgrill: "mark's jamaican bar & grill",
  negriljamaican: 'negril jamaican restaurant',
  negrilrestaurant: 'negril jamaican restaurant',
  negrileats: 'negril jamaican eatery',
  negrileatery: 'negril jamaican eatery',
  scotchbonnet: 'scotch bonnet kitchen',
  scotchbonnetkitchen: 'scotch bonnet kitchen',
  reggaepot: 'reggae pot',
  islandspice: 'island spice',
  peppersjamaican: 'peppers jamaican',
  peppersla: 'peppers jamaican',
  boukas: "bouka's jamaican restaurant",
  boukasjamaican: "bouka's jamaican restaurant",
  potwah: 'potwah jamaican cuisine',
  potwahjamaican: 'potwah jamaican cuisine',
  charleys: "charley's",
  charley: "charley's",
  bulla: 'bulla gastrobar',
  bullagastrobar: 'bulla gastrobar',
  jaleo: 'jaleo',
  joseandres: 'jaleo',
  teleferic: 'teleferic barcelona',
  telefericbarcelona: 'teleferic barcelona',
  barcelona: 'barcelona wine bar',
  barcelonawinebar: 'barcelona wine bar',
  barcelonawine: 'barcelona wine bar',
  boqueria: 'boqueria',
  santiagos: 'santiagos bodega',
  santiagosbodega: 'santiagos bodega',
  columbiarestaurant: 'columbia restaurant',
  columbia: 'columbia restaurant',
  bucees: "buc-ee's",
  bucee: "buc-ee's",
  llhawaiian: 'l l hawaiian',
  landl: 'l l hawaiian',
  ll: 'l l hawaiian',
  aw: 'a w',
  cfa: 'chick fil a',
  chickfila: 'chick fil a',
  mcd: "mcdonald's",
  mcdonalds: "mcdonald's",
  innout: 'in n out',
  wendys: "wendy's",
  dunkin: 'dunkin',
  canes: 'raising canes',
  panda: 'panda express',
  '711': '7 eleven',
  seveneleven: '7 eleven',
  kkc: 'krispy krunchy chicken',
  abp: 'au bon pain',
  rubytuesdays: 'ruby tuesday',
  raisingcanes: 'raising canes',
  skyline: 'skyline chili',
  tgif: "tgi friday's",
  fridays: "tgi friday's",
  hawkers: 'hawkers',
  hawkersasian: 'hawkers',
  pfchangs: "p f chang's",
  pfchang: "p f chang's",
  teriyakimadness: 'teriyaki madness',
  waba: 'waba grill',
  wabagrill: 'waba grill',
  yoshinoya: 'yoshinoya',
  sarku: 'sarku japan',
  sarkujapan: 'sarku japan',
  huhot: 'huhot',
  manchuwok: 'manchu wok',
  wowbao: 'wow bao',
  tokyojoes: "tokyo joe's",
  leeannchin: 'leeann chin',
  leeann: 'leeann chin',
  bolay: 'bolay',
  firehouse: 'firehouse subs',
  firehousesubs: 'firehouse subs',
  texasroadhouse: 'texas roadhouse',
  txrh: 'texas roadhouse',
  roadhouse: 'texas roadhouse',
  peets: 'peets coffee',
  peetscoffee: 'peets coffee',
  scooters: 'scooters coffee',
  scooterscoffee: 'scooters coffee',
  '7brew': '7 brew',
  sevenbrew: '7 brew',
  caribou: 'caribou coffee',
  coffeebean: 'the coffee bean tea leaf',
  cbtl: 'the coffee bean tea leaf',
  redlobster: 'red lobster',
  firstwatch: 'first watch',
  carrabbas: 'carrabbas italian grill',
  bjs: 'bjs restaurant brewhouse',
  bjsrestaurant: 'bjs restaurant brewhouse',
  pizookie: 'bjs restaurant brewhouse',
  cpk: 'california pizza kitchen',
  californiapizza: 'california pizza kitchen',
  famousdaves: 'famous daves',
  bobevans: 'bob evans',
  logans: 'logans roadhouse',
  logansroadhouse: 'logans roadhouse',
  benandjerrys: 'ben jerrys',
  benjerrys: 'ben jerrys',
  kingston5: 'kingston 5',
  kingston: 'kingston 5',
  singhs: 'singhs roti shop',
  singhsroti: 'singhs roti shop',
  juici: 'juici patties',
  juicypatties: 'juici patties',
  juicypattie: 'juici patties',
  charliespastries: 'charlies pastries',
  charliespatties: 'charlies pastries',
  bahamabreeze: 'bahama breeze',
  bahama: 'bahama breeze',
  islandgrille: 'bahama breeze',
  peppas: 'peppas jerk chicken',
  peppasjerk: 'peppas jerk chicken',
  peppajerk: 'peppas jerk chicken',
  chefcreole: 'chef creole',
  creole: 'chef creole',
  zaza: 'zaza cuban comfort',
  zazacuban: 'zaza cuban comfort',
  zara: 'zaza cuban comfort',
  zaracuban: 'zaza cuban comfort',
  freshkitchen: 'fresh kitchen',
  fk: 'fresh kitchen',
  tomasino: 'tomasinos pizza',
  tomasinos: 'tomasinos pizza',
  tommasino: 'tomasinos pizza',
  tommasinos: 'tomasinos pizza',
  valdiano: 'pizzeria valdiano',
  valdianos: 'pizzeria valdiano',
  pizzeriavaldiano: 'pizzeria valdiano',
  sonnys: 'sonnys bbq',
  sonnysbbq: 'sonnys bbq',
  sonnysbarbecue: 'sonnys bbq',
  pdq: 'pdq',
  millers: 'millers ale house',
  millersalehouse: 'millers ale house',
  alehouse: 'millers ale house',
  bonefish: 'bonefish grill',
  bonefishgrill: 'bonefish grill',
  bibibop: 'bibibop',
  bibi: 'bibibop',
  nandos: 'nandos peri peri',
  nando: 'nandos peri peri',
  periperi: 'nandos peri peri',
  lees: 'lees sandwiches',
  leessandwiches: 'lees sandwiches',
  banhmi: 'lees sandwiches',
  nothingbundt: 'nothing bundt cakes',
  nothingbundtcakes: 'nothing bundt cakes',
  bundt: 'nothing bundt cakes',
  bundtini: 'nothing bundt cakes',
  bundtlet: 'nothing bundt cakes',
  insomnia: 'insomnia cookies',
  insomniacookies: 'insomnia cookies',
  yogurtland: 'yogurtland',
  menchies: 'menchies',
  andys: 'andys frozen custard',
  andysfrozencustard: 'andys frozen custard',
  duckdonuts: 'duck donuts',
  duck: 'duck donuts',
  cinnabon: 'cinnabon',
  cinnabun: 'cinnabon',
  cinnabuns: 'cinnabon',
  cinnabonroll: 'cinnabon',
  cinnamonroll: 'cinnabon',
  legends: 'legends caribbean shack',
  legendsresto: 'legends caribbean shack',
  legendsrestolounge: 'legends caribbean shack',
  legendsrestoandlounge: 'legends caribbean shack',
  legendsrestaurant: 'legends caribbean shack',
  legendsrestaurantbar: 'legends caribbean shack',
  legendsrestaurantandbar: 'legends caribbean shack',
  legendsristorante: 'legends caribbean shack',
  legendsristorantebar: 'legends caribbean shack',
  legendsristoranteandbar: 'legends caribbean shack',
  legendsrestorantie: 'legends caribbean shack',
  legendsrestorantiebar: 'legends caribbean shack',
  legendsrestorantieandbar: 'legends caribbean shack',
  legendsbar: 'legends caribbean shack',
  legendsshack: 'legends caribbean shack',
  caribbeanshack: 'legends caribbean shack',
  takocheena: 'tako cheena',
  gringos: 'gringos locos',
  shinjung: 'shin jung korean bbq',
  hamburgermarys: 'hamburger marys',
  fordsgarage: 'fords garage',
  olered: 'ole red orlando',
  roccos: 'roccos tacos tequila bar',
  roccostacos: 'roccos tacos tequila bar',
  cubalibre: 'cuba libre restaurant rum bar',
  johnnysfillinstation: 'johnnys fillin station',
  littlehaiti: 'little haiti pate kode',
  bonappetit: 'bon appetit grill',
  cilantrillo: 'el cilantrillo restaurant',
  elcilantrillo: 'el cilantrillo restaurant',
  toritori: 'tori tori',
  chengdu: 'taste of chengdu',
  tasteofchengdu: 'taste of chengdu',
  lamsgarden: 'lams garden',
  redpanda: 'red panda noodle',
  koreahouse: 'korea house orlando',
  banhmiboy: 'banh mi boy',
  kaikai: 'kai kai bbq dumplings',
  greekcorner: 'the greek corner',
  mykonos: 'mykonos authentic greek cuisine',
  ontheborder: 'on the border',
  otb: 'on the border',
  reelfish: 'reel fish coastal kitchen bar',
  flanigans: 'flanigans seafood bar grill',
  briarpatch: 'briarpatch restaurant',
  hamiltons: 'hamiltons kitchen',
  willieboys: 'willieboys bbq',
  jeffsbagelrun: 'jeffs bagel run',
  jadore: 'jadore the french bakery',
  nekter: 'nekter juice bar',
  jeremiahs: 'jeremiahs italian ice',
  crispandgreen: 'crisp green',
  truefood: 'true food kitchen',
  baddaddys: 'bad daddys burger bar',
  grimaldis: 'grimaldis pizzeria',
  saltydonut: 'the salty donut',
};

function expandSearchQuery(query: string): string {
  let spaced = normalize(query);
  const collapsed = compact(query);
  const exact = SEARCH_ALIASES[collapsed];
  if (exact) return normalize(exact);
  for (const [alias, canonical] of Object.entries(SEARCH_ALIASES)) {
    if (spaced.split(' ').includes(alias)) {
      spaced = spaced.replace(new RegExp(`\\b${alias}\\b`, 'g'), canonical);
    }
  }
  return spaced;
}

function restaurantNameParts(name: string): { norm: string; compact: string; words: string[] } {
  const norm = normalize(name);
  return { norm, compact: compact(name), words: norm.split(' ').filter(Boolean) };
}

/** Name contains the word from the start of one of its words, so "oxtail" never matches "Foxtail". */
function nameHasWord(parts: { words: string[] }, word: string): boolean {
  const target = compact(word);
  return parts.words.some((_, index) => parts.words.slice(index).join('').startsWith(target));
}

/** Restaurants whose name is the whole query (or an alias for it). */
let namedPlaceIndex: Map<string, string> | null = null;
// One-word place names that are also everyday words ("kaya toast", "pressed juice").
const AMBIGUOUS_PLACE_WORDS = new Set(['kaya', 'dig', 'husk', 'pressed', 'sprinkles', 'swig', 'prato', 'norms', 'lineage', 'hawkers', 'eureka']);

/** Catalog places named word-for-word somewhere in free text ("oxtail from legends", "five guys burger"). */
export function restaurantsNamedIn(text: string): string[] {
  if (!namedPlaceIndex) {
    namedPlaceIndex = new Map();
    const byNorm = new Map(FAST_FOOD_RESTAURANTS.map((name) => [normalize(name), name]));
    for (const name of FAST_FOOD_RESTAURANTS) {
      if (!AMBIGUOUS_PLACE_WORDS.has(compact(name))) namedPlaceIndex.set(compact(name), name);
    }
    for (const [alias, canonical] of Object.entries(SEARCH_ALIASES)) {
      const name = byNorm.get(normalize(canonical));
      // Search aliases include food phrases ("cinnamon roll" for Cinnabon); only nicknames that keep the name count here.
      const leadWord = name ? compact(normalize(name).split(' ').find((word) => word !== 'the') || '') : '';
      if (name && leadWord.length >= 3 && alias.includes(leadWord) && !namedPlaceIndex.has(alias)) {
        namedPlaceIndex.set(alias, name);
      }
    }
  }
  const words = normalize(text).split(' ').filter(Boolean);
  const found = new Set<string>();
  for (let start = 0; start < words.length; start++) {
    for (let length = 1; length <= 6 && start + length <= words.length; length++) {
      const span = words.slice(start, start + length).join('');
      const name = span.length >= 3 ? namedPlaceIndex.get(span) : undefined;
      if (name) found.add(name);
    }
  }
  return Array.from(found);
}

export function matchFastFoodRestaurants(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  // "caribbean" / "jamaican" / "haitian" → all catalog Caribbean places (nationwide browse)
  const cuisine = cuisineFromSearchQuery(trimmed);
  if (cuisine) {
    return restaurantsForCuisine(cuisine, FAST_FOOD_RESTAURANTS);
  }

  const expanded = expandSearchQuery(trimmed);
  const qNorm = normalize(trimmed);
  const qComp = compact(trimmed);
  const expComp = compact(expanded);
  const queryWords = expanded.split(' ').filter((word) => word.length > 1);

  const exact: string[] = [];
  const named: string[] = [];
  for (const restaurant of FAST_FOOD_RESTAURANTS) {
    const parts = restaurantNameParts(restaurant);
    if (parts.compact === qComp || parts.compact === expComp || parts.norm === qNorm || parts.norm === expanded) {
      exact.push(restaurant);
      continue;
    }
    if (queryWords.length > 0 && queryWords.every((word) => nameHasWord(parts, word))) {
      named.push(restaurant);
    }
  }
  if (exact.length) return exact;
  if (named.length > 0 && named.length <= 4) return named;
  if (qComp.length >= 4) {
    const prefix = FAST_FOOD_RESTAURANTS.filter((restaurant) => {
      const parts = restaurantNameParts(restaurant);
      return parts.compact.startsWith(qComp) || parts.norm.startsWith(qNorm);
    });
    if (prefix.length > 0 && prefix.length <= 4) return prefix;
  }
  return [];
}

/** Restaurant names to offer while the user is still typing. */
export function suggestFastFoodRestaurants(query: string, limit = 6): string[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const cuisine = cuisineFromSearchQuery(trimmed);
  if (cuisine) {
    return restaurantsForCuisine(cuisine, FAST_FOOD_RESTAURANTS).slice(0, Math.max(limit, 12));
  }
  const exact = matchFastFoodRestaurants(trimmed);
  if (exact.length) return exact.slice(0, limit);

  const expanded = expandSearchQuery(trimmed);
  const qNorm = normalize(trimmed);
  const qComp = compact(trimmed);
  const expNorm = normalize(expanded);
  const expComp = compact(expanded);
  if (qComp.length < 2 && expComp.length < 2) return [];

  const scored: { name: string; score: number }[] = [];
  for (const restaurant of FAST_FOOD_RESTAURANTS) {
    const parts = restaurantNameParts(restaurant);
    let score = 0;
    if (parts.compact.startsWith(qComp) || parts.compact.startsWith(expComp) || parts.norm.startsWith(qNorm) || parts.norm.startsWith(expNorm)) {
      score = 3;
    } else if (parts.words.some((word) => word.startsWith(qNorm) || word.startsWith(expNorm))) {
      score = 2;
    } else if (qComp.length >= 4 && (nameHasWord(parts, qNorm) || nameHasWord(parts, expNorm))) {
      score = 1;
    }
    if (score) scored.push({ name: restaurant, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map((entry) => entry.name);
}

function leftoverFoodWords(query: string, restaurants: string[]): string[] {
  const words = Array.from(new Set(expandSearchQuery(query).split(' ').filter((word) => word.length > 1)));
  if (restaurants.length === 0) return words;
  return words.filter((word) => {
    return !restaurants.some((restaurant) => nameHasWord(restaurantNameParts(restaurant), word));
  });
}

/** "fries" means the dish, even though Hwy 55 Burgers Shakes & Fries has it in its name. */
function isDishName(query: string, places: string[]): boolean {
  const dish = normalize(query);
  if (!dish || !places.length || places.some((place) => normalize(place).startsWith(dish))) return false;
  const servedAt = new Set(FAST_FOOD_ITEMS.filter((item) => ` ${normalize(item.name)} `.includes(` ${dish} `)).map((item) => item.restaurant));
  return servedAt.size >= 5;
}

export function searchFastFood(
  query: string,
  category: FastFoodCategory | 'all' = 'all',
  restaurant: string | 'all' = 'all'
): FastFoodItem[] {
  const matchedPlaces = matchFastFoodRestaurants(query);
  const placeHits = isDishName(query, matchedPlaces) ? [] : matchedPlaces;
  const foodWords = leftoverFoodWords(query, placeHits);
  const uniqueWords = foodWords.length > 0
    ? foodWords
    : placeHits.length === 0
      ? Array.from(new Set(expandSearchQuery(query).split(' ').filter((word) => word.length > 1)))
      : [];

  const restaurantFilter =
    restaurant !== 'all' && !(placeHits.length > 0 && !placeHits.includes(restaurant))
      ? restaurant
      : 'all';

  return FAST_FOOD_ITEMS.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (restaurantFilter !== 'all' && item.restaurant !== restaurantFilter) return false;
    if (placeHits.length && !foodWords.length) return placeHits.includes(item.restaurant);
    if (placeHits.length && foodWords.length) {
      if (!placeHits.includes(item.restaurant)) return false;
    }
    if (uniqueWords.length === 0) return true;
    const haystack = normalize([item.name, item.category, ...(item.keywords || [])].join(' '));
    const haystackCompact = compact(haystack);
    const placeParts = restaurantNameParts(item.restaurant);
    return uniqueWords.every((word) => haystack.includes(word) || haystackCompact.includes(compact(word)) || nameHasWord(placeParts, word));
  });
}
