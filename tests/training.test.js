const test = require('node:test');
const assert = require('node:assert/strict');
const exercises = require('../utils/exercises.js');
const plans = require('../utils/plans.js');
const training = require('../utils/training.js');

test('every plan references existing executable exercises', () => {
  assert.ok(plans.PLANS.length >= 6);

  plans.PLANS.forEach(plan => {
    assert.ok(plan.exercises.length >= 4, plan.id + ' should have at least 4 exercises');
    plan.exercises.forEach(block => {
      assert.ok(exercises.getById(block.exerciseId), plan.id + ' missing ' + block.exerciseId);
      assert.ok(block.sets > 0 || block.seconds > 0, plan.id + ' needs sets or seconds');
      assert.ok(typeof block.restSeconds === 'number');
    });
  });
});

test('recommendation prefers a matching beginner bodyweight plan', () => {
  const plan = training.recommendPlan(plans.PLANS, {
    goal: 'fat_loss',
    equipment: 'bodyweight',
    level: 'beginner'
  });

  assert.equal(plan.id, 'starter-fullbody');
});

test('mixed equipment does not push beginners into advanced plans', () => {
  const plan = training.recommendPlan(plans.PLANS, {
    goal: 'fat_loss',
    equipment: 'mixed',
    level: 'beginner'
  });

  assert.equal(plan.id, 'starter-fullbody');
});

test('bodyweight muscle training recommends a beginner strength session', () => {
  const plan = training.recommendPlan(plans.PLANS, {
    goal: 'muscle',
    equipment: 'bodyweight',
    level: 'beginner'
  });

  assert.equal(plan.id, 'bodyweight-strength');
});

test('block guidance describes sets and repetitions', () => {
  assert.equal(training.getBlockTargetText({ sets: 2, reps: 12 }), '2 组 × 12 次');
  assert.equal(training.getBlockTargetText({ sets: 2, seconds: 30 }), '2 组 × 30 秒');
});

test('session moves from exercise to rest and then to the next exercise', () => {
  const plan = plans.getPlanById('starter-fullbody');
  const session = training.createSession(plan);

  assert.equal(session.phase, 'exercise');
  assert.equal(session.currentIndex, 0);

  const resting = training.completeExercise(session, plan);
  assert.equal(resting.phase, 'rest');
  assert.equal(resting.completedExercises, 1);
  assert.equal(resting.remainingSeconds, plan.exercises[0].restSeconds);

  const next = training.finishRest(resting, plan);
  assert.equal(next.phase, 'exercise');
  assert.equal(next.currentIndex, 1);
});

test('finishing the last exercise completes without an unnecessary rest', () => {
  const plan = {
    exercises: [
      { restSeconds: 30 },
      { restSeconds: 30 }
    ]
  };
  const session = {
    currentIndex: 1,
    phase: 'exercise',
    completedExercises: 1,
    remainingSeconds: 0,
    startedAt: 1,
    skippedExercises: 0
  };

  const next = training.completeExercise(session, plan);
  assert.equal(next.phase, 'complete');
  assert.equal(next.completedExercises, 2);
});
