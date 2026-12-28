/** Run with: npx tsx server/foodQuality.test.ts */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FAST_FOOD_RESTAURANTS, searchFastFood } from '../shared/fastFoodMenu';
import { assessFoodQuality } from '../shared/foodQuality';

const flags = (name: string) => {
  const { nova, concerns } = assessFoodQuality({ name });
  return { nova, concerns: concerns.map((concern) => concern.id) };
};

test('a restaurant\'s name never changes how its dishes are judged', () => {
  const wrong: string[] = [];
  for (const place of FAST_FOOD_RESTAURANTS) {
    for (const item of searchFastFood('', 'all', place)) {
      if (item.restaurant !== place || item.name.toLowerCase().includes(place.toLowerCase())) continue;
      if (JSON.stringify(flags(item.name)) !== JSON.stringify(flags(`${place} ${item.name}`))) wrong.push(`${place} ${item.name}`);
    }
  }
  assert.deepEqual(wrong, []);
});

test('foods with a cancer link are recognised, and plain foods are not', () => {
  const linked = (name: string) => assessFoodQuality({ name }).concerns.filter((concern) => concern.cancer).map((concern) => concern.id);
  for (const name of ['Hot dog', 'Bacon and eggs', 'Egg McMuffin', 'Turkey bacon']) assert.ok(linked(name).includes('processed-meat'), name);
  for (const name of ['Beef stew', 'Burger King Whopper']) assert.ok(linked(name).includes('red-meat'), name);
  assert.ok(linked('Red wine').includes('alcohol'));
  for (const name of ['Apple', 'Oatmeal with banana', 'Greek yogurt', 'Hot dog bun', 'Veggie burger', 'Ginger beer', 'Hamburger bun', 'Steak sauce', 'Burger King Side Salad']) {
    assert.deepEqual(linked(name), [], name);
  }
});

test('ultra-processed on its own is never given a cancer rating', () => {
  const quality = assessFoodQuality({ name: 'Chocolate chip cookies' });
  assert.equal(quality.nova, 4);
  assert.deepEqual(quality.concerns.filter((concern) => concern.cancer), []);
});

test('searching for a dish finds it everywhere, and searching for a place finds the place', () => {
  const places = (query: string) => new Set(searchFastFood(query).map((item) => item.restaurant));
  for (const dish of ['fries', 'burger', 'wings']) assert.ok(places(dish).size >= 5, dish);
  for (const place of ['Burger King', 'Five Guys', 'Hwy 55', 'Shake Shack']) assert.equal(places(place).size, 1, place);
});
