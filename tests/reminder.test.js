const test = require('node:test');
const assert = require('node:assert/strict');

const storage = {};
global.wx = {
  getStorageSync(key) { return storage[key]; },
  setStorageSync(key, value) { storage[key] = value; }
};

const reminder = require('../utils/reminder.js');

test('next reminder is two days later at 19:00', () => {
  const completedAt = new Date(2026, 11, 3, 20, 30).getTime();
  const next = new Date(reminder.getNextReminderAt(completedAt));

  assert.equal(next.getFullYear(), 2026);
  assert.equal(next.getMonth(), 11);
  assert.equal(next.getDate(), 5);
  assert.equal(next.getHours(), 19);
  assert.equal(next.getMinutes(), 0);
});

test('reminder label is readable', () => {
  const at = new Date(2026, 11, 5, 19, 0).getTime();
  assert.equal(reminder.formatReminderLabel(at), '12月5日 19:00');
});

test('reminder crosses month and year boundaries', () => {
  const completedAt = new Date(2026, 11, 31, 21, 0).getTime();
  const next = new Date(reminder.getNextReminderAt(completedAt));

  assert.equal(next.getFullYear(), 2027);
  assert.equal(next.getMonth(), 0);
  assert.equal(next.getDate(), 2);
  assert.equal(next.getHours(), 19);
});

test('local reminder marker prevents duplicate saves', () => {
  const planId = 'starter-fullbody';
  const remindAt = new Date(2026, 11, 5, 19, 0).getTime();

  assert.equal(reminder.isReminderSaved(planId, remindAt), false);
  reminder.markReminderSaved(planId, remindAt);
  assert.equal(reminder.isReminderSaved(planId, remindAt), true);
});
