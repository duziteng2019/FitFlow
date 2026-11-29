const test = require('node:test');
const assert = require('node:assert/strict');
const profile = require('../utils/profile.js');

test('invalid stored preferences fall back to safe defaults', () => {
  assert.deepEqual(profile.parseProfile('{bad json'), {
    goal: 'general',
    equipment: 'bodyweight',
    level: 'beginner'
  });
  assert.deepEqual(profile.parseProfile({ goal: 'invalid' }), {
    goal: 'general',
    equipment: 'bodyweight',
    level: 'beginner'
  });
});

test('valid preferences are preserved', () => {
  assert.deepEqual(profile.parseProfile({
    goal: 'muscle',
    equipment: 'dumbbell',
    level: 'intermediate'
  }), {
    goal: 'muscle',
    equipment: 'dumbbell',
    level: 'intermediate'
  });
});
