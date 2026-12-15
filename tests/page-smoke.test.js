const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const storage = {};

global.wx = {
  getStorageSync(key) { return storage[key]; },
  setStorageSync(key, value) { storage[key] = value; },
  removeStorageSync(key) { delete storage[key]; },
  showToast() {},
  setKeepScreenOn() {},
  enableAlertBeforeUnload() {},
  disableAlertBeforeUnload() {}
};

function loadPage(relativePath) {
  let definition = null;
  global.Page = value => {
    definition = value;
  };
  const fullPath = path.join(__dirname, '..', relativePath);
  delete require.cache[require.resolve(fullPath)];
  require(fullPath);
  return definition;
}

function createPage(definition) {
  const page = Object.assign({}, definition);
  page.data = JSON.parse(JSON.stringify(definition.data || {}));
  page.getTabBar = () => null;
  page.selectComponent = () => null;
  page.setData = function setData(patch) {
    Object.keys(patch).forEach(key => {
      page.data[key] = patch[key];
    });
  };
  return page;
}

test('home page loads a recommendation and persists preference changes', () => {
  const page = createPage(loadPage('pages/index/index.js'));
  page.onLoad();

  assert.equal(page.data.libraryTotal, 1324);
  assert.equal(page.data.recommendation.id, 'starter-fullbody');
  assert.equal(page.data.preferencesExpanded, false);
  assert.equal(page.data.goalLabel, '保持健康');
  assert.equal(page.data.equipmentLabel, '徒手');
  assert.equal(page.data.levelLabel, '初级');
  assert.equal(page.data.time, 0);
  assert.equal(page.data.timeLabel, '不限');
  assert.ok(page.data.options.length > 0);
  assert.equal(page.data.weeklyPlan.sessions.length, 3);

  page.selectGoal({ currentTarget: { dataset: { value: 'muscle' } } });
  assert.equal(page.data.goal, 'muscle');
  assert.equal(page.data.goalLabel, '增肌');
  assert.equal(storage.ff_training_profile.goal, 'muscle');

  page.selectTime({ currentTarget: { dataset: { value: 15 } } });
  assert.equal(page.data.time, 15);
  assert.equal(page.data.timeLabel, '15 分钟');
  assert.equal(storage.ff_training_profile.time, 15);
  assert.equal(page.data.recommendation.id, 'bodyweight-strength');
  assert.equal(page.data.weeklyPlan.sessions[0].planId, 'bodyweight-strength');
});

test('home page exposes compact preference controls on demand', () => {
  const page = createPage(loadPage('pages/index/index.js'));
  page.onLoad();

  page.togglePreferences();
  assert.equal(page.data.preferencesExpanded, true);

  page.finishPreferences();
  assert.equal(page.data.preferencesExpanded, false);
});

test('training page advances set by set through exercise and rest states', () => {
  delete storage.ff_active_session;
  const page = createPage(loadPage('pages/training/training.js'));
  page.onLoad({ id: 'starter-fullbody' });

  assert.equal(page.data.currentExercise.id, '3211');
  assert.equal(page.data.phase, 'exercise');
  assert.equal(page.data.currentSetNumber, 1);
  assert.equal(page.data.currentSetTotal, 2);

  page.onCompleteSet();
  assert.equal(page.data.phase, 'rest');
  assert.equal(page.data.remainingSeconds, 30);
  assert.equal(page.data.completedSets, 1);

  page.onFinishRest();
  assert.equal(page.data.phase, 'exercise');
  assert.equal(page.data.currentExercise.id, '3211');
  assert.equal(page.data.currentSetNumber, 2);

  page.onCompleteSet();
  assert.equal(page.data.phase, 'rest');
  assert.equal(page.data.completedExercises, 1);

  page.onFinishRest();
  assert.equal(page.data.currentExercise.id, '3470');
  assert.equal(page.data.currentSetNumber, 1);
  page.onUnload();
  delete storage.ff_active_session;
});

test('training page resumes a saved session', () => {
  delete storage.ff_active_session;
  const first = createPage(loadPage('pages/training/training.js'));
  first.onLoad({ id: 'starter-fullbody' });
  first.onCompleteSet();
  first.onUnload();

  const resumed = createPage(loadPage('pages/training/training.js'));
  resumed.onLoad({ id: 'starter-fullbody' });

  assert.equal(resumed.data.resumed, true);
  assert.equal(resumed.data.phase, 'rest');
  assert.equal(resumed.data.completedSets, 1);
  assert.ok(resumed.data.resumeLabel.indexOf('已恢复上次训练') > -1);

  resumed.onUnload();
  delete storage.ff_active_session;
});

test('completed training is saved to local history with set details', () => {
  delete storage.ff_active_session;
  const page = createPage(loadPage('pages/training/training.js'));
  page.onLoad({ id: 'starter-fullbody' });

  while (page.data.phase !== 'complete') {
    if (page.data.phase === 'rest') {
      page.onFinishRest();
    } else {
      page.onCompleteSet();
    }
  }

  const history = storage.ff_training_records || [];
  const totalSets = page.data.totalSets;
  assert.equal(page.data.completion.totalExercises, 5);
  assert.equal(page.data.completion.completedExercises, 5);
  assert.equal(page.data.completion.totalSets, totalSets);
  assert.equal(page.data.completion.completedSets, totalSets);
  assert.equal(history.length, 1);
  assert.equal(history[0].planId, 'starter-fullbody');
  assert.equal(history[0].completedSets, totalSets);
  assert.ok(Array.isArray(history[0].setRecords));
  page.onUnload();
});

test('weekly report page summarizes this week', () => {
  const page = createPage(loadPage('pages/weekly-report/weekly-report.js'));
  page.onLoad();

  assert.ok(page.data.report);
  assert.equal(page.data.report.sessions, 1);
  assert.equal(page.data.report.goal, 3);
  assert.equal(page.data.report.days.length, 7);
  assert.equal(page.data.hasTraining, true);
});

test('records page lists saved training history', () => {
  const page = createPage(loadPage('pages/records/records.js'));
  page.onShow();

  assert.equal(page.data.total, 1);
  assert.equal(page.data.records.length, 1);
  assert.equal(page.data.records[0].planName, '10 分钟全身唤醒');
  assert.equal(page.data.weekSessions, 1);
});

test('plans page builds a weekly schedule', () => {
  const page = createPage(loadPage('pages/plans/plans.js'));
  page.onLoad();

  assert.equal(page.data.weeklyPlan.sessions.length, 3);
  assert.equal(page.data.weeklyPlan.total, 3);
  assert.ok(page.data.plans.length >= 3);
});

test('beginner plan page lists seven days', () => {
  const page = createPage(loadPage('pages/beginner-plan/beginner-plan.js'));
  page.onLoad();

  assert.equal(page.data.days.length, 7);
  assert.equal(page.data.days.filter(day => day.canStart).length, 4);
  assert.equal(page.data.days[1].canStart, false);
});

test('profile page renders saved training history', () => {
  const page = createPage(loadPage('pages/profile/profile.js'));
  page.onShow();

  assert.equal(page.data.trainingCount, 1);
  assert.equal(page.data.recentRecords[0].planName, '10 分钟全身唤醒');
});

test('collection page resolves a preset into a paged exercise list', () => {
  const page = createPage(loadPage('pages/collection/collection.js'));
  page.onLoad({ preset: 'chest' });

  assert.ok(page.data.title.indexOf('练胸') > -1);
  assert.ok(page.data.total > 0);
  assert.equal(page.data.list.length, Math.min(90, page.data.total));
  assert.equal(page.data.list[0].bodyPartLabel, '胸部');
  assert.ok(page.data.related.length > 0);
});

test('favorites page offers suggestions when the list is empty', () => {
  delete storage.ff_favorites;
  const page = createPage(loadPage('pages/favorites/favorites.js'));
  page.onShow();

  assert.equal(page.data.total, 0);
  assert.equal(page.data.list.length, 0);
  assert.equal(page.data.suggestions.length, 6);
  assert.equal(page.data.suggestions[0].equipmentLabel, '自重');
});
