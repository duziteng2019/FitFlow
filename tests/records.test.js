const test = require('node:test');
const assert = require('node:assert/strict');
const records = require('../utils/records.js');

test('new records are inserted first and capped at thirty entries', () => {
  const input = Array.from({ length: 30 }, (_, index) => ({ id: String(index) }));
  const output = records.appendRecord(input, { id: 'new' });

  assert.equal(output.length, 30);
  assert.equal(output[0].id, 'new');
  assert.equal(output[29].id, '28');
});

test('corrupt stored values recover to an empty list', () => {
  assert.deepEqual(records.parseRecords('not-json'), []);
  assert.deepEqual(records.parseRecords({ invalid: true }), []);
});

test('duration and record count are formatted for history', () => {
  assert.equal(records.formatDuration(95), '1分35秒');
  assert.equal(records.formatDuration(600), '10分钟');

  const record = records.createRecord({
    planId: 'starter-fullbody',
    planName: '10 分钟全身唤醒',
    startedAt: 1000,
    completedAt: 61000,
    completedExercises: 5,
    totalExercises: 5
  });
  assert.equal(record.durationSeconds, 60);
  assert.equal(record.id, 'starter-fullbody-61000');
});
