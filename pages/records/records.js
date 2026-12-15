const records = require('../../utils/records.js');
const stats = require('../../utils/stats.js');
const analytics = require('../../utils/analytics.js');

const PAGE_SIZE = 30;

Page({
  data: {
    records: [],
    total: 0,
    hasMore: false,
    weekSessions: 0,
    weekGoal: 3,
    weekPercent: 0,
    weekDone: false,
    weekHint: '',
    streakLabel: '今天开始',
    weekDaysList: []
  },

  onShow() {
    const raw = records.getRecords();
    const week = stats.getStats(raw);
    this._all = raw.map(records.decorateRecord);
    this._page = 0;

    this.setData({
      total: this._all.length,
      weekSessions: week.weekSessions,
      weekGoal: week.weekGoal,
      weekPercent: week.weekPercent,
      weekDone: week.weekDone,
      weekHint: week.weekHint,
      streakLabel: week.streakLabel,
      weekDaysList: week.weekDaysList
    });
    this.renderPage();

    analytics.track('records_view', { count: this._all.length });

    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 });
    }
  },

  renderPage() {
    const end = (this._page + 1) * PAGE_SIZE;
    this.setData({
      records: this._all.slice(0, end),
      hasMore: end < this._all.length
    });
  },

  onReachBottom() {
    if (this.data.hasMore) {
      this._page++;
      this.renderPage();
    }
  },

  goPlan(e) {
    const planId = e.currentTarget.dataset.id;
    if (!planId) return;
    analytics.track('records_open_plan', { plan_id: planId });
    wx.navigateTo({ url: '/pages/plan-detail/plan-detail?id=' + planId });
  },

  goWeeklyReport() {
    analytics.track('weekly_report_open', { from: 'records' });
    wx.navigateTo({ url: '/pages/weekly-report/weekly-report' });
  },

  goPlans() {
    wx.switchTab({ url: '/pages/plans/plans' });
  },

  onShareAppMessage() {
    return {
      title: 'FitFlow 训练记录 · 每周 3 次，慢慢练出习惯',
      path: 'pages/plans/plans'
    };
  }
});
