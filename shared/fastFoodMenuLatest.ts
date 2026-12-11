import type { FastFoodCategory, FastFoodItem } from './fastFoodMenu';

/**
 * Current-menu additions for the most-searched chains, from each chain's published U.S. nutrition
 * (McDonald's calculator Nov 2026, Taco Bell sheet Nov 12 2026, Wendy's order site Nov 2026,
 * BK Nutrition Explorer Nov 2026, KFC, Popeyes Nov 2026 guide, Subway Oct 2026 sheet, Chick-fil-A,
 * Starbucks, Dunkin' and Panda Express 2026 menus).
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

export const LATEST_FAST_FOOD_ITEMS: FastFoodItem[] = [
  // ——— McDonald's ———
  item('mcd-snack-wrap-ranch', 'Ranch Snack Wrap', "McDonald's", 'lunch', '1 wrap', 400, 17, 32, 23, 970, ['wrap', 'mccrispy strip']),
  item('mcd-snack-wrap-spicy', 'Spicy Snack Wrap', "McDonald's", 'lunch', '1 wrap', 390, 17, 32, 22, 1000, ['wrap', 'mccrispy strip']),
  item('mcd-spicy-deluxe-mccrispy', 'Spicy Deluxe McCrispy', "McDonald's", 'sandwiches', '1 sandwich', 530, 27, 49, 26, 1200, ['chicken sandwich']),
  item('mcd-qpc-deluxe', 'Quarter Pounder with Cheese Deluxe', "McDonald's", 'sandwiches', '1 burger', 630, 30, 44, 37, 1210, ['burger', 'cheeseburger']),
  item('mcd-qpc-bacon', 'Quarter Pounder with Cheese Bacon', "McDonald's", 'sandwiches', '1 burger', 630, 36, 43, 35, 1470, ['burger', 'cheeseburger', 'bacon']),
  item('mcd-big-breakfast', 'Big Breakfast', "McDonald's", 'breakfast', '1 platter', 1060, 26, 131, 48, 1540),
  item('mcd-hotcakes-sausage', 'Hotcakes and Sausage', "McDonald's", 'breakfast', '1 platter', 770, 15, 102, 33, 810, ['pancakes']),
  item('mcd-steak-egg-cheese-bagel', 'Steak, Egg & Cheese Bagel', "McDonald's", 'breakfast', '1 bagel', 680, 34, 57, 35, 1510, ['bagel']),
  item('mcd-sausage-egg-cheese-bagel', 'Sausage, Egg & Cheese Bagel', "McDonald's", 'breakfast', '1 bagel', 710, 27, 56, 42, 1380, ['bagel']),
  item('mcd-sausage-biscuit-egg', 'Sausage Biscuit with Egg', "McDonald's", 'breakfast', '1 biscuit', 530, 17, 38, 35, 1190),
  item('mcd-hot-fudge-sundae', 'Hot Fudge Sundae', "McDonald's", 'snacks', '1 sundae', 330, 8, 51, 10, 170, ['ice cream']),
  item('mcd-chocolate-chip-cookie', 'Chocolate Chip Cookie', "McDonald's", 'snacks', '1 cookie', 170, 2, 22, 8, 95),
  item('mcd-vanilla-shake', 'Vanilla Shake (medium)', "McDonald's", 'snacks', 'medium', 570, 12, 97, 15, 260, ['milkshake']),
  item('mcd-frappe-caramel', 'Caramel Frappé (medium)', "McDonald's", 'snacks', 'medium', 490, 8, 70, 20, 90, ['mccafe', 'coffee']),

  // ——— Taco Bell ———
  item('tb-supreme-nacho-fries', 'Supreme Nacho Fries', 'Taco Bell', 'snacks', '1 order', 550, 13, 45, 35, 1240, ['fries']),
  item('tb-nacho-fries-large', 'Nacho Fries (large)', 'Taco Bell', 'snacks', 'large', 500, 6, 52, 29, 1090, ['fries']),
  item('tb-mini-taco-salad', 'Mini Taco Salad', 'Taco Bell', 'lunch', '1 salad', 280, 9, 27, 15, 490, ['salad']),
  item('tb-cheesy-double-beef', 'Cheesy Double Beef Burrito', 'Taco Bell', 'lunch', '1 burrito', 560, 20, 64, 25, 1340),
  item('tb-cantina-chicken-burrito', 'Cantina Chicken Burrito', 'Taco Bell', 'lunch', '1 burrito', 530, 24, 44, 28, 1190),
  item('tb-cantina-crispy-taco', 'Cantina Chicken Crispy Taco', 'Taco Bell', 'lunch', '1 taco', 270, 15, 19, 15, 520),
  item('tb-cantina-rolled-quesadilla', 'Cantina Chicken Rolled Quesadilla', 'Taco Bell', 'lunch', '1 quesadilla', 570, 33, 46, 28, 1410),
  item('tb-crispy-chicken-strips-4', 'Crispy Chicken Strips (4 pc)', 'Taco Bell', 'lunch', '4 strips', 460, 28, 39, 22, 1420, ['tenders']),
  item('tb-black-bean-crunchwrap', 'Black Bean Crunchwrap Supreme', 'Taco Bell', 'lunch', '1 crunchwrap', 520, 13, 78, 17, 1090, ['vegetarian']),
  item('tb-veggie-bowl', 'Veggie Bowl', 'Taco Bell', 'lunch', '1 bowl', 510, 13, 60, 25, 1040, ['vegetarian']),
  item('tb-chicken-enchilada-burrito', 'Chicken Enchilada Burrito', 'Taco Bell', 'lunch', '1 burrito', 370, 18, 50, 11, 1150),
  item('tb-double-stacked-taco', 'Double Stacked Taco', 'Taco Bell', 'lunch', '1 taco', 320, 10, 34, 16, 610),
  item('tb-cheesy-fiesta-potatoes', 'Cheesy Fiesta Potatoes', 'Taco Bell', 'snacks', '1 order', 240, 3, 29, 12, 520, ['potatoes']),
  item('tb-black-beans-rice', 'Black Beans & Rice', 'Taco Bell', 'snacks', '1 side', 160, 4, 25, 4.5, 370),
  item('tb-cinnabon-delights-12', 'Cinnabon Delights (12 pk)', 'Taco Bell', 'snacks', '12 pieces', 1010, 11, 88, 68, 430, ['dessert']),

  // ——— Wendy's ———
  item('wendys-tenders-3', 'Chicken Tenders (3 pc)', "Wendy's", 'lunch', '3 tenders', 420, 33, 22, 22, 1050, ['tendys', 'strips']),
  item('wendys-tenders-4', 'Chicken Tenders (4 pc)', "Wendy's", 'lunch', '4 tenders', 560, 44, 29, 30, 1390, ['tendys', 'strips']),
  item('wendys-spicy-nuggets-10', 'Spicy Chicken Nuggets (10 pc)', "Wendy's", 'lunch', '10 pieces', 470, 26, 22, 31, 1190, ['nuggets']),
  item('wendys-big-bacon-classic', 'Big Bacon Classic', "Wendy's", 'sandwiches', '1 burger', 610, 35, 38, 37, 1340, ['burger', 'bacon']),
  item('wendys-double-stack', 'Double Stack', "Wendy's", 'sandwiches', '1 burger', 380, 23, 25, 21, 770, ['burger']),
  item('wendys-asiago-ranch-club', 'Asiago Ranch Chicken Club', "Wendy's", 'sandwiches', '1 sandwich', 670, 37, 56, 34, 1830, ['chicken sandwich']),
  item('wendys-grilled-chicken-wrap', 'Grilled Chicken Wrap', "Wendy's", 'lunch', '1 wrap', 420, 28, 41, 16, 1100, ['wrap']),
  item('wendys-baconator-fries', 'Baconator Fries', "Wendy's", 'snacks', '1 order', 450, 14, 42, 25, 1000, ['fries']),
  item('wendys-fries-small', 'Natural-Cut Fries (small)', "Wendy's", 'snacks', 'small', 260, 4, 35, 12, 420, ['fries']),
  item('wendys-caesar-salad', 'Parmesan Caesar Salad (no dressing)', "Wendy's", 'lunch', '1 salad', 270, 31, 12, 11, 790, ['salad']),
  item('wendys-taco-salad', 'Taco Salad (no dressing)', "Wendy's", 'lunch', '1 salad', 470, 27, 36, 25, 1180, ['salad']),
  item('wendys-breakfast-burrito-sausage', 'Breakfast Burrito (sausage)', "Wendy's", 'breakfast', '1 burrito', 820, 31, 55, 53, 2120),
  item('wendys-french-toast-sticks', 'French Toast Sticks (6 pc)', "Wendy's", 'breakfast', '6 sticks', 630, 16, 79, 27, 550),

  // ——— Burger King ———
  item('bk-nuggets-10', 'Chicken Nuggets (10 pc)', 'Burger King', 'lunch', '10 pieces', 520, 26, 31, 32, 910, ['nuggets']),
  item('bk-chicken-fries-12', 'Chicken Fries (12 pc)', 'Burger King', 'lunch', '12 pieces', 340, 20, 25, 18, 1030),
  item('bk-texas-whopper', 'Texas Whopper', 'Burger King', 'sandwiches', '1 burger', 850, 42, 56, 54, 2130, ['burger', 'bacon', 'jalapeno']),
  item('bk-double-cheeseburger', 'Double Cheeseburger', 'Burger King', 'sandwiches', '1 burger', 460, 27, 31, 25, 1040, ['burger']),
  item('bk-cheeseburger', 'Cheeseburger', 'Burger King', 'sandwiches', '1 burger', 300, 16, 30, 14, 810, ['burger']),
  item('bk-spicy-original-chicken', 'Spicy Original Chicken Sandwich', 'Burger King', 'sandwiches', '1 sandwich', 790, 23, 64, 49, 1540, ['chicken sandwich']),
  item('bk-flame-grilled-chicken', 'Flame-Grilled Chicken Sandwich', 'Burger King', 'sandwiches', '1 sandwich', 410, 35, 43, 15, 940, ['chicken sandwich', 'grilled']),
  item('bk-chicken-jr', 'Chicken Jr.', 'Burger King', 'sandwiches', '1 sandwich', 440, 13, 39, 27, 700, ['chicken sandwich']),
  item('bk-spicy-big-fish', 'Spicy Big Fish', 'Burger King', 'sandwiches', '1 sandwich', 730, 19, 61, 46, 1530, ['fish sandwich']),
  item('bk-royal-crispy-wrap', 'Royal Crispy Wrap', 'Burger King', 'lunch', '1 wrap', 310, 15, 28, 17, 790, ['wrap']),
  item('bk-egg-normous-burrito', 'Egg-Normous Burrito', 'Burger King', 'breakfast', '1 burrito', 800, 35, 67, 44, 2010),
  item('bk-sec-biscuit', 'Sausage, Egg & Cheese Biscuit', 'Burger King', 'breakfast', '1 biscuit', 560, 20, 32, 39, 1580),
  item('bk-mozzarella-fries-12', 'Mozzarella Fries (12 pc)', 'Burger King', 'snacks', '12 pieces', 660, 29, 71, 36, 2270, ['mozzarella sticks']),
  item('bk-jalapeno-cheddar-bites-8', 'Jalapeño Cheddar Bites (8 pc)', 'Burger King', 'snacks', '8 pieces', 460, 13, 54, 21, 1410),

  // ——— KFC ———
  item('kfc-snacker', 'KFC Snacker', 'KFC', 'sandwiches', '1 sandwich', 350, 15, 39, 16, 730, ['chicken sandwich']),
  item('kfc-spicy-chicken-sandwich', 'Spicy Chicken Sandwich', 'KFC', 'sandwiches', '1 sandwich', 620, 34, 49, 33, 2140, ['chicken sandwich']),
  item('kfc-twister', 'Twister', 'KFC', 'lunch', '1 wrap', 680, 29, 74, 31, 1360, ['wrap']),
  item('kfc-grilled-breast', 'Kentucky Grilled Chicken Breast', 'KFC', 'dinner', '1 piece', 210, 38, 0, 7, 710, ['grilled chicken']),
  item('kfc-spicy-crispy-breast', 'Spicy Crispy Chicken Breast', 'KFC', 'dinner', '1 piece', 350, 30, 11, 20, 1100, ['fried chicken']),
  item('kfc-cornbread-muffin', 'Cornbread Muffin', 'KFC', 'snacks', '1 muffin', 210, 3, 28, 9, 240),
  item('kfc-green-beans', 'Green Beans (individual)', 'KFC', 'snacks', 'individual', 25, 1, 5, 0, 300),
  item('kfc-bbq-beans', 'BBQ Baked Beans (individual)', 'KFC', 'snacks', 'individual', 190, 11, 34, 1, 650),
  item('kfc-apple-turnover', 'Apple Turnover', 'KFC', 'snacks', '1 turnover', 230, 2, 32, 10, 140, ['dessert']),

  // ——— Popeyes ———
  item('popeyes-classic-leg', 'Classic Chicken Leg', 'Popeyes', 'dinner', '1 piece', 200, 15, 9, 12, 540, ['drumstick', 'fried chicken']),
  item('popeyes-classic-wrap', 'Classic Tender Wrap', 'Popeyes', 'lunch', '1 wrap', 480, 19, 31, 32, 1260, ['wrap']),
  item('popeyes-spicy-wrap', 'Spicy Tender Wrap', 'Popeyes', 'lunch', '1 wrap', 480, 19, 32, 31, 1320, ['wrap']),
  item('popeyes-blackened-ranch-wrap', 'Blackened Ranch Tender Wrap', 'Popeyes', 'lunch', '1 wrap', 430, 19, 32, 25, 1340, ['wrap']),
  item('popeyes-bone-in-wings-6', 'Classic Bone-In Wings (6 pc)', 'Popeyes', 'snacks', '6 wings', 640, 35, 40, 38, 2430, ['wings']),
  item('popeyes-butterfly-shrimp-8', 'Butterfly Shrimp (8 pc)', 'Popeyes', 'dinner', '8 shrimp', 360, 14, 30, 21, 1140, ['shrimp', 'seafood']),

  // ——— Chick-fil-A ———
  item('cfa-chicken-waffles-sandwich', 'Chicken & Waffles Sandwich', 'Chick-fil-A', 'sandwiches', '1 sandwich', 690, 32, 66, 34, 1600, ['chicken sandwich']),
  item('cfa-strips-4', 'Chick-n-Strips (4 ct)', 'Chick-fil-A', 'lunch', '4 strips', 410, 39, 22, 19, 1150, ['tenders']),
  item('cfa-tortilla-soup', 'Chicken Tortilla Soup', 'Chick-fil-A', 'lunch', '1 cup', 350, 25, 39, 11, 1115, ['soup']),
  item('cfa-waffle-fries-large', 'Waffle Potato Fries (large)', 'Chick-fil-A', 'snacks', 'large', 600, 7, 65, 35, 340, ['fries']),
  item('cfa-berry-parfait', 'Berry Parfait with Granola', 'Chick-fil-A', 'breakfast', '1 parfait', 270, 13, 35, 9, 85, ['yogurt']),

  // ——— Subway ———
  item('subway-5-meat-italian-6', '5 Meat Italian (6")', 'Subway', 'sandwiches', '6-inch sub', 660, 39, 46, 36, 1910, ['sub']),
  item('subway-steak-bacon-6', 'Steak & Bacon (6")', 'Subway', 'sandwiches', '6-inch sub', 590, 36, 44, 30, 1280, ['sub']),
  item('subway-all-american-club-6', 'All American Club (6")', 'Subway', 'sandwiches', '6-inch sub', 540, 28, 45, 28, 1520, ['sub', 'club']),
  item('subway-club-6', 'Subway Club (6")', 'Subway', 'sandwiches', '6-inch sub', 500, 31, 43, 23, 1520, ['sub', 'club']),
  item('subway-honey-mustard-chicken-6', 'Honey Mustard Chicken (6")', 'Subway', 'sandwiches', '6-inch sub', 480, 30, 47, 20, 1240, ['sub']),
  item('subway-roast-beef-6', 'Roast Beef (6")', 'Subway', 'sandwiches', '6-inch sub', 490, 30, 44, 22, 1100, ['sub']),
  item('subway-meatball-pepperoni-6', 'Meatball Pepperoni (6")', 'Subway', 'sandwiches', '6-inch sub', 670, 32, 56, 37, 1820, ['sub']),
  item('subway-turkey-fresh-fit-6', 'Oven Roasted Turkey Fresh Fit (6")', 'Subway', 'sandwiches', '6-inch sub', 270, 20, 40, 4, 810, ['sub', 'turkey breast']),

  // ——— Starbucks ———
  item('sbux-sausage-cheddar-egg', 'Sausage, Cheddar & Egg Sandwich', 'Starbucks', 'breakfast', '1 sandwich', 480, 18, 34, 29, 890),
  item('sbux-egg-pesto-mozzarella', 'Egg, Pesto & Mozzarella Sandwich', 'Starbucks', 'breakfast', '1 sandwich', 390, 21, 36, 16, 790),
  item('sbux-bacon-sausage-egg-wrap', 'Bacon, Sausage & Egg Wrap', 'Starbucks', 'breakfast', '1 wrap', 640, 27, 57, 33, 1050),
  item('sbux-ham-swiss-croissant', 'Ham & Swiss Croissant', 'Starbucks', 'breakfast', '1 croissant', 330, 14, 31, 16, 670),
  item('sbux-lemon-loaf', 'Iced Lemon Loaf', 'Starbucks', 'snacks', '1 slice', 410, 5, 59, 17, 270),
  item('sbux-chocolate-cake-pop', 'Chocolate Cake Pop', 'Starbucks', 'snacks', '1 pop', 150, 2, 21, 8, 60),

  // ——— Dunkin' ———
  item('dunkin-chicken-croissant', 'Chicken Croissant Sandwich', "Dunkin'", 'breakfast', '1 sandwich', 590, 28, 47, 33, 1160),
  item('dunkin-chicken-biscuit', 'Chicken Biscuit', "Dunkin'", 'breakfast', '1 sandwich', 460, 21, 46, 22, 1080),
  item('dunkin-double-sausage', 'Double Sausage Breakfast Sandwich', "Dunkin'", 'breakfast', '1 sandwich', 900, 33, 70, 54, 1980),
  item('dunkin-egg-cheese-muffin', 'Egg & Cheese on English Muffin', "Dunkin'", 'breakfast', '1 sandwich', 340, 14, 38, 15, 650),
  item('dunkin-grilled-cheese', 'Grilled Cheese', "Dunkin'", 'lunch', '1 sandwich', 480, 21, 54, 20, 1120),
  item('dunkin-kolache', 'Kolache', "Dunkin'", 'breakfast', '1 kolache', 390, 15, 31, 23, 1020, ['sausage']),
  item('dunkin-bacon-avocado-toast', 'Bacon Topped Avocado Toast', "Dunkin'", 'breakfast', '1 piece', 290, 10, 32, 14, 740),

  // ——— Panda Express ———
  item('panda-black-pepper-sirloin', 'Black Pepper Sirloin Steak', 'Panda Express', 'dinner', '1 entrée', 180, 19, 12, 7, 590, ['steak', 'beef']),
  item('panda-sweet-sour-chicken', 'Sweet & Sour Chicken Breast', 'Panda Express', 'dinner', '1 entrée', 300, 10, 40, 12, 260),
];
