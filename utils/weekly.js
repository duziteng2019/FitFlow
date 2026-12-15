// 每周 3 练：把单次推荐扩展成一整套可执行的训练安排。
//
// 选取规则：
// - 按目标、时间、器械、难度给所有计划打分；
// - 取分数最高的 3 套不同计划；
// - 计划不足 3 套时循环补足，保证页面始终有 3 次安排；
// - 本周已完成次数来自训练记录，用于标记「已完成 / 下一次 / 待完成」。

var training = require('./training.js');
var stats = require('./stats.js');

var SESSIONS_PER_WEEK = 3;

function rankPlans(plans, profile) {
  return (plans || [])
    .map(function (plan, index) {
      return {
        plan: plan,
        index: index,
        score: training.scorePlan(plan, profile)
      };
    })
    .sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.index - b.index;
    });
}

function pickPlans(ranked) {
  var picked = [];
  var used = {};
  var i;

  for (i = 0; i < ranked.length && picked.length < SESSIONS_PER_WEEK; i++) {
    var plan = ranked[i].plan;
    if (used[plan.id]) continue;
    used[plan.id] = true;
    picked.push(plan);
  }

  // 计划数量不足时循环补足，避免空位
  var cursor = 0;
  while (picked.length < SESSIONS_PER_WEEK && ranked.length > 0) {
    picked.push(ranked[cursor % ranked.length].plan);
    cursor++;
  }

  return picked;
}

function buildWeeklyPlan(plans, rawProfile, records, now) {
  var profile = training.normalizeProfile(rawProfile);
  var ranked = rankPlans(plans, profile);
  var picked = pickPlans(ranked);
  var week = stats.getStats(records, now);
  var completed = Math.min(SESSIONS_PER_WEEK, week.weekSessions || 0);

  var sessions = picked.map(function (plan, index) {
    return {
      key: plan.id + '-' + index,
      index: index + 1,
      planId: plan.id,
      planName: plan.name,
      focus: (plan.target || []).join(' / '),
      durationLabel: plan.duration,
      durationMinutes: plan.durationMinutes || 0,
      withinTime: !profile.time || !plan.durationMinutes || plan.durationMinutes <= profile.time,
      status: index < completed ? 'done' : (index === completed ? 'next' : 'upcoming')
    };
  });

  return {
    sessions: sessions,
    completed: completed,
    total: SESSIONS_PER_WEEK,
    allDone: completed >= SESSIONS_PER_WEEK,
    profileTime: profile.time
  };
}

module.exports = {
  SESSIONS_PER_WEEK: SESSIONS_PER_WEEK,
  rankPlans: rankPlans,
  pickPlans: pickPlans,
  buildWeeklyPlan: buildWeeklyPlan
};
