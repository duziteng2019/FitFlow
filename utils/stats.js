// 训练统计：连续训练天数、本周完成次数与周进度。
//
// 纯函数，不依赖 wx，便于单元测试。
// 约定：
// - 「一次训练」以 records 里的一条记录为单位；
// - 「连续天数」按本地自然日去重，今天没练时从昨天往前算；
// - 一周从周一开始，默认目标 3 次。

var WEEKLY_GOAL = 3;
var WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

function pad(value) {
  return String(value).padStart(2, '0');
}

function toTimestamp(value) {
  var n = Number(value);
  return isFinite(n) && n > 0 ? n : 0;
}

function startOfDay(input) {
  var date = new Date(input);
  date.setHours(0, 0, 0, 0);
  return date;
}

function dayKey(input) {
  var date = new Date(input);
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

function startOfWeek(input) {
  var date = startOfDay(input);
  // getDay: 周日为 0，转换成周一为 0
  var diff = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - diff);
  return date;
}

function collectTrainingDays(records) {
  var days = {};
  (records || []).forEach(function (record) {
    var ts = toTimestamp(record && record.completedAt);
    if (ts) days[dayKey(ts)] = true;
  });
  return days;
}

function parseDayKey(key) {
  var parts = key.split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function isNextDay(previousKey, nextKey) {
  var date = parseDayKey(previousKey);
  date.setDate(date.getDate() + 1);
  return dayKey(date) === nextKey;
}

// 当前连续训练天数：今天练了从今天算，今天没练从昨天算。
function getStreak(records, now) {
  var days = collectTrainingDays(records);
  var cursor = startOfDay(now === undefined ? Date.now() : now);

  if (!days[dayKey(cursor)]) {
    cursor.setDate(cursor.getDate() - 1);
  }

  var streak = 0;
  while (days[dayKey(cursor)]) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// 历史最长连续天数。
function getBestStreak(records) {
  var keys = Object.keys(collectTrainingDays(records)).sort();
  if (!keys.length) return 0;

  var best = 1;
  var current = 1;
  for (var i = 1; i < keys.length; i++) {
    if (isNextDay(keys[i - 1], keys[i])) {
      current++;
    } else {
      current = 1;
    }
    if (current > best) best = current;
  }
  return best;
}

function getWeekRecords(records, now) {
  var current = now === undefined ? Date.now() : now;
  var start = startOfWeek(current);
  var end = new Date(start);
  end.setDate(start.getDate() + 7);

  return (records || []).filter(function (record) {
    var ts = toTimestamp(record && record.completedAt);
    return ts >= start.getTime() && ts < end.getTime();
  });
}

function getWeekDays(records, now) {
  var current = now === undefined ? Date.now() : now;
  var days = collectTrainingDays(records);
  var start = startOfWeek(current);
  var todayKey = dayKey(current);

  return WEEK_LABELS.map(function (label, index) {
    var date = new Date(start);
    date.setDate(start.getDate() + index);
    var key = dayKey(date);
    return {
      key: key,
      label: label,
      done: !!days[key],
      today: key === todayKey
    };
  });
}

function getStats(records, now) {
  var current = now === undefined ? Date.now() : now;
  var weekRecords = getWeekRecords(records, current);
  var streak = getStreak(records, current);
  var bestStreak = getBestStreak(records);
  var weekSessions = weekRecords.length;
  var weekDays = getWeekDays(records, current);
  var remaining = Math.max(0, WEEKLY_GOAL - weekSessions);

  return {
    streak: streak,
    bestStreak: bestStreak,
    streakLabel: streak > 0 ? '连续 ' + streak + ' 天' : '今天开始',
    bestStreakLabel: bestStreak > streak ? '最长连续 ' + bestStreak + ' 天' : '',
    weekSessions: weekSessions,
    weekDays: weekDays.filter(function (day) { return day.done; }).length,
    weekGoal: WEEKLY_GOAL,
    weekPercent: Math.min(100, Math.round((weekSessions / WEEKLY_GOAL) * 100)),
    weekDone: weekSessions >= WEEKLY_GOAL,
    weekHint: remaining > 0 ? '再完成 ' + remaining + ' 次达标' : '本周目标已完成',
    weekDaysList: weekDays
  };
}

// 周报：在周统计基础上汇总时长、组数和动作数，供周报页与分享卡使用。
function getWeeklyReport(records, now) {
  var current = now === undefined ? Date.now() : now;
  var weekRecords = getWeekRecords(records, current);
  var week = getStats(records, current);
  var start = startOfWeek(current);
  var end = new Date(start);
  end.setDate(start.getDate() + 6);

  var totalDurationSeconds = 0;
  var totalSets = 0;
  var totalExercises = 0;
  weekRecords.forEach(function (record) {
    totalDurationSeconds += Number(record.durationSeconds) || 0;
    totalSets += Number(record.completedSets) || 0;
    totalExercises += Number(record.completedExercises) || 0;
  });

  return {
    sessions: week.weekSessions,
    goal: WEEKLY_GOAL,
    percent: week.weekPercent,
    done: week.weekDone,
    totalDurationSeconds: totalDurationSeconds,
    totalSets: totalSets,
    totalExercises: totalExercises,
    streak: week.streak,
    bestStreak: week.bestStreak,
    days: week.weekDaysList,
    weekStart: start.getTime(),
    weekEnd: end.getTime(),
    rangeLabel: (start.getMonth() + 1) + '.' + pad(start.getDate()) + ' – ' +
      (end.getMonth() + 1) + '.' + pad(end.getDate())
  };
}

module.exports = {
  WEEKLY_GOAL: WEEKLY_GOAL,
  startOfDay: startOfDay,
  startOfWeek: startOfWeek,
  dayKey: dayKey,
  getStreak: getStreak,
  getBestStreak: getBestStreak,
  getWeekRecords: getWeekRecords,
  getWeekDays: getWeekDays,
  getStats: getStats,
  getWeeklyReport: getWeeklyReport
};
