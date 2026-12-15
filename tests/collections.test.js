const test = require('node:test');
const assert = require('node:assert/strict');

const collections = require('../utils/collections.js');
const exercises = require('../utils/exercises.js');

test('every preset resolves to a non-empty collection', () => {
  collections.PRESETS.forEach(preset => {
    const model = collections.resolve({ preset: preset.id });
    assert.ok(model, `preset ${preset.id} should resolve`);
    assert.ok(model.title.length > 0);
    assert.ok(model.desc.length > 0);
    assert.ok(model.sharePath.indexOf('preset=' + preset.id) > -1);
    assert.ok(
      exercises.filterList(preset.filter).length > 0,
      `preset ${preset.id} should have at least one exercise`
    );
  });
});

test('generic dimension query resolves to a readable title', () => {
  const model = collections.resolve({ dim: 'equipment', value: 'dumbbell' });
  assert.ok(model);
  assert.ok(model.title.indexOf('哑铃') > -1);
  assert.equal(model.filter.equipment, 'dumbbell');
  assert.ok(model.sharePath.indexOf('dim=equipment') > -1);
});

test('invalid queries fall back to null', () => {
  assert.equal(collections.resolve({}), null);
  assert.equal(collections.resolve({ preset: 'not-exist' }), null);
  assert.equal(collections.resolve({ dim: 'bodyPart', value: 'not-exist' }), null);
  assert.equal(collections.resolve({ dim: 'unknown', value: 'chest' }), null);
});
