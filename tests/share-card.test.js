const test = require('node:test');
const assert = require('node:assert/strict');

const shareCard = require('../utils/shareCard.js');

function fakeCtx(charWidth) {
  return {
    measureText(text) {
      return { width: String(text).length * charWidth };
    }
  };
}

function mockCtx() {
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, prop) {
      if (prop === 'measureText') {
        return text => ({ width: String(text).length * 20 });
      }
      if (prop in target) return target[prop];
      return (...args) => {
        calls.push([prop].concat(args));
      };
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    }
  });
  return { ctx, calls };
}

test('wrapText breaks lines by measured width', () => {
  const ctx = fakeCtx(10);
  const lines = shareCard.wrapText(ctx, '一二三四五六七八九十', 30, 2);
  assert.equal(lines.length, 2);
  assert.equal(lines[0], '一二三');
  assert.ok(lines[1].endsWith('…'));
});

test('wrapText keeps text that fits', () => {
  const ctx = fakeCtx(10);
  assert.deepEqual(shareCard.wrapText(ctx, '一二三', 30, 2), ['一二三']);
});

test('buildCardData normalizes completion stats', () => {
  const data = shareCard.buildCardData({
    planName: '10 分钟全身唤醒',
    durationLabel: '12分30秒',
    completedExercises: 5,
    totalExercises: 5,
    dateLabel: '12月2日 20:15'
  });
  assert.equal(data.planName, '10 分钟全身唤醒');
  assert.equal(data.durationLabel, '12分30秒');
  assert.equal(data.exerciseLabel, '5 / 5');
  assert.equal(data.dateLabel, '12月2日 20:15');
});

test('buildCardData falls back to safe defaults', () => {
  const data = shareCard.buildCardData();
  assert.equal(data.planName, '今日训练');
  assert.equal(data.durationLabel, '0分钟');
  assert.equal(data.exerciseLabel, '0 / 0');
});

test('buildBrandData normalizes stats and icon', () => {
  const data = shareCard.buildBrandData({
    kicker: '健身动作库',
    title: '今天练什么',
    subtitle: '10 分钟居家训练',
    stats: [
      { value: 1324, label: '个动作图解' },
      { value: '7', label: '套训练计划' },
      { value: '10 分钟', label: '最短训练' },
      { value: '忽略', label: '第四项' }
    ],
    footer: '选一次计划，完成一次训练',
    icon: 'calendar'
  });

  assert.equal(data.title, '今天练什么');
  assert.equal(data.kicker, '健身动作库');
  assert.equal(data.stats.length, 3);
  assert.equal(data.stats[0].value, '1324');
  assert.equal(data.icon, 'calendar');
});

test('buildBrandData falls back to safe defaults', () => {
  const data = shareCard.buildBrandData();
  assert.equal(data.title, '今天练什么');
  assert.equal(data.icon, 'play');
  assert.deepEqual(data.stats, []);
});

test('buildWeeklyData pads seven days and builds a readable subtitle', () => {
  const data = shareCard.buildWeeklyData({
    sessions: 2,
    goal: 3,
    durationLabel: '28分钟',
    sets: 9,
    exercises: 4,
    streak: 4,
    rangeLabel: '11.30 – 12.06',
    days: [
      { label: '一', done: true },
      { label: '二', done: true }
    ]
  });

  assert.equal(data.sessions, 2);
  assert.equal(data.goal, 3);
  assert.equal(data.days.length, 7);
  assert.equal(data.days[6].done, false);
  assert.ok(data.subtitle.indexOf('连续 4 天') > -1);
  assert.equal(data.footer, '下周继续，保持节奏');
});

test('drawCard runs through a mock 2D context', () => {
  const { ctx, calls } = mockCtx();
  const data = shareCard.buildCardData({
    planName: '10 分钟全身唤醒',
    durationLabel: '12分30秒',
    completedExercises: 5,
    totalExercises: 5,
    dateLabel: '12月2日 20:15'
  });

  assert.doesNotThrow(() => shareCard.drawCard(ctx, data));

  const texts = calls.filter(call => call[0] === 'fillText').map(call => call[1]);
  assert.ok(texts.includes('训练完成'));
  assert.ok(texts.includes('FITFLOW'));
  assert.ok(texts.includes('12分30秒'));
  assert.ok(texts.includes('5 / 5'));
});

test('drawBrandCard renders title, stats and both icon variants', () => {
  const { ctx, calls } = mockCtx();
  const data = shareCard.buildBrandData({
    kicker: '健身动作库',
    title: '今天练什么',
    subtitle: '1324 个动作图解 + 7 套跟练计划。',
    stats: [
      { value: '1324', label: '个动作图解' },
      { value: '7', label: '套训练计划' },
      { value: '10 分钟', label: '最短训练' }
    ],
    footer: '选一次计划，完成一次训练',
    icon: 'calendar'
  });

  assert.doesNotThrow(() => shareCard.drawBrandCard(ctx, data));
  assert.doesNotThrow(() => shareCard.drawBrandCard(ctx, Object.assign({}, data, { icon: 'play' })));

  const texts = calls.filter(call => call[0] === 'fillText').map(call => call[1]);
  assert.ok(texts.includes('今天练什么'));
  assert.ok(texts.includes('1324'));
  assert.ok(texts.includes('选一次计划，完成一次训练'));
});

test('drawWeeklyCard renders the weekly summary', () => {
  const { ctx, calls } = mockCtx();
  const data = shareCard.buildWeeklyData({
    sessions: 2,
    goal: 3,
    durationLabel: '28分钟',
    sets: 9,
    exercises: 4,
    streak: 4,
    rangeLabel: '11.30 – 12.06',
    days: [
      { label: '一', done: true },
      { label: '二', done: true },
      { label: '三', done: true },
      { label: '四', done: false },
      { label: '五', done: false },
      { label: '六', done: false },
      { label: '日', done: false }
    ]
  });

  assert.doesNotThrow(() => shareCard.drawWeeklyCard(ctx, data));

  const texts = calls.filter(call => call[0] === 'fillText').map(call => call[1]);
  assert.ok(texts.includes('本周 2 / 3 次'));
  assert.ok(texts.includes('训练时长'));
  assert.ok(texts.includes('28分钟'));
});

test('render exports a brand card when type is brand', async () => {
  const { ctx, calls } = mockCtx();
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ctx
  };
  const previousWx = global.wx;

  global.wx = {
    canvasToTempFilePath(options) {
      options.success({ tempFilePath: '/tmp/brand.png' });
    }
  };

  try {
    const path = await shareCard.render(canvas, {
      type: 'brand',
      title: '今天练什么',
      stats: [{ value: '1324', label: '个动作图解' }]
    });
    assert.equal(path, '/tmp/brand.png');
  } finally {
    global.wx = previousWx;
  }

  const texts = calls.filter(call => call[0] === 'fillText').map(call => call[1]);
  assert.ok(texts.includes('今天练什么'));
});
