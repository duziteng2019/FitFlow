const test = require('node:test');
const assert = require('node:assert/strict');

const storage = {};

global.wx = {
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

const sessionStore = require('../utils/sessionStore.js');
const plans = require('../utils/plans.js');
const training = require('../utils/training.js');

const plan = plans.getPlanById('starter-fullbody');

test('saves and loads an active session for the same plan', () => {
  sessionStore.clear();
  const session = training.createSession(plan);
  session.completedSets = 1;

  assert.equal(sessionStore.save(session), true);

  const loaded = sessionStore.load(plan.id, plan);
  assert.ok(loaded);
  assert.equal(loaded.planId, plan.id);
  assert.equal(loaded.completedSets, 1);
  assert.equal(loaded.sets.length, plan.exercises.length);
});

test('does not load a session for another plan', () => {
  sessionStore.clear();
  sessionStore.save(training.createSession(plan));

  assert.equal(sessionStore.load('other-plan', plan), null);
});

test('clears stale sessions older than the max age', () => {
  sessionStore.clear();
  const session = training.createSession(plan);
  session.updatedAt = Date.now() - sessionStore.MAX_AGE_MS - 1000;
  storage[sessionStore.KEY] = session;

  assert.equal(sessionStore.load(plan.id, plan), null);
  assert.equal(storage[sessionStore.KEY], undefined);
});

test('rejects malformed sessions', () => {
  sessionStore.clear();
  storage[sessionStore.KEY] = {
    planId: plan.id,
    phase: 'exercise',
    sets: []
  };

  assert.equal(sessionStore.load(plan.id, plan), null);
});

test('clear removes the active session', () => {
  sessionStore.save(training.createSession(plan));
  sessionStore.clear();

  assert.equal(storage[sessionStore.KEY], undefined);
});
