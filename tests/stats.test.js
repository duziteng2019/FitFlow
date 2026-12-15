const test = require('node:test');
const assert = require('node:assert/strict');

const stats = require('../utils/stats.js');

// 2026-12-02 是周三，本周从 2026-11-30（周一）开始
const NOW = new Date(2026, 11, 2, 10, 0, 0);

function rec(year, month, day, hour) {
  return {
    completedAt: new Date(year, month - 1, day, hour === undefined ? 10 : hour).getTime()
  };
}

test('empty history has zero streak and zero weekly progress', () => {
  const result = stats.getStats([], NOW);
  assert.equal(result.streak, 0);
  assert.equal(result.bestStreak, 0);
  assert.equal(result.weekSessions, 0);
  assert.equal(result.weekPercent, 0);
  assert.equal(result.weekDone, false);
  assert.equal(result.streakLabel, '今天开始');
  assert.equal(result.bestStreakLabel, '');
});

test('counts consecutive days including today', () => {
  const result = stats.getStats([
    rec(2026, 12, 2),
    rec(2026, 12, 1),
    rec(2026, 11, 30)
  ], NOW);

  assert.equal(result.streak, 3);
  assert.equal(result.weekSessions, 3);
  assert.equal(result.weekDone, true);
  assert.equal(result.weekPercent, 100);
  assert.equal(result.weekHint, '本周目标已完成');
  assert.equal(result.weekDaysList[0].done, true);
  assert.equal(result.weekDaysList[1].done, true);
  assert.equal(result.weekDaysList[2].done, true);
  assert.equal(result.weekDaysList[2].today, true);
  assert.equal(result.weekDaysList[2].label, '三');
});

test('keeps yesterday streak when today is not trained yet', () => {
  const result = stats.getStats([
    rec(2026, 12, 1),
    rec(2026, 11, 30)
  ], NOW);

  assert.equal(result.streak, 2);
  assert.equal(result.weekSessions, 2);
  assert.equal(result.weekDone, false);
  assert.equal(result.weekHint, '再完成 1 次达标');
});

test('breaks streak after a gap and excludes last week from weekly progress', () => {
  const result = stats.getStats([rec(2026, 11, 29)], NOW);

  assert.equal(result.streak, 0);
  assert.equal(result.weekSessions, 0);
  assert.equal(result.weekPercent, 0);
});

test('multiple sessions on one day count once for streak but each for weekly goal', () => {
  const result = stats.getStats([
    rec(2026, 12, 2, 8),
    rec(2026, 12, 2, 20)
  ], NOW);

  assert.equal(result.streak, 1);
  assert.equal(result.weekSessions, 2);
});

test('reports best streak across gaps', () => {
  const result = stats.getStats([
    rec(2026, 11, 24),
    rec(2026, 11, 25),
    rec(2026, 11, 26),
    rec(2026, 12, 1),
    rec(2026, 12, 2)
  ], NOW);

  assert.equal(result.streak, 2);
  assert.equal(result.bestStreak, 3);
  assert.equal(result.bestStreakLabel, '最长连续 3 天');
});

test('handles month and year boundaries', () => {
  const crossMonth = stats.getStats([
    rec(2026, 11, 30),
    rec(2026, 12, 1),
    rec(2026, 12, 2)
  ], NOW);
  assert.equal(crossMonth.streak, 3);

  const newYear = new Date(2026, 0, 2, 10, 0, 0);
  const crossYear = stats.getStats([
    rec(2025, 12, 31),
    rec(2026, 1, 1),
    rec(2026, 1, 2)
  ], newYear);
  assert.equal(crossYear.streak, 3);
  assert.equal(crossYear.bestStreak, 3);
});

test('ignores invalid and future records safely', () => {
  const result = stats.getStats([
    { completedAt: 0 },
    { completedAt: 'not-a-date' },
    { completedAt: null },
    {}
  ], NOW);

  assert.equal(result.streak, 0);
  assert.equal(result.weekSessions, 0);
});

test('caps weekly percent at 100 when goal is exceeded', () => {
  const result = stats.getStats([
    rec(2026, 12, 2, 7),
    rec(2026, 12, 2, 12),
    rec(2026, 12, 1, 7),
    rec(2026, 11, 30, 18)
  ], NOW);

  assert.equal(result.weekSessions, 4);
  assert.equal(result.weekPercent, 100);
  assert.equal(result.weekDone, true);
});

test('streak can exceed thirty days when history allows', () => {
  const history = [];
  for (let i = 0; i < 40; i++) {
    const date = new Date(2026, 11, 2, 10);
    date.setDate(date.getDate() - i);
    history.push({ completedAt: date.getTime() });
  }
  const result = stats.getStats(history, NOW);
  assert.equal(result.streak, 40);
  assert.equal(result.bestStreak, 40);
});

test('accepts a timestamp instead of a Date for now', () => {
  const result = stats.getStats([rec(2026, 12, 2)], NOW.getTime());
  assert.equal(result.streak, 1);
});

test('weekly report totals duration, sets and exercises', () => {
  const result = stats.getWeeklyReport([
    {
      completedAt: new Date(2026, 11, 1, 10).getTime(),
      durationSeconds: 600,
      completedSets: 5,
      completedExercises: 2
    },
    {
      completedAt: new Date(2026, 11, 2, 10).getTime(),
      durationSeconds: 300,
      completedSets: 4,
      completedExercises: 2
    }
  ], NOW);

  assert.equal(result.sessions, 2);
  assert.equal(result.goal, 3);
  assert.equal(result.totalDurationSeconds, 900);
  assert.equal(result.totalSets, 9);
  assert.equal(result.totalExercises, 4);
  assert.equal(result.rangeLabel, '11.30 – 12.06');
  assert.equal(result.days.length, 7);
});

test('empty weekly report has zero totals', () => {
  const result = stats.getWeeklyReport([], NOW);

  assert.equal(result.sessions, 0);
  assert.equal(result.totalDurationSeconds, 0);
  assert.equal(result.totalSets, 0);
  assert.equal(result.totalExercises, 0);
  assert.equal(result.done, false);
});
