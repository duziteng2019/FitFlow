const GOALS = ['fat_loss', 'muscle', 'mobility', 'general'];
const EQUIPMENT = ['bodyweight', 'dumbbell', 'mixed'];
const LEVELS = ['beginner', 'intermediate', 'advanced'];
const TIME_OPTIONS = [0, 10, 15, 20, 30];

function includes(list, value) {
  return Array.isArray(list) && list.indexOf(value) > -1;
}

function normalizeProfile(input) {
  const profile = input || {};
  const time = Number(profile.time);
  return {
    goal: includes(GOALS, profile.goal) ? profile.goal : 'general',
    equipment: includes(EQUIPMENT, profile.equipment) ? profile.equipment : 'bodyweight',
    level: includes(LEVELS, profile.level) ? profile.level : 'beginner',
    time: TIME_OPTIONS.indexOf(time) > -1 ? time : 0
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

  // 可用时间是强约束：能装下的计划加分，超时的计划扣分。
  if (profile.time > 0 && plan.durationMinutes) {
    if (plan.durationMinutes <= profile.time) {
      score += 80 + Math.round((plan.durationMinutes / profile.time) * 20);
    } else {
      score -= 40 + Math.min(60, (plan.durationMinutes - profile.time) * 5);
    }
  }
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

function getBlockSets(block) {
  const sets = Number(block && block.sets);
  return sets > 0 ? sets : 1;
}

function getTotalSets(plan) {
  return ((plan && plan.exercises) || []).reduce(function (sum, block) {
    return sum + getBlockSets(block);
  }, 0);
}

function createSession(plan) {
  const blocks = (plan && plan.exercises) || [];
  return {
    planId: plan && plan.id,
    currentIndex: 0,
    currentSet: 0,
    phase: 'exercise',
    completedExercises: 0,
    completedSets: 0,
    totalSets: getTotalSets(plan),
    remainingSeconds: 0,
    nextIndex: null,
    nextSet: null,
    sets: blocks.map(function () { return []; }),
    skippedExercises: 0,
    startedAt: Date.now(),
    elapsedSeconds: 0,
    updatedAt: Date.now()
  };
}

function normalizeSetRecord(input, block) {
  const raw = input || {};
  const isTime = !block.reps && !!block.seconds;
  const reps = block.reps
    ? Math.max(0, Math.round(raw.reps === undefined ? block.reps : Number(raw.reps) || 0))
    : null;
  const seconds = isTime
    ? Math.max(0, Math.round(raw.seconds === undefined ? block.seconds : Number(raw.seconds) || 0))
    : null;
  const weight = Math.max(0, Math.round((Number(raw.weight) || 0) * 10) / 10);
  const feel = raw.feel === 'easy' || raw.feel === 'hard' ? raw.feel : 'ok';
  return { reps: reps, seconds: seconds, weight: weight, feel: feel };
}

function cloneSets(sets) {
  return (sets || []).map(function (records) {
    return (records || []).slice();
  });
}

function advanceAfterSet(session, plan, patch, isLastSet, nextIndex, nextSet) {
  if (!isLastSet) {
    return Object.assign({}, session, patch, {
      currentSet: nextSet,
      phase: 'exercise',
      remainingSeconds: 0,
      nextIndex: null,
      nextSet: null,
      updatedAt: Date.now()
    });
  }
  if (nextIndex >= plan.exercises.length) {
    return Object.assign({}, session, patch, {
      phase: 'complete',
      remainingSeconds: 0,
      nextIndex: null,
      nextSet: null,
      updatedAt: Date.now()
    });
  }
  return Object.assign({}, session, patch, {
    currentIndex: nextIndex,
    currentSet: 0,
    phase: 'exercise',
    remainingSeconds: 0,
    nextIndex: null,
    nextSet: null,
    updatedAt: Date.now()
  });
}

// 完成当前一组，并记录实际次数/秒数、重量和主观感受。
function completeSet(session, plan, input) {
  const block = plan.exercises[session.currentIndex];
  if (!block) return session;

  const total = getBlockSets(block);
  const setIndex = Math.max(0, Math.min(session.currentSet || 0, total - 1));
  const record = normalizeSetRecord(input, block);
  const sets = cloneSets(session.sets);
  sets[session.currentIndex] = (sets[session.currentIndex] || []).concat(record);

  const completedSets = (session.completedSets || 0) + 1;
  const isLastSet = setIndex + 1 >= total;
  const isLastExercise = session.currentIndex >= plan.exercises.length - 1;
  const completedExercises = (session.completedExercises || 0) + (isLastSet ? 1 : 0);
  const nextIndex = isLastSet ? session.currentIndex + 1 : session.currentIndex;
  const nextSet = isLastSet ? 0 : setIndex + 1;

  if (isLastSet && isLastExercise) {
    return Object.assign({}, session, {
      sets: sets,
      completedSets: completedSets,
      completedExercises: completedExercises,
      currentSet: total,
      phase: 'complete',
      remainingSeconds: 0,
      nextIndex: null,
      nextSet: null,
      updatedAt: Date.now()
    });
  }

  const rest = Number(block.restSeconds) || 0;
  if (rest > 0) {
    return Object.assign({}, session, {
      sets: sets,
      completedSets: completedSets,
      completedExercises: completedExercises,
      currentSet: setIndex + 1,
      phase: 'rest',
      remainingSeconds: rest,
      nextIndex: nextIndex,
      nextSet: nextSet,
      updatedAt: Date.now()
    });
  }

  return advanceAfterSet(session, plan, {
    sets: sets,
    completedSets: completedSets,
    completedExercises: completedExercises
  }, isLastSet, nextIndex, nextSet);
}

function finishRest(session, plan) {
  const nextIndex = session.nextIndex !== null && session.nextIndex !== undefined
    ? session.nextIndex
    : session.currentIndex + 1;
  const nextSet = session.nextSet !== null && session.nextSet !== undefined
    ? session.nextSet
    : 0;

  if (nextIndex >= plan.exercises.length) {
    return Object.assign({}, session, {
      phase: 'complete',
      remainingSeconds: 0,
      nextIndex: null,
      nextSet: null,
      updatedAt: Date.now()
    });
  }
  return Object.assign({}, session, {
    currentIndex: nextIndex,
    currentSet: nextSet,
    phase: 'exercise',
    remainingSeconds: 0,
    nextIndex: null,
    nextSet: null,
    updatedAt: Date.now()
  });
}

function skipExercise(session, plan) {
  const nextIndex = session.currentIndex + 1;
  if (nextIndex >= plan.exercises.length) {
    return Object.assign({}, session, {
      phase: 'complete',
      remainingSeconds: 0,
      nextIndex: null,
      nextSet: null,
      updatedAt: Date.now()
    });
  }
  return Object.assign({}, session, {
    currentIndex: nextIndex,
    currentSet: 0,
    phase: 'exercise',
    remainingSeconds: 0,
    skippedExercises: (session.skippedExercises || 0) + 1,
    nextIndex: null,
    nextSet: null,
    updatedAt: Date.now()
  });
}

function tickSession(session, plan) {
  if (session.phase !== 'rest') return session;
  if (session.remainingSeconds > 1) {
    return Object.assign({}, session, {
      remainingSeconds: session.remainingSeconds - 1,
      updatedAt: Date.now()
    });
  }
  return finishRest(session, plan);
}

function getNextInfo(session, plan) {
  if (!session || !plan) return null;
  const index = session.nextIndex !== null && session.nextIndex !== undefined
    ? session.nextIndex
    : session.currentIndex + 1;
  if (index >= plan.exercises.length) return null;
  const block = plan.exercises[index];
  const set = session.nextSet !== null && session.nextSet !== undefined ? session.nextSet : 0;
  return {
    index: index,
    setNumber: set + 1,
    totalSets: getBlockSets(block)
  };
}

function getProgress(session, plan) {
  const total = getTotalSets(plan) || 1;
  const done = (session && session.completedSets) || 0;
  return Math.min(100, Math.round((done / total) * 100));
}

module.exports = {
  GOALS: GOALS,
  EQUIPMENT: EQUIPMENT,
  LEVELS: LEVELS,
  TIME_OPTIONS: TIME_OPTIONS,
  normalizeProfile: normalizeProfile,
  scorePlan: scorePlan,
  recommendPlan: recommendPlan,
  getBlockTargetText: getBlockTargetText,
  getBlockSets: getBlockSets,
  getTotalSets: getTotalSets,
  createSession: createSession,
  normalizeSetRecord: normalizeSetRecord,
  completeSet: completeSet,
  skipExercise: skipExercise,
  finishRest: finishRest,
  tickSession: tickSession,
  getNextInfo: getNextInfo,
  getProgress: getProgress
};
