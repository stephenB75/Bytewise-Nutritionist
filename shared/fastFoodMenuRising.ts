import type { FastFoodCategory, FastFoodItem } from './fastFoodMenu';

/**
 * Growing chains and Florida favorites not otherwise in the catalog.
 * Published nutrition: Chicken Guy! (chickenguy.com 2026), True Food Kitchen (Summer 2026 guide),
 * Flower Child (Oct 2026 sheet), CRISP & GREEN (Fall/Winter 2026), Nékter (2026 nutrition guide).
 * Jeremiah's publishes calorie ranges only, and the remaining places publish nothing, so those
 * items are tagged 'estimated' from comparable recipes and portions.
 */
const item = (
  id: string,
  name: string,
  restaurant: string,
  category: FastFoodCategory,
  serving: string,
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
  sodium: number,
  keywords: string[] = [],
): FastFoodItem => ({ id, name, restaurant, category, serving, calories, protein, carbs, fat, sodium, keywords });

const estimate = (...args: Parameters<typeof item>): FastFoodItem => {
  const built = item(...args);
  return { ...built, keywords: [...(built.keywords || []), 'estimated'] };
};

export const RISING_FAST_FOOD_ITEMS: FastFoodItem[] = [
  // ——— Chicken Guy! ———
  item('chickenguy-og', 'The OG Sandwich', 'Chicken Guy!', 'sandwiches', '1 sandwich', 730, 36, 63, 38, 1820, ['chicken sandwich', 'guy fieri']),
  item('chickenguy-cg-classic', 'CG Classic Sandwich', 'Chicken Guy!', 'sandwiches', '1 sandwich', 750, 37, 67, 38, 1830, ['chicken sandwich', 'guy fieri']),
  item('chickenguy-bourbon-bbq', 'Bourbon Brown Sugar BBQ Sandwich', 'Chicken Guy!', 'sandwiches', '1 sandwich', 790, 41, 68, 39, 2710, ['chicken sandwich', 'bbq']),
  item('chickenguy-hot-honey', 'Hot Honey Tender Sandwich', 'Chicken Guy!', 'sandwiches', '1 sandwich', 760, 37, 85, 31, 2430, ['chicken sandwich', 'spicy']),
  item('chickenguy-buffalo-mac', 'Buffalo Mac & Cheese Chicken', 'Chicken Guy!', 'lunch', '1 order', 930, 47, 84, 45, 2160, ['mac and cheese', 'buffalo']),
  item('chickenguy-tenders-3', 'Fried Chicken Tenders (3 pc)', 'Chicken Guy!', 'lunch', '3 tenders', 530, 44, 32, 26, 1350, ['chicken tenders', 'strips']),
  item('chickenguy-tenders-5', 'Fried Chicken Tenders (5 pc)', 'Chicken Guy!', 'lunch', '5 tenders', 890, 74, 53, 43, 2250, ['chicken tenders', 'strips']),
  item('chickenguy-grilled-tenders-3', 'Grilled Chicken Tenders (3 pc)', 'Chicken Guy!', 'lunch', '3 tenders', 200, 43, 4, 1.5, 1360, ['grilled chicken']),
  item('chickenguy-dumplings', 'Fried Chicken Dumplings', 'Chicken Guy!', 'snacks', '1 order', 860, 35, 80, 41, 3010, ['dumplings']),
  item('chickenguy-fries', 'French Fries', 'Chicken Guy!', 'snacks', '1 order', 240, 4, 36, 9, 640, ['fries']),

  // ——— True Food Kitchen ———
  item('tfk-ancient-grains-bowl', 'Ancient Grains Bowl', 'True Food Kitchen', 'lunch', '1 bowl', 620, 13, 56, 42, 1330, ['grain bowl', 'vegan']),
  item('tfk-teriyaki-quinoa-bowl', 'Teriyaki Quinoa Bowl', 'True Food Kitchen', 'lunch', '1 bowl', 510, 12, 77, 21, 850, ['quinoa', 'vegan']),
  item('tfk-korean-noodle-bowl', 'Korean Noodle Bowl', 'True Food Kitchen', 'dinner', '1 bowl', 540, 13, 93, 16, 1710, ['noodles']),
  item('tfk-panang-curry', 'Spicy Panang Curry Bowl', 'True Food Kitchen', 'dinner', '1 bowl', 780, 11, 128, 27, 1750, ['curry', 'rice']),
  item('tfk-pepperoni-pizza', 'Pepperoni Pizza', 'True Food Kitchen', 'dinner', '1 pizza', 1070, 46, 129, 38, 2270, ['pizza']),
  item('tfk-margherita-pizza', 'Margherita Pizza', 'True Food Kitchen', 'dinner', '1 pizza', 920, 38, 129, 26, 1660, ['pizza']),
  item('tfk-grass-fed-burger', 'Grass-Fed Burger', 'True Food Kitchen', 'sandwiches', '1 burger (no side)', 890, 57, 68, 47, 2340, ['burger']),
  item('tfk-turkey-burger', 'Turkey Burger', 'True Food Kitchen', 'sandwiches', '1 burger (no side)', 600, 43, 35, 33, 1260, ['burger', 'turkey']),
  item('tfk-chicken-sandwich', 'TFK Classic Chicken Sandwich', 'True Food Kitchen', 'sandwiches', '1 sandwich', 860, 45, 85, 33, 1350, ['chicken sandwich']),
  item('tfk-tuscan-kale-salad', 'Organic Tuscan Kale Salad', 'True Food Kitchen', 'lunch', '1 salad', 430, 11, 19, 36, 870, ['salad', 'kale']),
  item('tfk-chopped-salad', 'Chopped Salad', 'True Food Kitchen', 'lunch', '1 salad', 640, 15, 72, 36, 470, ['salad']),
  item('tfk-edamame-dumplings', 'Edamame Dumplings', 'True Food Kitchen', 'snacks', '1 order', 430, 20, 32, 27, 1190, ['dumplings']),
  item('tfk-charred-cauliflower', 'Charred Cauliflower', 'True Food Kitchen', 'snacks', '1 order', 420, 10, 24, 35, 1570, ['cauliflower']),

  // ——— Flower Child ———
  item('flowerchild-mother-earth', 'Mother Earth Bowl', 'Flower Child', 'lunch', '1 bowl', 560, 12, 68, 28, 1520, ['grain bowl', 'vegan']),
  item('flowerchild-forbidden-rice', 'Forbidden Rice Bowl', 'Flower Child', 'lunch', '1 bowl', 670, 12, 85, 33, 960, ['rice bowl', 'vegan']),
  item('flowerchild-chicken-enchiladas', 'Chicken Enchiladas', 'Flower Child', 'dinner', '1 plate', 810, 47, 47, 50, 2310, ['enchiladas']),
  item('flowerchild-yakisoba', 'Chicken Yakisoba Noodles', 'Flower Child', 'dinner', '1 bowl', 770, 52, 77, 29, 1850, ['noodles']),
  item('flowerchild-miso-salmon', 'Miso Glazed Salmon', 'Flower Child', 'dinner', '1 plate', 560, 26, 76, 17, 1870, ['salmon']),
  item('flowerchild-tuna-poke', 'Yellowfin Tuna Poke', 'Flower Child', 'lunch', '1 bowl', 740, 39, 88, 26, 1400, ['poke', 'tuna']),
  item('flowerchild-peruvian-beef', 'Peruvian Braised Beef', 'Flower Child', 'dinner', '1 plate', 570, 32, 70, 19, 1170, ['beef']),

  // ——— CRISP & GREEN ———
  item('crispgreen-bold-buffalo', 'Bold & Buffalo Salad', 'Crisp & Green', 'lunch', '1 salad', 500, 33, 36, 26, 1300, ['salad', 'buffalo chicken']),
  item('crispgreen-greek-out', 'Greek Out! Salad', 'Crisp & Green', 'lunch', '1 salad', 710, 37, 42, 45, 1220, ['salad']),
  item('crispgreen-chicken-caesar', 'Classic Chicken Caesar', 'Crisp & Green', 'lunch', '1 salad', 530, 42, 15, 36, 1010, ['salad', 'caesar']),
  item('crispgreen-cobb', 'No Prob Cobb Salad', 'Crisp & Green', 'lunch', '1 salad', 570, 42, 16, 38, 1020, ['salad', 'cobb']),
  item('crispgreen-fiesta-bowl', 'Fiesta Bowl', 'Crisp & Green', 'lunch', '1 bowl', 790, 43, 68, 41, 1130, ['grain bowl']),
  item('crispgreen-wild-child', 'Wild Child Bowl', 'Crisp & Green', 'lunch', '1 bowl', 540, 36, 49, 23, 830, ['grain bowl']),
  item('crispgreen-squash-goals', '#SquashGoals Bowl', 'Crisp & Green', 'lunch', '1 bowl', 630, 38, 54, 32, 1070, ['grain bowl', 'squash']),
  item('crispgreen-tokyo-garden', 'Tokyo Garden Bowl', 'Crisp & Green', 'lunch', '1 bowl', 500, 14, 58, 26, 1320, ['grain bowl']),
  item('crispgreen-acai-ya-later', 'Acai Ya Later Smoothie', 'Crisp & Green', 'snacks', '1 smoothie', 460, 6, 91, 11, 55, ['smoothie', 'acai']),
  item('crispgreen-protein-power-play', 'Protein Power Play Smoothie', 'Crisp & Green', 'snacks', '1 smoothie', 580, 13, 78, 28, 40, ['smoothie']),

  // ——— Nékter Juice Bar ———
  item('nekter-acai-banana-berry', 'Açaí Banana Berry Bowl', 'Nékter Juice Bar', 'breakfast', '1 bowl', 420, 12, 68, 12, 15, ['acai bowl', 'nekter']),
  item('nekter-acai-mango', 'Açaí Mango Bowl', 'Nékter Juice Bar', 'breakfast', '1 bowl', 430, 10, 84, 7, 150, ['acai bowl', 'nekter']),
  item('nekter-acai-pb', 'Açaí Peanut Butter Bowl', 'Nékter Juice Bar', 'breakfast', '1 bowl', 680, 19, 104, 22, 14, ['acai bowl', 'nekter']),
  item('nekter-acai-superfood', 'Açaí Superfood Bowl', 'Nékter Juice Bar', 'breakfast', '1 bowl', 520, 12, 78, 17, 58, ['acai bowl', 'nekter']),
  item('nekter-dragon-fruit', 'Dragon Fruit Bowl', 'Nékter Juice Bar', 'breakfast', '1 bowl', 460, 10, 97, 5, 120, ['pitaya bowl', 'nekter']),
  item('nekter-pbj-bowl', 'PB&J Bowl', 'Nékter Juice Bar', 'breakfast', '1 bowl', 640, 20, 79, 26, 104, ['acai bowl', 'nekter']),
  item('nekter-berry-banana', 'Berry Banana Burst Smoothie (small)', 'Nékter Juice Bar', 'snacks', 'small', 250, 6, 36, 11, 10, ['smoothie', 'nekter']),
  item('nekter-mango-delight', 'Mango Delight Smoothie (small)', 'Nékter Juice Bar', 'snacks', 'small', 280, 5, 43, 10, 5, ['smoothie', 'nekter']),
  item('nekter-popeyes-acai', "Popeye's Açaí Smoothie (small)", 'Nékter Juice Bar', 'snacks', 'small', 300, 6, 51, 10, 35, ['smoothie', 'nekter']),

  // ——— Jeremiah's Italian Ice ———
  estimate('jeremiahs-ice-small', 'Italian Ice (small)', "Jeremiah's Italian Ice", 'snacks', '10 oz', 293, 0, 67, 0, 20, ['italian ice']),
  estimate('jeremiahs-ice-medium', 'Italian Ice (medium)', "Jeremiah's Italian Ice", 'snacks', '15 oz', 440, 0, 100, 0, 30, ['italian ice']),
  estimate('jeremiahs-gelati-small', 'Gelati (small)', "Jeremiah's Italian Ice", 'snacks', '10 oz', 440, 5, 70, 13.5, 110, ['italian ice', 'ice cream']),
  estimate('jeremiahs-gelati-medium', 'Gelati (medium)', "Jeremiah's Italian Ice", 'snacks', '15 oz', 660, 8, 105, 20, 160, ['italian ice', 'ice cream']),
  estimate('jeremiahs-soft-ice-cream', 'Soft Ice Cream (small)', "Jeremiah's Italian Ice", 'snacks', '10 oz', 650, 12, 76, 34, 220, ['ice cream']),

  // ——— Bad Daddy's Burger Bar ———
  estimate('baddaddys-original', "Bad Daddy's Original Burger", "Bad Daddy's Burger Bar", 'sandwiches', '1 burger', 1050, 55, 52, 70, 1900, ['burger']),
  estimate('baddaddys-chicken-club', 'Grilled Chicken Club Sandwich', "Bad Daddy's Burger Bar", 'sandwiches', '1 sandwich', 820, 52, 55, 43, 1800, ['chicken sandwich']),
  estimate('baddaddys-cobb', 'Cobb Salad', "Bad Daddy's Burger Bar", 'lunch', '1 salad', 720, 45, 22, 50, 1500, ['salad']),
  estimate('baddaddys-tots', 'Tater Tots', "Bad Daddy's Burger Bar", 'snacks', '1 side', 450, 5, 52, 25, 900, ['tots']),

  // ——— North Italia ———
  estimate('northitalia-margherita', 'Margherita Pizza', 'North Italia', 'dinner', '1 pizza', 960, 40, 110, 38, 1900, ['pizza']),
  estimate('northitalia-spicy-rigatoni', 'Spicy Rigatoni Vodka', 'North Italia', 'dinner', '1 plate', 1100, 30, 120, 55, 1600, ['pasta']),
  estimate('northitalia-bolognese', 'Bolognese', 'North Italia', 'dinner', '1 plate', 1050, 45, 105, 48, 1500, ['pasta']),
  estimate('northitalia-chicken-parm', 'Chicken Parmesan', 'North Italia', 'dinner', '1 plate', 1150, 70, 95, 52, 2300, ['chicken parm', 'pasta']),

  // ——— Grimaldi's Pizzeria ———
  estimate('grimaldis-cheese-slice', 'Traditional Cheese Pizza (1 slice, large)', "Grimaldi's Pizzeria", 'lunch', '1/8 of 18"', 330, 14, 38, 13, 700, ['pizza']),
  estimate('grimaldis-pepperoni-slice', 'Pepperoni Pizza (1 slice, large)', "Grimaldi's Pizzeria", 'lunch', '1/8 of 18"', 380, 17, 38, 17, 880, ['pizza']),
  estimate('grimaldis-caesar', 'Caesar Salad', "Grimaldi's Pizzeria", 'lunch', '1 salad', 450, 10, 18, 38, 800, ['salad']),
  estimate('grimaldis-cheesecake', 'Cheesecake', "Grimaldi's Pizzeria", 'snacks', '1 slice', 600, 10, 50, 40, 400, ['dessert']),

  // ——— Pinchers ———
  estimate('pinchers-grouper-sandwich', 'Fried Grouper Sandwich', 'Pinchers', 'sandwiches', '1 sandwich', 820, 42, 70, 40, 1700, ['fish sandwich', 'seafood']),
  estimate('pinchers-snow-crab', 'Snow Crab Legs (1 lb, no butter)', 'Pinchers', 'dinner', '1 lb', 300, 62, 0, 4, 2500, ['crab', 'seafood']),
  estimate('pinchers-fried-shrimp', 'Fried Shrimp Basket', 'Pinchers', 'dinner', '1 basket', 900, 38, 85, 45, 1900, ['shrimp', 'seafood']),
  estimate('pinchers-conch-fritters', 'Conch Fritters', 'Pinchers', 'snacks', '1 order', 520, 14, 55, 27, 1200, ['conch', 'seafood']),
  estimate('pinchers-key-lime-pie', 'Key Lime Pie', 'Pinchers', 'snacks', '1 slice', 520, 8, 62, 27, 300, ['dessert']),

  // ——— Sugar Factory ———
  estimate('sugarfactory-burger', 'Classic Burger', 'Sugar Factory', 'sandwiches', '1 burger', 1100, 55, 60, 70, 1800, ['burger']),
  estimate('sugarfactory-chicken-waffles', 'Chicken & Waffles', 'Sugar Factory', 'dinner', '1 plate', 1450, 60, 140, 72, 2800, ['fried chicken', 'waffles']),
  estimate('sugarfactory-french-toast', 'Crème Brûlée French Toast', 'Sugar Factory', 'breakfast', '1 plate', 1200, 24, 150, 56, 1000, ['french toast']),
  estimate('sugarfactory-insane-shake', 'Insane Milkshake', 'Sugar Factory', 'snacks', '1 shake', 1500, 20, 200, 70, 700, ['milkshake', 'dessert']),

  // ——— Señor Frog's ———
  estimate('senorfrogs-chicken-fajitas', 'Chicken Fajitas', "Señor Frog's", 'dinner', '1 plate', 1100, 70, 80, 55, 2600, ['fajitas', 'senor frogs']),
  estimate('senorfrogs-nachos', 'Beef Nachos', "Señor Frog's", 'snacks', '1 order', 1400, 55, 110, 82, 2400, ['nachos', 'senor frogs']),
  estimate('senorfrogs-chicken-quesadilla', 'Chicken Quesadilla', "Señor Frog's", 'lunch', '1 quesadilla', 1050, 58, 70, 60, 2200, ['quesadilla', 'senor frogs']),
  estimate('senorfrogs-fish-tacos', 'Fish Tacos', "Señor Frog's", 'lunch', '3 tacos', 820, 38, 75, 40, 1500, ['tacos', 'senor frogs']),

  // ——— The Salty Donut ———
  estimate('saltydonut-brown-butter', 'Brown Butter & Salt Donut', 'The Salty Donut', 'breakfast', '1 donut', 430, 5, 50, 23, 400, ['donut', 'doughnut']),
  estimate('saltydonut-guava-cheese', 'Guava & Cheese Donut', 'The Salty Donut', 'breakfast', '1 donut', 450, 6, 55, 23, 380, ['donut', 'doughnut']),
  estimate('saltydonut-maple-bacon', 'Maple Bacon Donut', 'The Salty Donut', 'breakfast', '1 donut', 480, 7, 55, 26, 520, ['donut', 'doughnut']),

  // ——— Sixty Vines ———
  estimate('sixtyvines-margherita', 'Wood-Fired Margherita Pizza', 'Sixty Vines', 'dinner', '1 pizza', 900, 38, 105, 36, 1800, ['pizza']),
  estimate('sixtyvines-short-rib', 'Braised Short Rib', 'Sixty Vines', 'dinner', '1 plate', 1050, 55, 60, 65, 1500, ['beef']),
  estimate('sixtyvines-salmon', 'Roasted Salmon', 'Sixty Vines', 'dinner', '1 plate', 700, 45, 30, 44, 1100, ['salmon']),
  estimate('sixtyvines-burrata', 'Burrata', 'Sixty Vines', 'snacks', '1 order', 520, 20, 30, 36, 900, ['cheese']),

  // ——— Clean Eatz ———
  estimate('cleaneatz-chicken-rice', 'Grilled Chicken & Brown Rice Bowl', 'Clean Eatz', 'lunch', '1 meal', 450, 40, 45, 11, 700, ['meal prep', 'grilled chicken']),
  estimate('cleaneatz-turkey-taco-bowl', 'Turkey Taco Bowl', 'Clean Eatz', 'lunch', '1 meal', 480, 36, 48, 15, 900, ['meal prep', 'turkey']),
  estimate('cleaneatz-salmon-sweet-potato', 'Salmon & Sweet Potato', 'Clean Eatz', 'dinner', '1 meal', 520, 35, 40, 24, 600, ['meal prep', 'salmon']),
];
