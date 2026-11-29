const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const storage = {};

global.wx = {
  getStorageSync(key) { return storage[key]; },
  setStorageSync(key, value) { storage[key] = value; },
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
  assert.ok(page.data.options.length > 0);

  page.selectGoal({ currentTarget: { dataset: { value: 'muscle' } } });
  assert.equal(page.data.goal, 'muscle');
  assert.equal(page.data.goalLabel, '增肌');
  assert.equal(storage.ff_training_profile.goal, 'muscle');
});

test('home page exposes compact preference controls on demand', () => {
  const page = createPage(loadPage('pages/index/index.js'));
  page.onLoad();

  page.togglePreferences();
  assert.equal(page.data.preferencesExpanded, true);

  page.finishPreferences();
  assert.equal(page.data.preferencesExpanded, false);
});

test('training page advances through exercise and rest states', () => {
  const page = createPage(loadPage('pages/training/training.js'));
  page.onLoad({ id: 'starter-fullbody' });

  assert.equal(page.data.currentExercise.id, '3211');
  assert.equal(page.data.phase, 'exercise');

  page.onCompleteExercise();
  assert.equal(page.data.phase, 'rest');
  assert.equal(page.data.remainingSeconds, 30);

  page.onFinishRest();
  assert.equal(page.data.phase, 'exercise');
  assert.equal(page.data.currentExercise.id, '3470');
  page.onUnload();
});

test('completed training is saved to local history', () => {
  const page = createPage(loadPage('pages/training/training.js'));
  page.onLoad({ id: 'starter-fullbody' });

  while (page.data.phase !== 'complete') {
    if (page.data.phase === 'rest') {
      page.onFinishRest();
    } else {
      page.onCompleteExercise();
    }
  }

  const history = storage.ff_training_records || [];
  assert.equal(page.data.completion.totalExercises, 5);
  assert.equal(page.data.completion.completedExercises, 5);
  assert.equal(history.length, 1);
  assert.equal(history[0].planId, 'starter-fullbody');
  page.onUnload();
});

test('profile page renders saved training history', () => {
  const page = createPage(loadPage('pages/profile/profile.js'));
  page.onShow();

  assert.equal(page.data.trainingCount, 1);
  assert.equal(page.data.recentRecords[0].planName, '10 分钟全身唤醒');
});
