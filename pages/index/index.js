const exercises = require('../../utils/exercises.js');
const favGuide = require('../../utils/favGuide.js');
const plans = require('../../utils/plans.js');
const profile = require('../../utils/profile.js');
const training = require('../../utils/training.js');

// 每页条数：控制单次 setData 传输量，避免触发性能告警（建议 < 256KB/次）
const PAGE_SIZE = 120;

function getOptionLabel(options, value) {
  const match = options.find(option => option.value === value);
  return match ? match.label : '';
}

Page({
  data: {
    libraryTotal: 0,
    preferencesExpanded: false,
    goal: 'general',
    equipment: 'bodyweight',
    level: 'beginner',
    goalLabel: '保持健康',
    equipmentLabel: '徒手',
    levelLabel: '初级',
    recommendation: null,
    goalOptions: [
      { value: 'fat_loss', label: '减脂' },
      { value: 'muscle', label: '增肌' },
      { value: 'mobility', label: '舒展' },
      { value: 'general', label: '保持健康' }
    ],
    equipmentOptions: [
      { value: 'bodyweight', label: '徒手' },
      { value: 'dumbbell', label: '哑铃' },
      { value: 'mixed', label: '混合' }
    ],
    levelOptions: [
      { value: 'beginner', label: '初级' },
      { value: 'intermediate', label: '中级' },
      { value: 'advanced', label: '进阶' }
    ],
    total: 0,
    keyword: '',
    activeDim: 'bodyPart',
    activeValue: '',
    options: [],
    list: [],
    hasMore: false,
    showBackTop: false
  },

  onLoad() {
    this.setData({
      libraryTotal: exercises.EXERCISES.length,
      options: exercises.getOptions(this.data.activeDim)
    });
    this.loadProfile();
    this.refresh();
  },

  onShow() {
    this.loadProfile();
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
    const comp = this.selectComponent('#favGuide');
    if (favGuide.isShareEntry()) {
      // 通过分享卡片进入：黄金转化窗口，引导添加到我的小程序
      favGuide.tryGuide(comp, { text: '把 FitFlow 放进「我的小程序」，下拉就能练，不用再搜。' });
    } else if (favGuide.getBrowsedCount() >= 5) {
      // P2 兜底：高活跃但从未引导过的用户
      favGuide.tryGuide(comp, { text: '常来练？把 FitFlow 放进「我的小程序」，下拉就能打开。' });
    }
  },

  loadProfile() {
    const current = profile.getProfile();
    const recommendation = training.recommendPlan(plans.PLANS, current);
    this.setData({
      goal: current.goal,
      equipment: current.equipment,
      level: current.level,
      goalLabel: getOptionLabel(this.data.goalOptions, current.goal),
      equipmentLabel: getOptionLabel(this.data.equipmentOptions, current.equipment),
      levelLabel: getOptionLabel(this.data.levelOptions, current.level),
      recommendation: recommendation
    });
  },

  togglePreferences() {
    this.setData({ preferencesExpanded: !this.data.preferencesExpanded });
  },

  finishPreferences() {
    this.setData({ preferencesExpanded: false });
  },

  noop() {},

  selectGoal(e) {
    this.updateProfile({ goal: e.currentTarget.dataset.value });
  },

  selectEquipment(e) {
    this.updateProfile({ equipment: e.currentTarget.dataset.value });
  },

  selectLevel(e) {
    this.updateProfile({ level: e.currentTarget.dataset.value });
  },

  updateProfile(patch) {
    profile.saveProfile(Object.assign({}, {
      goal: this.data.goal,
      equipment: this.data.equipment,
      level: this.data.level
    }, patch));
    this.loadProfile();
  },

  startRecommendation() {
    if (!this.data.recommendation) return;
    wx.navigateTo({ url: '/pages/training/training?id=' + this.data.recommendation.id });
  },

  viewRecommendation() {
    if (!this.data.recommendation) return;
    wx.navigateTo({ url: '/pages/plan-detail/plan-detail?id=' + this.data.recommendation.id });
  },

  // 切换筛选维度（身体部位 / 器械 / 目标肌群）
  setDim(e) {
    const dim = e.currentTarget.dataset.dim;
    if (dim === this.data.activeDim) return;
    this.setData({ activeDim: dim, activeValue: '', options: exercises.getOptions(dim) }, () => {
      this.refresh();
    });
  },

  // 选择某个筛选值（'' 表示全部）
  selectValue(e) {
    const value = e.currentTarget.dataset.value;
    if (value === this.data.activeValue) return;
    this.setData({ activeValue: value }, () => this.refresh());
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value }, () => this.refresh());
  },

  clearKeyword() {
    this.setData({ keyword: '' }, () => this.refresh());
  },

  // 根据当前维度、值、关键词重新计算列表（完整结果驻留内存，不进 setData）
  refresh() {
    const { activeDim, activeValue, keyword } = this.data;
    const filter = {};
    filter[activeDim] = activeValue;
    filter.keyword = keyword;
    this._all = exercises.filterList(filter);
    this._page = 0;
    this.setData({ total: this._all.length });
    this.renderPage();
  },

  // 仅把当前页的切片交给 setData，控制传输体量
  renderPage() {
    const end = (this._page + 1) * PAGE_SIZE;
    const slice = this._all.slice(0, end);
    this.setData({ list: slice, hasMore: end < this._all.length });
  },

  onReachBottom() {
    if (this.data.hasMore) {
      this._page++;
      this.renderPage();
    }
  },

  // 监听页面滚动，下滑超过阈值才显示「返回顶部」
  onPageScroll(e) {
    const show = e.scrollTop > 400;
    if (show !== this.data.showBackTop) {
      this.setData({ showBackTop: show });
    }
  },

  // 一键回到列表顶部
  scrollToTop() {
    wx.pageScrollTo({ scrollTop: 0, duration: 300 });
  },

  // 仅更新出错的那一项，避免回传整列 list
  onImgError(e) {
    const id = e.currentTarget.dataset.id;
    const idx = this.data.list.findIndex(it => it.id === id);
    if (idx > -1) {
      const patch = {};
      patch['list[' + idx + ']._err'] = true;
      this.setData(patch);
    }
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/detail/detail?id=${id}` });
  },

  selectHotQuery(e) {
    const keyword = e.currentTarget.dataset.keyword;
    this.setData({ keyword: keyword, activeValue: '' }, () => this.refresh());
  },

  // 进入营养食材分包（二级入口）
  onGoNutrition() {
    wx.navigateTo({ url: '/packageNutrition/pages/list/list' });
  },

  // 转发给好友：以动作库首页为入口，携带收录总量
  onShareAppMessage() {
    return {
      title: 'FitFlow · 选个目标，马上开始今天的训练',
      path: 'pages/index/index'
    };
  },

  // 分享到朋友圈：引导用户进入动作库
  onShareTimeline() {
    return {
      title: 'FitFlow · 10 分钟也能完成一次有效训练',
      query: ''
    };
  },

  // 原生菜单「收藏」：定制收藏卡片标题
  onAddToFavorites() {
    return { title: 'FitFlow · 今天练什么，直接开始跟练' };
  }
});
