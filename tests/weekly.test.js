const test = require('node:test');
const assert = require('node:assert/strict');

const plans = require('../utils/plans.js');
const weekly = require('../utils/weekly.js');

// 2026-12-03 是周四，本周从 2026-11-30（周一）开始
const NOW = new Date(2026, 11, 3, 10, 0, 0);

function recordOn(month, day) {
  return { completedAt: new Date(2026, month - 1, day, 10).getTime() };
}

test('builds three distinct sessions for a matching profile', () => {
  const result = weekly.buildWeeklyPlan(plans.PLANS, {
    goal: 'general',
    equipment: 'bodyweight',
    level: 'beginner',
    time: 15
  }, [], NOW);

  assert.equal(result.sessions.length, 3);
  assert.equal(result.total, 3);
  assert.equal(result.completed, 0);

  const ids = result.sessions.map(session => session.planId);
  assert.equal(new Set(ids).size, 3);
  assert.equal(result.sessions[0].status, 'next');
  assert.equal(result.sessions[1].status, 'upcoming');
  assert.ok(result.sessions[0].planName.length > 0);
  assert.ok(result.sessions[0].durationLabel.length > 0);
});

test('marks sessions done from this week training records', () => {
  const result = weekly.buildWeeklyPlan(plans.PLANS, {
    goal: 'general',
    equipment: 'bodyweight',
    level: 'beginner'
  }, [recordOn(12, 1), recordOn(12, 3)], NOW);

  assert.equal(result.completed, 2);
  assert.equal(result.sessions[0].status, 'done');
  assert.equal(result.sessions[1].status, 'done');
  assert.equal(result.sessions[2].status, 'next');
  assert.equal(result.allDone, false);
});

test('marks the whole week done after three sessions', () => {
  const result = weekly.buildWeeklyPlan(plans.PLANS, {
    goal: 'general',
    equipment: 'bodyweight',
    level: 'beginner'
  }, [recordOn(11, 30), recordOn(12, 2), recordOn(12, 3)], NOW);

  assert.equal(result.completed, 3);
  assert.equal(result.allDone, true);
  result.sessions.forEach(session => assert.equal(session.status, 'done'));
});

test('flags sessions that exceed the available time', () => {
  const result = weekly.buildWeeklyPlan(plans.PLANS, {
    goal: 'muscle',
    equipment: 'dumbbell',
    level: 'intermediate',
    time: 10
  }, [], NOW);

  assert.equal(result.sessions[0].withinTime, true);
  assert.equal(result.sessions[1].withinTime, true);
  assert.equal(result.sessions[2].withinTime, false);
});

test('cycles plans when fewer than three are available', () => {
  const customPlans = [{
    id: 'only-plan',
    name: '唯一计划',
    duration: '约 10 分钟',
    durationMinutes: 10,
    target: ['全身'],
    goals: ['general'],
    equipment: ['bodyweight'],
    levelKey: 'beginner'
  }];

  const result = weekly.buildWeeklyPlan(customPlans, {
    goal: 'general',
    equipment: 'bodyweight',
    level: 'beginner'
  }, [], NOW);

  assert.equal(result.sessions.length, 3);
  assert.deepEqual(result.sessions.map(session => session.planId), [
    'only-plan',
    'only-plan',
    'only-plan'
  ]);
});
