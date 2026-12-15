const test = require('node:test');
const assert = require('node:assert/strict');

const storage = {};
const reported = [];

global.wx = {
  reportAnalytics(event, data) {
    reported.push({ event: event, data: data });
  },
  getStorageSync(key) {
    return storage[key];
  },
  setStorageSync(key, value) {
    storage[key] = value;
  },
  removeStorageSync(key) {
    delete storage[key];
  }
};

const analytics = require('../utils/analytics.js');

test('track only sends primitive values and truncates long strings', () => {
  reported.length = 0;
  analytics.track('training_complete', {
    plan_id: 'starter-fullbody',
    duration: 600,
    completed: 5,
    ok: true,
    nil: null,
    nested: { a: 1 },
    long: 'a'.repeat(100)
  });

  assert.equal(reported.length, 1);
  assert.equal(reported[0].event, 'training_complete');
  assert.equal(reported[0].data.plan_id, 'starter-fullbody');
  assert.equal(reported[0].data.duration, 600);
  assert.equal(reported[0].data.ok, true);
  assert.equal(reported[0].data.nil, '');
  assert.equal(reported[0].data.nested, undefined);
  assert.equal(reported[0].data.long.length, 60);
});

test('local buffer keeps only the most recent 200 events', () => {
  analytics.clear();
  for (let i = 0; i < 210; i++) {
    analytics.track('test_event', { index: i });
  }
  const buffer = analytics.getBuffer();
  assert.equal(buffer.length, 200);
  assert.equal(buffer[199].data.index, 209);
});
