const exercises = require('../../utils/exercises.js');
const plans = require('../../utils/plans.js');
const training = require('../../utils/training.js');
const favGuide = require('../../utils/favGuide.js');
const analytics = require('../../utils/analytics.js');

Page({
  data: {
    plan: null,
    exercises: []
  },

  onLoad(query) {
    const plan = plans.getPlanById(query.id);
    if (!plan) {
      this.setData({ plan: null });
      return;
    }
    const list = plan.exercises.map(block => {
      const exercise = exercises.getById(block.exerciseId);
      if (!exercise) return null;
      return Object.assign({}, exercise, block, {
        blockTarget: training.getBlockTargetText(block)
      });
    }).filter(Boolean);
    wx.setNavigationBarTitle({ title: plan.name });
    analytics.track('plan_view', {
      plan_id: plan.id,
      from_share: favGuide.isShareEntry() ? 1 : 0
    });
    this.setData({ plan: plan, exercises: list });
  },

  onImgError(e) {
    const id = e.currentTarget.dataset.id;
    const idx = this.data.exercises.findIndex(it => it.id === id);
    if (idx > -1) {
      const patch = {};
      patch['exercises[' + idx + ']._err'] = true;
      this.setData(patch);
    }
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/detail/detail?id=${id}` });
  },

  startTrain() {
    const first = this.data.exercises[0];
    if (!first) return;
    analytics.track('training_click', { plan_id: this.data.plan.id, from: 'plan_detail' });
    wx.navigateTo({ url: `/pages/training/training?id=${this.data.plan.id}` });
  },

  goPlans() {
    wx.navigateBack({ delta: 1 });
  },

  onShow() {
    // 通过分享卡片进入计划详情：引导添加到我的小程序
    if (favGuide.isShareEntry()) {
      const comp = this.selectComponent('#favGuide');
      favGuide.tryGuide(comp, { text: '喜欢这份计划？添加到「我的小程序」，随时回看。' });
    }
  },

  // 滑到底部（完成浏览计划）：轻提示收藏
  onReachBottom() {
    const comp = this.selectComponent('#favGuide');
    favGuide.tryGuide(comp, { text: '把这份计划存进「我的小程序」，下次一点就开练。' });
  },

  // 转发给好友：携带计划 id，打开直达对应计划详情
  onShareAppMessage() {
    const plan = this.data.plan;
    analytics.track('share_menu', { page: 'plan_detail', plan_id: plan ? plan.id : '' });
    if (!plan || !plan.id) {
      return { title: 'FitFlow 训练计划', path: 'pages/plans/plans' };
    }
    const first = this.data.exercises[0];
    const share = {
      title: `${plan.name} · ${plan.duration}，跟我一起练`,
      path: `pages/plan-detail/plan-detail?id=${plan.id}`
    };
    if (first && first.image) share.imageUrl = first.image;
    return share;
  },

  // 分享到朋友圈：query 携带计划 id
  onShareTimeline() {
    const plan = this.data.plan;
    if (!plan || !plan.id) {
      return { title: 'FitFlow 训练计划', query: '' };
    }
    const first = this.data.exercises[0];
    const res = {
      title: `${plan.name} · ${plan.duration}跟练计划`,
      query: `id=${plan.id}`
    };
    if (first && first.image) res.imageUrl = first.image;
    return res;
  },

  // 原生菜单「收藏」：定制收藏卡片标题
  onAddToFavorites() {
    const plan = this.data.plan;
    const res = { title: (plan && plan.name ? plan.name + ' · ' : '') + 'FitFlow 训练计划' };
    return res;
  }
});
