// 训练中断续练：把进行中的 session 存到本地，下次进入同一计划时恢复。
//
// 只保留一个进行中的训练；完成训练或主动重新开始会清空。
// 超过 7 天的旧进度视为过期，避免用户隔很久打开时被旧状态打断。

var KEY = 'ff_active_session';
var MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function read() {
  try {
    return wx.getStorageSync(KEY) || null;
  } catch (e) {
    return null;
  }
}

function write(value) {
  try {
    wx.setStorageSync(KEY, value);
    return true;
  } catch (e) {
    return false;
  }
}

function clear() {
  try {
    if (wx.removeStorageSync) {
      wx.removeStorageSync(KEY);
    } else {
      wx.setStorageSync(KEY, null);
    }
  } catch (e) {
    // ignore
  }
}

function save(session) {
  if (!session || !session.planId) return false;
  var payload = Object.assign({}, session, { updatedAt: Date.now() });
  delete payload.segmentStartedAt;
  return write(payload);
}

function isValid(session, plan) {
  var blocks = (plan && plan.exercises) || [];
  if (!session || !session.planId) return false;
  if (session.phase === 'complete') return false;
  if (!Array.isArray(session.sets) || session.sets.length !== blocks.length) return false;
  if (typeof session.currentIndex !== 'number' || session.currentIndex < 0 || session.currentIndex >= blocks.length) return false;
  if (typeof session.currentSet !== 'number' || session.currentSet < 0) return false;
  return true;
}

function load(planId, plan) {
  var session = read();
  if (!session || !session.planId) return null;
  if (planId && session.planId !== planId) return null;
  if (session.updatedAt && Date.now() - session.updatedAt > MAX_AGE_MS) {
    clear();
    return null;
  }
  if (!isValid(session, plan)) {
    clear();
    return null;
  }
  return Object.assign({}, session, {
    nextIndex: session.nextIndex === undefined ? null : session.nextIndex,
    nextSet: session.nextSet === undefined ? null : session.nextSet,
    completedSets: session.completedSets || 0,
    completedExercises: session.completedExercises || 0,
    elapsedSeconds: session.elapsedSeconds || 0,
    totalSets: session.totalSets || 0,
    skippedExercises: session.skippedExercises || 0,
    sets: session.sets
  });
}

module.exports = {
  KEY: KEY,
  MAX_AGE_MS: MAX_AGE_MS,
  save: save,
  load: load,
  clear: clear
};
