const plans = require('../../utils/plans.js');
const profile = require('../../utils/profile.js');
const training = require('../../utils/training.js');
const records = require('../../utils/records.js');
const weekly = require('../../utils/weekly.js');
const favGuide = require('../../utils/favGuide.js');
const analytics = require('../../utils/analytics.js');
const shareCard = require('../../utils/shareCard.js');

Page({
  data: {
    plans: [],
    recommendedId: '',
    showBackTop: false,
    weeklyPlan: null,
    shareImagePath: ''
  },

  onLoad() {
    this.refreshPlans();
  },

  onReady() {
    this.generateShareImage();
  },

  onUnload() {
    this._unloaded = true;
  },

  onShow() {
    this.refreshPlans();
    analytics.track('plans_view', { from_share: favGuide.isShareEntry() ? 1 : 0 });
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
    if (favGuide.isShareEntry()) {
      const comp = this.selectComponent('#favGuide');
      favGuide.tryGuide(comp, { text: '把 FitFlow 放进「我的小程序」，下拉就能练，不用再搜。' });
    }
  },

  refreshPlans() {
    const current = profile.getProfile();
    const recommendation = training.recommendPlan(plans.PLANS, current);
    const ordered = [recommendation].concat(
      plans.PLANS.filter(plan => plan.id !== recommendation.id)
    );
    const raw = records.getRecords();
    this.setData({
      plans: ordered,
      recommendedId: recommendation.id,
      weeklyPlan: weekly.buildWeeklyPlan(plans.PLANS, current, raw)
    });
  },

  // 生成计划页品牌分享图，供转发卡片使用。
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
        kicker: '居家跟练',
        title: '选一套计划',
        subtitle: '7 套计划，10–25 分钟，徒手或哑铃都能练。',
        stats: [
          { value: String(plans.PLANS.length), label: '套训练计划' },
          { value: '10–25', label: '分钟' },
          { value: '3 次', label: '每周目标' }
        ],
        footer: '跟着练，不用自己排动作',
        icon: 'calendar'
      }).then((path) => {
        this._shareImageGenerating = false;
        if (this._unloaded) return;
        this.setData({ shareImagePath: path });
      }).catch(() => {
        this._shareImageGenerating = false;
      });
    });
  },

  onPageScroll(e) {
    const show = e.scrollTop > 400;
    if (show !== this.data.showBackTop) {
      this.setData({ showBackTop: show });
    }
  },

  scrollToTop() {
    wx.pageScrollTo({ scrollTop: 0, duration: 300 });
  },

  goPlan(e) {
    const id = e.currentTarget.dataset.id;
    analytics.track('plan_open', { plan_id: id, from: 'plans' });
    wx.navigateTo({ url: `/pages/plan-detail/plan-detail?id=${id}` });
  },

  onWeeklyStart(e) {
    const planId = e.detail && e.detail.planId;
    if (!planId) return;
    analytics.track('weekly_start', { plan_id: planId, from: 'plans' });
    wx.navigateTo({ url: '/pages/training/training?id=' + planId });
  },

  onWeeklyOpen(e) {
    const planId = e.detail && e.detail.planId;
    if (!planId) return;
    analytics.track('weekly_open', { plan_id: planId, from: 'plans' });
    wx.navigateTo({ url: '/pages/plan-detail/plan-detail?id=' + planId });
  },

  goBeginnerPlan() {
    analytics.track('beginner_plan_open', { from: 'plans' });
    wx.navigateTo({ url: '/pages/beginner-plan/beginner-plan' });
  },

  // 转发给好友：以训练计划列表为入口
  onShareAppMessage() {
    analytics.track('share_menu', { page: 'plans', has_image: this.data.shareImagePath ? 1 : 0 });
    const res = {
      title: '7 套居家训练计划，选一套就能跟练 | FitFlow',
      path: 'pages/plans/plans'
    };
    if (this.data.shareImagePath) res.imageUrl = this.data.shareImagePath;
    return res;
  },

  // 分享到朋友圈：5:4 品牌卡在朋友圈会被裁成 1:1，这里保持默认图
  onShareTimeline() {
    return {
      title: '7 套居家训练计划，10 分钟也能练完一套',
      query: ''
    };
  },

  // 原生菜单「收藏」：定制收藏卡片标题
  onAddToFavorites() {
    return { title: 'FitFlow 训练计划 · 科学编排的跟练方案' };
  }
});
