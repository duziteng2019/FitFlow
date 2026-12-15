// 7 天入门计划：给第一次使用 FitFlow 的人一条明确的起步路径。
//
// 结构：3 次力量训练 + 1 次轻量舒展 + 3 天恢复。
// 所有训练日都复用现有训练计划，避免维护两套动作内容。

var plans = require('./plans.js');

var DAYS = [
  {
    day: 1,
    type: 'training',
    planId: 'starter-fullbody',
    title: '先动起来',
    desc: '从最简单的全身唤醒开始，把每个动作做稳，不追求速度。'
  },
  {
    day: 2,
    type: 'rest',
    title: '主动恢复',
    desc: '散步 15–20 分钟，或做几组肩颈拉伸。今天不安排正式训练。'
  },
  {
    day: 3,
    type: 'training',
    planId: 'bodyweight-strength',
    title: '建立基础力量',
    desc: '俯卧撑、弓步和臀桥，感受目标肌群发力，保留 2 次余力。'
  },
  {
    day: 4,
    type: 'rest',
    title: '完全休息',
    desc: '不安排训练，保证睡眠和饮食，让身体有时间恢复。'
  },
  {
    day: 5,
    type: 'training',
    planId: 'home-core',
    title: '核心稳定',
    desc: '用慢速控制练腰腹，动作质量比次数更重要。'
  },
  {
    day: 6,
    type: 'mobility',
    planId: 'desk-reset',
    title: '舒展放松',
    desc: '针对胸、背、髋和腿后侧的舒缓训练，缓解久坐紧张。'
  },
  {
    day: 7,
    type: 'rest',
    title: '总结与休息',
    desc: '回顾这一周：哪天最轻松？如果状态好，可以复习第 1 天。'
  }
];

function buildDays() {
  return DAYS.map(function (day) {
    var plan = day.planId ? plans.getPlanById(day.planId) : null;
    return Object.assign({}, day, {
      key: 'day-' + day.day,
      planName: plan ? plan.name : '',
      durationLabel: plan ? plan.duration : '',
      focus: plan ? (plan.target || []).join(' / ') : '',
      canStart: !!plan,
      tagLabel: day.type === 'training' ? '训练' : (day.type === 'mobility' ? '轻量' : '恢复')
    });
  });
}

module.exports = {
  DAYS: DAYS,
  buildDays: buildDays
};
