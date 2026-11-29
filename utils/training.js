const GOALS = ['fat_loss', 'muscle', 'mobility', 'general'];
const EQUIPMENT = ['bodyweight', 'dumbbell', 'mixed'];
const LEVELS = ['beginner', 'intermediate', 'advanced'];

function includes(list, value) {
  return Array.isArray(list) && list.indexOf(value) > -1;
}

function normalizeProfile(input) {
  const profile = input || {};
  return {
    goal: includes(GOALS, profile.goal) ? profile.goal : 'general',
    equipment: includes(EQUIPMENT, profile.equipment) ? profile.equipment : 'bodyweight',
    level: includes(LEVELS, profile.level) ? profile.level : 'beginner'
  };
}

function scorePlan(plan, profile) {
  let score = 0;
  if (includes(plan.goals, profile.goal)) score += 50;
  if (
    includes(plan.equipment, profile.equipment) ||
    (profile.equipment === 'mixed' && plan.equipment.length > 0)
  ) score += 30;
  if (plan.levelKey === profile.level) score += 20;
  if (profile.equipment === 'bodyweight' && includes(plan.equipment, 'bodyweight')) score += 5;
  return score;
}

function recommendPlan(plans, rawProfile) {
  const profile = normalizeProfile(rawProfile);
  return plans
    .map(function (plan, index) {
      return { plan: plan, index: index, score: scorePlan(plan, profile) };
    })
    .sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.index - b.index;
    })[0].plan;
}

function getBlockTargetText(block) {
  const sets = block.sets || 1;
  if (block.reps) return sets + ' 组 × ' + block.reps + ' 次';
  return sets + ' 组 × ' + block.seconds + ' 秒';
}

function createSession(plan) {
  return {
    currentIndex: 0,
    phase: 'exercise',
    completedExercises: 0,
    remainingSeconds: 0,
    startedAt: Date.now(),
    skippedExercises: 0
  };
}

function finishRest(session, plan) {
  const nextIndex = session.currentIndex + 1;
  if (nextIndex >= plan.exercises.length) {
    return Object.assign({}, session, {
      phase: 'complete',
      completedExercises: plan.exercises.length - session.skippedExercises,
      remainingSeconds: 0
    });
  }
  return Object.assign({}, session, {
    currentIndex: nextIndex,
    phase: 'exercise',
    remainingSeconds: 0
  });
}

function completeExercise(session, plan) {
  const block = plan.exercises[session.currentIndex];
  if (!block) return finishRest(session, plan);
  const completedExercises = session.completedExercises + 1;
  if (session.currentIndex >= plan.exercises.length - 1) {
    return Object.assign({}, session, {
      phase: 'complete',
      completedExercises: completedExercises,
      remainingSeconds: 0
    });
  }
  if (block.restSeconds > 0) {
    return Object.assign({}, session, {
      phase: 'rest',
      completedExercises: completedExercises,
      remainingSeconds: block.restSeconds
    });
  }
  return finishRest(Object.assign({}, session, { completedExercises: completedExercises }), plan);
}

function skipExercise(session, plan) {
  const nextIndex = session.currentIndex + 1;
  if (nextIndex >= plan.exercises.length) {
    return Object.assign({}, session, {
      phase: 'complete',
      remainingSeconds: 0
    });
  }
  return Object.assign({}, session, {
    currentIndex: nextIndex,
    phase: 'exercise',
    remainingSeconds: 0,
    skippedExercises: session.skippedExercises + 1
  });
}

function tickSession(session, plan) {
  if (session.phase !== 'rest') return session;
  if (session.remainingSeconds > 1) {
    return Object.assign({}, session, { remainingSeconds: session.remainingSeconds - 1 });
  }
  return finishRest(session, plan);
}

module.exports = {
  GOALS: GOALS,
  EQUIPMENT: EQUIPMENT,
  LEVELS: LEVELS,
  normalizeProfile: normalizeProfile,
  recommendPlan: recommendPlan,
  getBlockTargetText: getBlockTargetText,
  createSession: createSession,
  completeExercise: completeExercise,
  skipExercise: skipExercise,
  finishRest: finishRest,
  tickSession: tickSession
};
