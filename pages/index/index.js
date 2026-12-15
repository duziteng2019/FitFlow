const exercises = require('../../utils/exercises.js');
const collections = require('../../utils/collections.js');
const favGuide = require('../../utils/favGuide.js');
const plans = require('../../utils/plans.js');
const profile = require('../../utils/profile.js');
const records = require('../../utils/records.js');
const stats = require('../../utils/stats.js');
const weekly = require('../../utils/weekly.js');
const shareCard = require('../../utils/shareCard.js');
const training = require('../../utils/training.js');
const analytics = require('../../utils/analytics.js');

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
    time: 0,
    timeLabel: '不限',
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
    timeOptions: [
      { value: 0, label: '不限' },
      { value: 10, label: '10 分钟' },
      { value: 15, label: '15 分钟' },
      { value: 20, label: '20 分钟' },
      { value: 30, label: '30 分钟' }
    ],
    total: 0,
    keyword: '',
    activeDim: 'bodyPart',
    activeValue: '',
    options: [],
    topics: [],
    streak: 0,
    streakLabel: '今天开始',
    weekSessions: 0,
    weekGoal: 3,
    weekPercent: 0,
    weekDone: false,
    weeklyPlan: null,
    list: [],
    hasMore: false,
    showBackTop: false,
    shareImagePath: ''
  },

  onLoad() {
    this.setData({
      libraryTotal: exercises.EXERCISES.length,
      options: exercises.getOptions(this.data.activeDim),
      topics: collections.list().map(preset => ({
        id: preset.id,
        short: preset.short,
        count: exercises.filterList(preset.filter).length
      }))
    });
    this.loadProfile();
    this.loadWeekProgress();
    this.refresh();
  },

  onShow() {
    this.loadProfile();
    this.loadWeekProgress();
    analytics.track('home_view', { from_share: favGuide.isShareEntry() ? 1 : 0 });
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

  onReady() {
    this.generateShareImage();
  },

  onUnload() {
    this._unloaded = true;
  },

  loadProfile() {
    const current = profile.getProfile();
    const recommendation = training.recommendPlan(plans.PLANS, current);
    this.setData({
      goal: current.goal,
      equipment: current.equipment,
      level: current.level,
      time: current.time,
      goalLabel: getOptionLabel(this.data.goalOptions, current.goal),
      equipmentLabel: getOptionLabel(this.data.equipmentOptions, current.equipment),
      levelLabel: getOptionLabel(this.data.levelOptions, current.level),
      timeLabel: getOptionLabel(this.data.timeOptions, current.time),
      recommendation: recommendation
    });
  },

  loadWeekProgress() {
    const raw = records.getRecords();
    const week = stats.getStats(raw);
    const weeklyPlan = weekly.buildWeeklyPlan(plans.PLANS, profile.getProfile(), raw);
    this.setData({
      streak: week.streak,
      streakLabel: week.streakLabel,
      weekSessions: week.weekSessions,
      weekGoal: week.weekGoal,
      weekPercent: week.weekPercent,
      weekDone: week.weekDone,
      weeklyPlan: weeklyPlan
    });
  },

  // 生成首页品牌分享图，供转发卡片使用。
  generateShareImage() {
    if (this._shareImageGenerating || this.data.shareImagePath) return;
    if (typeof wx === 'undefined' || typeof wx.createSelectorQuery !== 'function') return;
    this._shareImageGenerating = true;

    const query = wx.createSelectorQuery();
    query.select('#shareCanvas').fields({ node: true, size: true }).exec((res) => {
      const item = res && res[0];
      if (!item || !item.node) {
        this._shareImageGenerating = false;
        return;
      }
      shareCard.render(item.node, {
        type: 'brand',
        kicker: '健身动作库',
        title: '今天练什么',
        subtitle: '1324 个动作图解，10 分钟居家就能练。',
        stats: [
          { value: String(exercises.EXERCISES.length), label: '个动作图解' },
          { value: String(plans.PLANS.length), label: '套训练计划' },
          { value: '10 分钟', label: '最短训练' }
        ],
        footer: '选一次计划，完成一次训练',
        icon: 'play'
      }).then((path) => {
        this._shareImageGenerating = false;
        if (this._unloaded) return;
        this.setData({ shareImagePath: path });
      }).catch(() => {
        this._shareImageGenerating = false;
      });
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

  selectTime(e) {
    this.updateProfile({ time: Number(e.currentTarget.dataset.value) || 0 });
  },

  updateProfile(patch) {
    const next = Object.assign({}, {
      goal: this.data.goal,
      equipment: this.data.equipment,
      level: this.data.level,
      time: this.data.time
    }, patch);
    profile.saveProfile(next);
    analytics.track('pref_change', {
      goal: next.goal,
      equipment: next.equipment,
      level: next.level,
      time: next.time
    });
    this.loadProfile();
    this.loadWeekProgress();
  },

  startRecommendation() {
    if (!this.data.recommendation) return;
    analytics.track('recommend_start', { plan_id: this.data.recommendation.id });
    wx.navigateTo({ url: '/pages/training/training?id=' + this.data.recommendation.id });
  },

  viewRecommendation() {
    if (!this.data.recommendation) return;
    analytics.track('recommend_view', { plan_id: this.data.recommendation.id });
    wx.navigateTo({ url: '/pages/plan-detail/plan-detail?id=' + this.data.recommendation.id });
  },

  onWeeklyStart(e) {
    const planId = e.detail && e.detail.planId;
    if (!planId) return;
    analytics.track('weekly_start', { plan_id: planId });
    wx.navigateTo({ url: '/pages/training/training?id=' + planId });
  },

  onWeeklyOpen(e) {
    const planId = e.detail && e.detail.planId;
    if (!planId) return;
    analytics.track('weekly_open', { plan_id: planId });
    wx.navigateTo({ url: '/pages/plan-detail/plan-detail?id=' + planId });
  },

  goBeginnerPlan() {
    analytics.track('beginner_plan_open', { from: 'home' });
    wx.navigateTo({ url: '/pages/beginner-plan/beginner-plan' });
  },

  goWeeklyReport() {
    analytics.track('weekly_report_open', { from: 'home' });
    wx.navigateTo({ url: '/pages/weekly-report/weekly-report' });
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
    analytics.track('filter_apply', {
      dim: this.data.activeDim,
      value: value || 'all'
    });
    this.setData({ activeValue: value }, () => this.refresh());
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value }, () => this.refresh());
  },

  onSearchConfirm(e) {
    const keyword = ((e && e.detail && e.detail.value) || '').trim();
    if (!keyword) return;
    analytics.track('search_submit', { keyword: keyword, source: 'input' });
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
    analytics.track('search_submit', { keyword: keyword, source: 'hot' });
    this.setData({ keyword: keyword, activeValue: '' }, () => this.refresh());
  },

  goCollection(e) {
    const id = e.currentTarget.dataset.id;
    analytics.track('collection_open', { preset: id, from: 'home' });
    wx.navigateTo({ url: '/pages/collection/collection?preset=' + id });
  },

  // 进入营养食材分包（二级入口）
  onGoNutrition() {
    wx.navigateTo({ url: '/packageNutrition/pages/list/list' });
  },

  // 转发给好友：以动作库首页为入口，携带收录总量
  onShareAppMessage() {
    analytics.track('share_menu', { page: 'home', has_image: this.data.shareImagePath ? 1 : 0 });
    const res = {
      title: '10 分钟居家也能练完一套 | FitFlow 健身动作库',
      path: 'pages/index/index'
    };
    if (this.data.shareImagePath) res.imageUrl = this.data.shareImagePath;
    return res;
  },

  // 分享到朋友圈：5:4 品牌卡在朋友圈会被裁成 1:1，这里保持默认图
  onShareTimeline() {
    return {
      title: '今天练什么？1324 个健身动作图解，选一个开始',
      query: ''
    };
  },

  // 原生菜单「收藏」：定制收藏卡片标题
  onAddToFavorites() {
    return { title: 'FitFlow · 今天练什么，直接开始跟练' };
  }
});
