const test = require('node:test');
const assert = require('node:assert/strict');

const plans = require('../utils/plans.js');
const beginnerPlan = require('../utils/beginnerPlan.js');

test('seven day plan references existing plans', () => {
  const days = beginnerPlan.buildDays();

  assert.equal(days.length, 7);
  assert.equal(days.filter(day => day.canStart).length, 4);

  days.forEach(day => {
    if (day.planId) {
      assert.ok(plans.getPlanById(day.planId), 'missing plan ' + day.planId);
      assert.ok(day.planName.length > 0);
      assert.ok(day.durationLabel.length > 0);
    }
  });
});

test('rest days do not expose a start action', () => {
  const days = beginnerPlan.buildDays();
  const rest = days.filter(day => day.type === 'rest');

  assert.equal(rest.length, 3);
  rest.forEach(day => {
    assert.equal(day.canStart, false);
    assert.equal(day.planId, undefined);
  });
});

test('first day is the starter full body plan', () => {
  const days = beginnerPlan.buildDays();

  assert.equal(days[0].planId, 'starter-fullbody');
  assert.equal(days[0].canStart, true);
  assert.equal(days[0].tagLabel, '训练');
});
