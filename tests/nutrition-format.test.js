const test = require('node:test');
const assert = require('node:assert/strict');
const format = require('../packageNutrition/utils/nutrition-format.js');
const nutrition = require('../packageNutrition/utils/nutrition.js');

test('sodium grams are displayed as milligrams', () => {
  assert.equal(format.sodiumToMg(2.309), 2309);
  assert.equal(format.sodiumToMg(0.047), 47);
  assert.equal(format.sodiumToMg(null), '—');
});

test('filtered nutrition pagination keeps the active search result set', () => {
  const state = format.buildNutritionPage(
    nutrition.NUTRITION,
    '奶',
    nutrition.searchNutrition,
    20
  );

  assert.ok(state.all.length > 0);
  assert.ok(state.all.length < nutrition.NUTRITION.length);
  assert.equal(state.total, state.all.length);
  assert.equal(state.visible.length, Math.min(20, state.all.length));
});
