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

test('available time keeps the recommendation within the budget', () => {
  const plan = training.recommendPlan(plans.PLANS, {
    goal: 'muscle',
    equipment: 'bodyweight',
    level: 'beginner',
    time: 15
  });

  assert.equal(plan.id, 'bodyweight-strength');
  assert.ok(plan.durationMinutes <= 15);
});

test('short time budget prefers a fitting plan over a better-matched longer plan', () => {
  const plan = training.recommendPlan(plans.PLANS, {
    goal: 'muscle',
    equipment: 'dumbbell',
    level: 'intermediate',
    time: 10
  });

  assert.ok(plan.durationMinutes <= 10);
});

test('when every plan exceeds the budget, the shortest option wins', () => {
  const customPlans = [
    {
      id: 'long',
      goals: ['general'],
      equipment: ['bodyweight'],
      levelKey: 'beginner',
      durationMinutes: 20
    },
    {
      id: 'longer',
      goals: ['general'],
      equipment: ['bodyweight'],
      levelKey: 'beginner',
      durationMinutes: 30
    }
  ];

  const plan = training.recommendPlan(customPlans, {
    goal: 'general',
    equipment: 'bodyweight',
    level: 'beginner',
    time: 10
  });

  assert.equal(plan.id, 'long');
});

test('block guidance describes sets and repetitions', () => {
  assert.equal(training.getBlockTargetText({ sets: 2, reps: 12 }), '2 组 × 12 次');
  assert.equal(training.getBlockTargetText({ sets: 2, seconds: 30 }), '2 组 × 30 秒');
});

test('session starts at the first set and counts total sets', () => {
  const plan = plans.getPlanById('starter-fullbody');
  const session = training.createSession(plan);

  assert.equal(session.phase, 'exercise');
  assert.equal(session.currentIndex, 0);
  assert.equal(session.currentSet, 0);
  assert.equal(session.completedSets, 0);
  assert.equal(session.totalSets, training.getTotalSets(plan));
  assert.equal(session.sets.length, plan.exercises.length);
  assert.deepEqual(session.sets[0], []);
});

test('completing a set enters rest and keeps the same exercise for the next set', () => {
  const plan = plans.getPlanById('starter-fullbody');
  const first = plan.exercises[0];
  assert.equal(first.sets, 2);

  const session = training.createSession(plan);
  const resting = training.completeSet(session, plan, {
    reps: 7,
    weight: 12.5,
    feel: 'hard'
  });

  assert.equal(resting.phase, 'rest');
  assert.equal(resting.currentIndex, 0);
  assert.equal(resting.currentSet, 1);
  assert.equal(resting.completedSets, 1);
  assert.equal(resting.completedExercises, 0);
  assert.equal(resting.remainingSeconds, first.restSeconds);
  assert.deepEqual(resting.sets[0][0], {
    reps: 7,
    seconds: null,
    weight: 12.5,
    feel: 'hard'
  });

  const next = training.finishRest(resting, plan);
  assert.equal(next.phase, 'exercise');
  assert.equal(next.currentIndex, 0);
  assert.equal(next.currentSet, 1);
});

test('finishing the last set of an exercise rests before the next exercise', () => {
  const plan = plans.getPlanById('starter-fullbody');
  const session = training.createSession(plan);
  const afterFirstSet = training.finishRest(
    training.completeSet(session, plan, { reps: 8 }),
    plan
  );
  const resting = training.completeSet(afterFirstSet, plan, { reps: 8 });

  assert.equal(resting.phase, 'rest');
  assert.equal(resting.completedSets, 2);
  assert.equal(resting.completedExercises, 1);
  assert.equal(resting.nextIndex, 1);
  assert.equal(resting.nextSet, 0);

  const next = training.finishRest(resting, plan);
  assert.equal(next.currentIndex, 1);
  assert.equal(next.currentSet, 0);
});

test('last set of the last exercise completes without an extra rest', () => {
  const plan = {
    exercises: [
      { sets: 1, reps: 10, restSeconds: 30 },
      { sets: 1, reps: 10, restSeconds: 30 }
    ]
  };
  const session = training.createSession(plan);
  const second = training.finishRest(
    training.completeSet(session, plan, { reps: 10 }),
    plan
  );
  assert.equal(second.currentIndex, 1);

  const done = training.completeSet(second, plan, { reps: 10 });
  assert.equal(done.phase, 'complete');
  assert.equal(done.completedExercises, 2);
  assert.equal(done.completedSets, 2);
});

test('time-based sets record seconds instead of reps', () => {
  const plan = { exercises: [{ sets: 1, seconds: 30, restSeconds: 10 }] };
  const session = training.createSession(plan);
  const done = training.completeSet(session, plan, { seconds: 45 });

  assert.deepEqual(done.sets[0][0], {
    reps: null,
    seconds: 45,
    weight: 0,
    feel: 'ok'
  });
});

test('skip exercise moves on without counting the skipped exercise', () => {
  const plan = plans.getPlanById('starter-fullbody');
  const session = training.createSession(plan);
  const next = training.skipExercise(session, plan);

  assert.equal(next.currentIndex, 1);
  assert.equal(next.completedExercises, 0);
  assert.equal(next.skippedExercises, 1);
});

test('tickSession counts down rest and finishes it', () => {
  const plan = {
    exercises: [
      { sets: 1, reps: 5, restSeconds: 2 },
      { sets: 1, reps: 5, restSeconds: 0 }
    ]
  };
  const session = training.createSession(plan);
  const resting = training.completeSet(session, plan, { reps: 5 });
  assert.equal(resting.remainingSeconds, 2);

  const tick = training.tickSession(resting, plan);
  assert.equal(tick.remainingSeconds, 1);

  const finished = training.tickSession(tick, plan);
  assert.equal(finished.phase, 'exercise');
  assert.equal(finished.currentIndex, 1);
});

test('getProgress is based on completed sets', () => {
  const plan = plans.getPlanById('starter-fullbody');
  const total = training.getTotalSets(plan);
  const session = training.createSession(plan);

  assert.equal(training.getProgress(session, plan), 0);
  const resting = training.completeSet(session, plan, { reps: 8 });
  assert.equal(training.getProgress(resting, plan), Math.round(100 / total));
});

test('getNextInfo reports the next set within the same exercise', () => {
  const plan = plans.getPlanById('starter-fullbody');
  const session = training.createSession(plan);
  const resting = training.completeSet(session, plan, { reps: 8 });
  const next = training.getNextInfo(resting, plan);

  assert.equal(next.index, 0);
  assert.equal(next.setNumber, 2);
  assert.equal(next.totalSets, 2);
});
