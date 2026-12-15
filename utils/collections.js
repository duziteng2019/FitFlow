// 可被搜索索引的专题聚合配置。
//
// 设计目的：
// 1. 首页只讲「今天练什么」，但用户搜的是「练胸动作」「哑铃训练」这种具体需求；
// 2. 每个专题都是一个可直接打开的独立页面（pages/collection），带稳定的 query，
//    方便微信搜一搜抓取，也方便分享时直达。
//
// filter 字段直接复用 utils/exercises.js 的 filterList 选项。

var exercises = require('./exercises.js');

var DIM_NAMES = {
  bodyPart: '身体部位',
  equipment: '训练器械',
  target: '目标肌群'
};

var PRESETS = [
  {
    id: 'home-10',
    short: '居家 10 分钟',
    title: '10 分钟居家徒手训练动作',
    desc: '不需要器械，在家就能完成的全身训练动作。适合久坐后活动、减脂入门和碎片时间训练，每个动作都配有动态图解。',
    filter: { equipment: 'body weight' }
  },
  {
    id: 'chest',
    short: '练胸',
    title: '练胸动作大全：从徒手俯卧撑到器械推胸',
    desc: '覆盖徒手、哑铃、杠铃和器械的胸部训练动作，按难度和器械整理，帮你找到适合今天状态的练胸动作。',
    filter: { bodyPart: 'chest' }
  },
  {
    id: 'abs',
    short: '腹肌',
    title: '腹肌训练动作大全：卷腹、平板与核心稳定',
    desc: '从基础卷腹到平板支撑和抗旋转训练，整理常见腹肌与核心动作，适合居家和健身房训练。',
    filter: { target: 'abs' }
  },
  {
    id: 'back',
    short: '练背',
    title: '背部训练动作大全：引体、划船与下拉',
    desc: '覆盖背阔肌、上背和中背的训练动作，包含徒手、哑铃、杠铃和绳索器械方案。',
    filter: { bodyPart: 'back' }
  },
  {
    id: 'legs',
    short: '练腿',
    title: '腿部训练动作大全：深蹲、弓步与腿举',
    desc: '整理大腿与下肢训练动作，从徒手深蹲到杠铃硬拉，适合建立下肢力量和改善久坐。',
    filter: { bodyPart: 'upper legs' }
  },
  {
    id: 'dumbbell',
    short: '哑铃',
    title: '哑铃训练动作大全：一对哑铃练全身',
    desc: '只用一对哑铃就能完成的全身训练动作，覆盖胸、背、肩、手臂和下肢，适合居家力量训练。',
    filter: { equipment: 'dumbbell' }
  },
  {
    id: 'stretch',
    short: '拉伸放松',
    title: '拉伸放松动作大全：训练后与久坐恢复',
    desc: '训练后放松和久坐恢复都能用的拉伸动作，覆盖肩颈、背部、髋部和腿部，帮助缓解紧张。',
    filter: { keyword: '拉伸' }
  },
  {
    id: 'arms',
    short: '手臂',
    title: '手臂训练动作大全：肱二头肌与肱三头肌',
    desc: '整理上臂训练动作，覆盖肱二头肌、肱三头肌和前臂，包含徒手、哑铃和绳索方案。',
    filter: { bodyPart: 'upper arms' }
  }
];

function list() {
  return PRESETS.slice();
}

function getPreset(id) {
  for (var i = 0; i < PRESETS.length; i++) {
    if (PRESETS[i].id === id) return PRESETS[i];
  }
  return null;
}

function labelOf(dim, value) {
  var options = exercises.getOptions(dim) || [];
  for (var i = 0; i < options.length; i++) {
    if (options[i].value === value) return options[i].label;
  }
  return value;
}

function hasOption(dim, value) {
  var options = exercises.getOptions(dim) || [];
  for (var i = 0; i < options.length; i++) {
    if (options[i].value === value) return true;
  }
  return false;
}

function genericTitle(dim, label) {
  if (dim === 'equipment') return label + '健身动作大全';
  return label + '训练动作大全';
}

// 把页面 query 解析成统一的页面模型，解析失败返回 null。
function resolve(query) {
  query = query || {};

  var preset = query.preset ? getPreset(query.preset) : null;
  if (preset) {
    return {
      key: preset.id,
      short: preset.short,
      title: preset.title,
      desc: preset.desc,
      filter: preset.filter,
      sharePath: 'pages/collection/collection?preset=' + preset.id
    };
  }

  var dim = query.dim;
  var value = query.value;
  if (DIM_NAMES[dim] && value && hasOption(dim, value)) {
    var label = labelOf(dim, value);
    return {
      key: dim + ':' + value,
      short: label,
      title: genericTitle(dim, label),
      desc: '按' + DIM_NAMES[dim] + '整理的「' + label + '」相关健身动作，每个动作都配有动态图解、目标肌群和分步要领。',
      filter: (function () {
        var f = {};
        f[dim] = value;
        return f;
      })(),
      sharePath: 'pages/collection/collection?dim=' + encodeURIComponent(dim) + '&value=' + encodeURIComponent(value)
    };
  }

  return null;
}

module.exports = {
  PRESETS: PRESETS,
  list: list,
  getPreset: getPreset,
  labelOf: labelOf,
  resolve: resolve,
  DIM_NAMES: DIM_NAMES
};
