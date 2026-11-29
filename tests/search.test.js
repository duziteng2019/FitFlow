const test = require('node:test');
const assert = require('node:assert/strict');
const exercises = require('../utils/exercises.js');

test('goal keywords find relevant exercises', () => {
  assert.ok(exercises.filterList({ keyword: '腹肌' }).length > 0);
  assert.ok(exercises.filterList({ keyword: '练胸' }).length > 0);
});

test('equipment and context keywords find bodyweight exercises', () => {
  const bodyweight = exercises.filterList({ equipment: 'body weight' });
  const home = exercises.filterList({ keyword: '居家' });
  const beginner = exercises.filterList({ keyword: '新手' });

  assert.equal(home.length, bodyweight.length);
  assert.equal(beginner.length, bodyweight.length);
  assert.ok(exercises.filterList({ keyword: '徒手' }).length > 0);
});
