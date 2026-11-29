const test = require('node:test');
const assert = require('node:assert/strict');
const exercises = require('../utils/exercises.js');

test('all exercise media URLs resolve to the CDN instead of page-relative paths', () => {
  const invalid = exercises.EXERCISES.filter(exercise => {
    return !/^https:\/\/cdn\.jsdelivr\.net\//.test(exercise.image) ||
      !/^https:\/\/cdn\.jsdelivr\.net\//.test(exercise.gif);
  });

  assert.deepEqual(
    invalid.slice(0, 5).map(exercise => ({
      id: exercise.id,
      image: exercise.image,
      gif: exercise.gif
    })),
    []
  );
});
