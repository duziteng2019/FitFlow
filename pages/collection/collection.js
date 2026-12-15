// 健身动作专题页：把搜索意图（练胸 / 哑铃 / 拉伸…）落到可直接打开的独立页面。
// 页面内容以文字 + 动作列表为主，便于微信搜一搜抓取，也便于分享直达。

const exercises = require('../../utils/exercises.js');
const collections = require('../../utils/collections.js');
const analytics = require('../../utils/analytics.js');

const PAGE_SIZE = 90;

Page({
  data: {
    headerTitle: '健身动作专题',
    title: '',
    desc: '',
    seoText: '',
    total: 0,
    list: [],
    hasMore: false,
    related: []
  },

  onLoad(query) {
    const model = collections.resolve(query);
    if (model) {
      this._key = model.key;
      this._filter = model.filter;
      this._sharePath = model.sharePath;
      this._shareQuery = model.sharePath.split('?')[1] || '';
      this.setData({
        headerTitle: model.short,
        title: model.title,
        desc: model.desc
      });
      analytics.track('collection_view', { key: model.key, title: model.short });
    } else {
      this._key = 'all';
      this._filter = {};
      this._sharePath = 'pages/collection/collection';
      this._shareQuery = '';
      this.setData({
        headerTitle: '全部动作',
        title: '全部健身动作',
        desc: '按身体部位、训练器械和目标肌群整理的全部健身动作，每个动作都配有动态图解与分步要领。'
      });
      analytics.track('collection_view', { key: 'all', title: '全部动作' });
    }

    if (wx.setNavigationBarTitle) {
      wx.setNavigationBarTitle({ title: this.data.title });
    }
    this.buildRelated();
    this.refresh();
  },

  buildRelated() {
    const related = collections.PRESETS
      .filter(preset => preset.id !== this._key)
      .slice(0, 6)
      .map(preset => ({ id: preset.id, short: preset.short }));
    this.setData({ related: related });
  },

  refresh() {
    this._all = exercises.filterList(this._filter);
    this._page = 0;
    this.setData({
      total: this._all.length,
      seoText: '本页整理了 ' + this._all.length + ' 个相关动作。每个动作都标注了身体部位、训练器械和目标肌群，并配有动态图解与分步要领。你可以点开任意动作查看标准姿势，也可以返回首页继续按部位或器械筛选。'
    });
    this.renderPage();
  },

  renderPage() {
    const end = (this._page + 1) * PAGE_SIZE;
    this.setData({
      list: this._all.slice(0, end),
      hasMore: end < this._all.length
    });
  },

  onReachBottom() {
    if (this.data.hasMore) {
      this._page++;
      this.renderPage();
    }
  },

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
    wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
  },

  goPreset(e) {
    const id = e.currentTarget.dataset.id;
    analytics.track('collection_open', { preset: id, from: this._key });
    wx.redirectTo({ url: '/pages/collection/collection?preset=' + id });
  },

  onShareAppMessage() {
    analytics.track('share_menu', { page: 'collection', key: this._key });
    return {
      title: this.data.title + ' | FitFlow',
      path: this._sharePath
    };
  },

  onShareTimeline() {
    return {
      title: this.data.title,
      query: this._shareQuery
    };
  },

  onAddToFavorites() {
    return { title: this.data.title + ' · FitFlow' };
  }
});
