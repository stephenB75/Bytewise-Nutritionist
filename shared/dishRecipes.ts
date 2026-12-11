/**
 * Typical US restaurant / home recipes for common dishes, used to estimate processing level and
 * GMO sources when a meal has no label or ingredient list. Processed components are spelled out
 * the way they're usually made (store tortillas, deli meats, processed cheese) so the ingredient
 * rules in foodQuality.ts can recognise them.
 */

export interface DishRecipe {
  dish: string;
  ingredients: string;
}

const RECIPES: Array<[RegExp, DishRecipe]> = [
  // Caribbean & Haitian
  [/\boxtails?\b/, { dish: 'Oxtail stew', ingredients: 'oxtail, butter beans, onion, garlic, scallion, thyme, allspice, scotch bonnet pepper, browned sugar, salt, vegetable oil' }],
  [/\bcurr(y|ied) goat\b|\bgoat curry\b/, { dish: 'Curry goat', ingredients: 'goat, curry powder, potato, onion, garlic, thyme, scotch bonnet pepper, salt, vegetable oil' }],
  [/\bcurr(y|ied) chicken\b|\bchicken curry\b/, { dish: 'Curry chicken', ingredients: 'chicken, curry powder, potato, onion, garlic, thyme, scotch bonnet pepper, salt, vegetable oil' }],
  [/\bbrown stew(ed)? (chicken|fish)\b/, { dish: 'Brown stew chicken', ingredients: 'chicken, onion, tomato, carrot, scallion, thyme, ketchup, soy sauce, brown sugar, vegetable oil, salt' }],
  [/\bjerk (chicken|pork|wings?)\b/, { dish: 'Jerk chicken', ingredients: 'chicken, scallion, scotch bonnet pepper, allspice, thyme, garlic, ginger, soy sauce, brown sugar, lime juice, vegetable oil, salt' }],
  [/\brice (and|&|n) peas\b/, { dish: 'Rice and peas', ingredients: 'rice, kidney beans, coconut milk, scallion, thyme, allspice, salt' }],
  [/\backee\b/, { dish: 'Ackee and saltfish', ingredients: 'ackee, salted codfish, onion, tomato, bell pepper, scotch bonnet pepper, vegetable oil' }],
  [/\b(beef|chicken|veggie|jamaican) patt(y|ies)\b/, { dish: 'Jamaican patty', ingredients: 'pastry (enriched flour, margarine, turmeric), ground beef, onion, breadcrumbs, curry powder, scotch bonnet pepper, salt' }],
  [/\bcoco bread\b/, { dish: 'Coco bread', ingredients: 'enriched flour, coconut milk, sugar, margarine, yeast, salt' }],
  [/\bescovitch\b|\bescoveitch\b/, { dish: 'Escovitch fish', ingredients: 'whole snapper, vinegar, onion, carrot, scotch bonnet pepper, allspice, vegetable oil, salt' }],
  [/\bgriot\b/, { dish: 'Griot', ingredients: 'pork shoulder, sour orange juice, garlic, scotch bonnet pepper, thyme, parsley, vegetable oil, salt' }],
  [/\bdiri (ak|kole)\b|\bdiri djon djon\b/, { dish: 'Haitian rice and beans', ingredients: 'rice, red beans, garlic, thyme, cloves, vegetable oil, salt' }],
  [/\bpikliz\b/, { dish: 'Pikliz', ingredients: 'cabbage, carrot, scotch bonnet pepper, vinegar, salt' }],
  [/\bdoubles\b/, { dish: 'Doubles', ingredients: 'fried bara (flour, turmeric, yeast), curried chickpeas, tamarind sauce, pepper sauce, vegetable oil' }],
  [/\broti\b/, { dish: 'Roti', ingredients: 'flour roti, curried chicken, potato, chickpeas, curry powder, vegetable oil' }],
  [/\bmofongo\b/, { dish: 'Mofongo', ingredients: 'green plantains, garlic, pork cracklings, olive oil, salt' }],
  [/\barroz con pollo\b/, { dish: 'Arroz con pollo', ingredients: 'rice, chicken, sazon seasoning (salt, monosodium glutamate, annatto), sofrito, olives, peas, vegetable oil' }],
  [/\bropa vieja\b/, { dish: 'Ropa vieja', ingredients: 'beef flank, tomato, onion, bell pepper, garlic, olives, cumin, olive oil, salt' }],
  [/\bcuban (sandwich|sub)\b|\bcubano\b/, { dish: 'Cuban sandwich', ingredients: 'cuban bread, roast pork, ham, swiss cheese, pickles, mustard, butter' }],
  [/\b(lechon|pernil)\b/, { dish: 'Roast pork', ingredients: 'pork shoulder, garlic, sour orange juice, oregano, cumin, salt' }],
  [/\bempanadas?\b/, { dish: 'Empanada', ingredients: 'pastry dough (flour, lard, egg), ground beef, onion, olives, egg, cumin' }],
  [/\barepas?\b/, { dish: 'Arepa', ingredients: 'corn masa, cheese, butter, salt' }],
  [/\bpupusas?\b/, { dish: 'Pupusa', ingredients: 'corn masa, cheese, refried beans, pork' }],
  [/\btamales?\b/, { dish: 'Tamale', ingredients: 'corn masa, lard, pork, red chile, salt' }],
  [/\bpaella\b/, { dish: 'Paella', ingredients: 'rice, chorizo sausage, chicken, shrimp, mussels, saffron, peas, olive oil, salt' }],

  // Mexican / Tex-Mex
  [/\bbreakfast burrito\b/, { dish: 'Breakfast burrito', ingredients: 'flour tortilla (enriched flour, vegetable shortening, mono and diglycerides, dough conditioners), eggs, potatoes, cheddar cheese, sausage, salsa' }],
  [/\bburritos?\b|\bburrito bowl\b/, { dish: 'Burrito', ingredients: 'flour tortilla (enriched flour, vegetable shortening, mono and diglycerides, dough conditioners), rice, beans, chicken, cheese, salsa, sour cream' }],
  [/\bquesadillas?\b/, { dish: 'Quesadilla', ingredients: 'flour tortilla (enriched flour, vegetable shortening, mono and diglycerides, dough conditioners), monterey jack cheese, chicken, peppers' }],
  [/\benchiladas?\b/, { dish: 'Enchiladas', ingredients: 'corn tortillas, chicken, enchilada sauce, cheese, onion' }],
  [/\bnachos\b/, { dish: 'Nachos', ingredients: 'tortilla chips, cheese sauce (milk, vegetable oil, sodium phosphate, modified food starch), ground beef, jalapeno, sour cream' }],
  [/\bchicken fajitas?\b/, { dish: 'Chicken fajitas', ingredients: 'chicken, bell pepper, onion, flour tortillas, lime, vegetable oil, salt' }],
  [/\bfajitas?\b(?! veggies| vegetables)/, { dish: 'Fajitas', ingredients: 'chicken or steak, bell pepper, onion, flour tortillas, lime, vegetable oil, salt' }],
  [/\b(fish|shrimp|baja) tacos?\b/, { dish: 'Fish tacos', ingredients: 'corn tortillas, battered or grilled fish, cabbage slaw, crema (sour cream, mayonnaise, lime), pico de gallo' }],
  [/\b(chicken|pollo) tacos?\b/, { dish: 'Chicken tacos', ingredients: 'corn tortillas, seasoned chicken, onion, cilantro, salsa, lime' }],
  [/\btacos?\b/, { dish: 'Tacos', ingredients: 'corn tortillas, ground beef, taco seasoning (chili powder, maltodextrin, corn starch, salt), cheddar cheese, lettuce, tomato' }],

  // Italian / American
  [/\balfredo\b/, { dish: 'Fettuccine alfredo', ingredients: 'fettuccine pasta, heavy cream, butter, parmesan cheese, garlic, salt' }],
  [/\b(spaghetti|pasta) (and|&|with) meatballs?\b/, { dish: 'Spaghetti and meatballs', ingredients: 'spaghetti pasta, ground beef, breadcrumbs, egg, parmesan cheese, tomato sauce, onion, garlic, olive oil, salt' }],
  [/\blasagna\b/, { dish: 'Lasagna', ingredients: 'lasagna pasta, ground beef, ricotta cheese, mozzarella cheese, parmesan cheese, tomato sauce, onion, garlic' }],
  [/\b(chicken|eggplant|veal) parm(esan|igiana)?\b/, { dish: 'Chicken parmesan', ingredients: 'chicken breast, breadcrumbs, egg, mozzarella cheese, parmesan cheese, marinara sauce, spaghetti pasta, olive oil' }],
  [/\bpepperoni pizza\b/, { dish: 'Pepperoni pizza', ingredients: 'pizza dough (enriched flour, yeast, sugar, soybean oil), tomato sauce, mozzarella cheese, pepperoni (pork, beef, salt, dextrose, sodium nitrite, natural flavors)' }],
  [/\bpizzas?\b/, { dish: 'Cheese pizza', ingredients: 'pizza dough (enriched flour, yeast, sugar, soybean oil), tomato sauce, mozzarella cheese' }],
  [/\bphilly\b|\bcheesesteak\b/, { dish: 'Philly cheesesteak', ingredients: 'hoagie roll, ribeye steak, american cheese, onion, bell pepper, vegetable oil' }],
  [/\bgrilled cheese\b/, { dish: 'Grilled cheese', ingredients: 'white bread, american cheese, butter' }],
  [/\bblt\b/, { dish: 'BLT', ingredients: 'white bread, bacon, lettuce, tomato, mayonnaise' }],
  [/\bclub sandwich\b/, { dish: 'Club sandwich', ingredients: 'white bread, turkey deli meat, bacon, lettuce, tomato, mayonnaise' }],
  [/\bcobb salad\b/, { dish: 'Cobb salad', ingredients: 'lettuce, chicken, bacon, egg, avocado, blue cheese, tomato, ranch dressing' }],
  [/\bcaesar\b/, { dish: 'Caesar salad', ingredients: 'romaine lettuce, croutons (enriched bread, soybean oil), parmesan cheese, caesar dressing (soybean oil, egg yolk, anchovy, garlic, lemon)' }],
  [/\bchicken pot pie\b|\bpot pie\b/, { dish: 'Chicken pot pie', ingredients: 'pie crust (enriched flour, vegetable shortening), chicken, peas, carrots, cream, flour, butter' }],
  [/\bmeatloaf\b/, { dish: 'Meatloaf', ingredients: 'ground beef, breadcrumbs, egg, onion, ketchup, salt' }],
  [/\bshepherd'?s pie\b|\bcottage pie\b/, { dish: "Shepherd's pie", ingredients: 'ground lamb, mashed potatoes, butter, milk, carrots, peas, onion, beef broth' }],
  [/\bpot roast\b/, { dish: 'Pot roast', ingredients: 'beef chuck, potatoes, carrots, onion, beef broth, thyme, salt' }],
  [/\bchowder\b/, { dish: 'Clam chowder', ingredients: 'clams, potato, cream, butter, onion, celery, flour, bacon' }],
  [/\bshrimp (and|&|n) grits\b/, { dish: 'Shrimp and grits', ingredients: 'grits, shrimp, butter, cheddar cheese, bacon, garlic, scallion' }],
  [/\bgumbo\b|\bjambalaya\b/, { dish: 'Gumbo', ingredients: 'andouille sausage, chicken, shrimp, okra, onion, celery, bell pepper, flour, vegetable oil, rice' }],
  [/\bfish (and|&|n) chips\b/, { dish: 'Fish and chips', ingredients: 'cod, batter (flour, beer, baking powder), thick-cut potatoes, vegetable oil, salt' }],
  [/\beggs? benedict\b/, { dish: 'Eggs benedict', ingredients: 'english muffin, canadian bacon, egg, hollandaise sauce (butter, egg yolk, lemon)' }],
  [/\bchicken (and|&|n) waffles?\b/, { dish: 'Chicken and waffles', ingredients: 'fried chicken, waffle (enriched flour, sugar, egg, milk), pancake syrup, butter' }],
  [/\bbiscuits? (and|&|n) gravy\b/, { dish: 'Biscuits and gravy', ingredients: 'biscuits (enriched flour, shortening, buttermilk), pork sausage, milk, flour' }],
  [/\b(buffalo|hot) wings?\b/, { dish: 'Buffalo wings', ingredients: 'chicken wings, hot sauce (vinegar, cayenne), butter, vegetable oil' }],

  // Asian
  [/\bcalifornia roll\b/, { dish: 'California roll', ingredients: 'sushi rice (rice, rice vinegar, sugar), nori, imitation crab (pollock, wheat starch, sugar, sorbitol, natural and artificial flavor), avocado, cucumber' }],
  [/\b(sushi|maki|nigiri|sashimi)\b/, { dish: 'Sushi', ingredients: 'sushi rice (rice, rice vinegar, sugar), nori, raw fish' }],
  [/\bfried rice\b/, { dish: 'Fried rice', ingredients: 'rice, egg, soy sauce, vegetable oil, peas, carrot, scallion' }],
  [/\blo mein\b|\bchow mein\b/, { dish: 'Lo mein', ingredients: 'egg noodles, soy sauce, oyster sauce, vegetable oil, cabbage, carrot, onion' }],
  [/\bpad thai\b/, { dish: 'Pad thai', ingredients: 'rice noodles, egg, tofu, peanuts, bean sprouts, tamarind, fish sauce, sugar, vegetable oil' }],
  [/\bpho\b/, { dish: 'Pho', ingredients: 'rice noodles, beef broth, beef, onion, ginger, star anise, fish sauce, herbs, lime' }],
  [/\bramen\b/, { dish: 'Ramen', ingredients: 'wheat noodles, pork broth, soy sauce, pork belly, egg, scallion' }],
  [/\bbibimbap\b/, { dish: 'Bibimbap', ingredients: 'rice, beef, egg, spinach, carrot, bean sprouts, gochujang, sesame oil' }],
  [/\bbulgogi\b/, { dish: 'Bulgogi', ingredients: 'beef, soy sauce, sugar, pear, garlic, sesame oil, scallion' }],
  [/\bbanh mi\b/, { dish: 'Banh mi', ingredients: 'baguette, grilled pork, pickled carrot and daikon, cucumber, cilantro, mayonnaise, jalapeno' }],
  [/\btikka masala\b|\bbutter chicken\b/, { dish: 'Chicken tikka masala', ingredients: 'chicken, yogurt, tomato, heavy cream, butter, onion, garlic, ginger, garam masala, salt' }],
  [/\bbiryani\b/, { dish: 'Biryani', ingredients: 'basmati rice, chicken, yogurt, onion, ghee, spices, salt' }],

  // Mediterranean
  [/\bgyros?\b/, { dish: 'Gyro', ingredients: 'gyro meat (beef, lamb, breadcrumbs, spices), pita bread, tzatziki, tomato, onion' }],
  [/\bfalafel\b/, { dish: 'Falafel', ingredients: 'chickpeas, onion, parsley, garlic, cumin, vegetable oil' }],
  [/\bshawarma\b/, { dish: 'Shawarma', ingredients: 'chicken, garlic sauce, pita bread, pickles, tomato, spices, vegetable oil' }],
  [/\bkebabs?\b|\bkabobs?\b|\bsouvlaki\b/, { dish: 'Kebab', ingredients: 'chicken or lamb, olive oil, lemon, garlic, oregano, salt' }],
];

/** Typical recipes for every dish named in the text, e.g. "jerk chicken with rice and peas". */
export function findDishRecipes(name: string): DishRecipe[] {
  let rest = ` ${name.toLowerCase().replace(/[’']/g, "'")} `;
  const found: DishRecipe[] = [];
  for (const [pattern, recipe] of RECIPES) {
    if (!pattern.test(rest)) continue;
    found.push(recipe);
    rest = rest.replace(new RegExp(pattern.source, 'g'), ' ');
  }
  return found;
}
