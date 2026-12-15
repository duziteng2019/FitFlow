const test = require('node:test');
const assert = require('node:assert/strict');
const profile = require('../utils/profile.js');

test('invalid stored preferences fall back to safe defaults', () => {
  assert.deepEqual(profile.parseProfile('{bad json'), {
    goal: 'general',
    equipment: 'bodyweight',
    level: 'beginner',
    time: 0
  });
  assert.deepEqual(profile.parseProfile({ goal: 'invalid', time: 7 }), {
    goal: 'general',
    equipment: 'bodyweight',
    level: 'beginner',
    time: 0
  });
});

test('valid preferences are preserved', () => {
  assert.deepEqual(profile.parseProfile({
    goal: 'muscle',
    equipment: 'dumbbell',
    level: 'intermediate',
    time: 20
  }), {
    goal: 'muscle',
    equipment: 'dumbbell',
    level: 'intermediate',
    time: 20
  });
});
