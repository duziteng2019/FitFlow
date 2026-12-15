const beginnerPlan = require('../../utils/beginnerPlan.js');
const analytics = require('../../utils/analytics.js');
const shareCard = require('../../utils/shareCard.js');

Page({
  data: {
    days: [],
    shareImagePath: '',
    cardGenerating: false,
    cardError: false
  },

  onLoad() {
    this.setData({ days: beginnerPlan.buildDays() });
    analytics.track('beginner_plan_view', {});
    if (wx.setNavigationBarTitle) {
      wx.setNavigationBarTitle({ title: '7 天入门计划' });
    }
  },

  onReady() {
    this.generateShareImage();
  },

  onUnload() {
    this._unloaded = true;
  },

  startDay(e) {
    const planId = e.currentTarget.dataset.id;
    if (!planId) return;
    analytics.track('beginner_day_start', {
      plan_id: planId,
      day: Number(e.currentTarget.dataset.day) || 0
    });
    wx.navigateTo({ url: '/pages/training/training?id=' + planId });
  },

  openDay(e) {
    const planId = e.currentTarget.dataset.id;
    if (!planId) return;
    analytics.track('beginner_day_open', {
      plan_id: planId,
      day: Number(e.currentTarget.dataset.day) || 0
    });
    wx.navigateTo({ url: '/pages/plan-detail/plan-detail?id=' + planId });
  },

  startFirst() {
    const first = this.data.days.find(day => day.canStart);
    if (!first) return;
    analytics.track('beginner_day_start', {
      plan_id: first.planId,
      day: first.day,
      from: 'cta'
    });
    wx.navigateTo({ url: '/pages/training/training?id=' + first.planId });
  },

  generateShareImage() {
    if (this._unloaded || this._shareImageGenerating || this.data.shareImagePath) return;
    if (typeof wx === 'undefined' || typeof wx.createSelectorQuery !== 'function') return;
    this._shareImageGenerating = true;

    const query = wx.createSelectorQuery();
    query.select('#shareCanvas').fields({ node: true, size: true }).exec((res) => {
      if (this._unloaded) return;
      const item = res && res[0];
      if (!item || !item.node) {
        this._shareImageGenerating = false;
        this.setData({ cardError: true });
        return;
      }

      shareCard.render(item.node, {
        type: 'brand',
        kicker: '新手起步',
        title: '7 天入门计划',
        subtitle: '每天 10–15 分钟，4 次训练 + 3 天恢复，先把训练习惯建立起来。',
        stats: [
          { value: '7', label: '天计划' },
          { value: '4', label: '次训练' },
          { value: '10–15', label: '分钟' }
        ],
        footer: '从第 1 天开始，先动起来',
        icon: 'calendar'
      }).then((path) => {
        this._shareImageGenerating = false;
        if (this._unloaded) return;
        this.setData({ shareImagePath: path, cardGenerating: false, cardError: false });
      }).catch(() => {
        this._shareImageGenerating = false;
        if (this._unloaded) return;
        this.setData({ cardGenerating: false, cardError: true });
      });
    });
  },

  onShareAppMessage() {
    analytics.track('share_menu', { page: 'beginner_plan' });
    const res = {
      title: '7 天入门计划：每天 10 分钟，先把训练习惯建立起来 | FitFlow',
      path: 'pages/beginner-plan/beginner-plan'
    };
    if (this.data.shareImagePath) res.imageUrl = this.data.shareImagePath;
    return res;
  },

  onShareTimeline() {
    return {
      title: '7 天入门计划：每天 10 分钟，先把训练习惯建立起来',
      query: ''
    };
  },

  onAddToFavorites() {
    return { title: 'FitFlow · 7 天入门计划' };
  }
});
