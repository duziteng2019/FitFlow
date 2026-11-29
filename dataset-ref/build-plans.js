// Validate the curated executable plans in utils/plans.js.
// The plans are intentionally hand-maintained so exercise order, sets, rest,
// and beginner safety do not depend on arbitrary dataset ordering.
const exercises = require('../utils/exercises.js');
const plans = require('../utils/plans.js').PLANS;

let invalid = 0;

plans.forEach(plan => {
  if (!plan.exercises || plan.exercises.length < 4) {
    console.error('INVALID plan', plan.id, 'needs at least 4 exercises');
    invalid++;
    return;
  }

  plan.exercises.forEach(block => {
    if (!exercises.getById(block.exerciseId)) {
      console.error('INVALID plan', plan.id, 'missing exercise', block.exerciseId);
      invalid++;
    }
    if (!(block.sets > 0) || !(block.reps > 0 || block.seconds > 0)) {
      console.error('INVALID block', plan.id, block.exerciseId, 'missing sets or target');
      invalid++;
    }
    if (typeof block.restSeconds !== 'number') {
      console.error('INVALID block', plan.id, block.exerciseId, 'missing restSeconds');
      invalid++;
    }
  });
});

if (invalid) {
  console.error('Plan validation failed:', invalid);
  process.exit(1);
}

console.log('Plan validation passed:', plans.length, 'plans');
