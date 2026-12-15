const exercises = require('../../utils/exercises.js');
const collections = require('../../utils/collections.js');
const favGuide = require('../../utils/favGuide.js');
const analytics = require('../../utils/analytics.js');

const FAV_KEY = 'ff_favorites';
function getFavs() {
  try { return wx.getStorageSync(FAV_KEY) || []; } catch (e) { return []; }
}

// 每页条数：控制单次 setData 传输量
const PAGE_SIZE = 120;

Page({
  data: {
    list: [],
    total: 0,
    hasMore: false,
    suggestions: []
  },

  onShow() {
    this._all = getFavs()
      .map(id => exercises.getListById(id))
      .filter(Boolean);
    this._page = 0;
    this.setData({
      total: this._all.length,
      suggestions: this._all.length === 0 ? this.buildSuggestions() : []
    });
    this.renderPage();
    analytics.track('favorites_view', { count: this._all.length });

    if (favGuide.isShareEntry()) {
      const comp = this.selectComponent('#favGuide');
      favGuide.tryGuide(comp, { text: '把 FitFlow 放进「我的小程序」，下拉就能练，不用再搜。' });
    }
  },

  // 空收藏时给新用户一组可直接点开的徒手动作，避免整页空白。
  buildSuggestions() {
    const preset = collections.getPreset('home-10');
    const filter = preset ? preset.filter : { equipment: 'body weight' };
    const favorites = getFavs();
    return exercises.filterList(filter)
      .filter(item => favorites.indexOf(item.id) === -1)
      .slice(0, 6);
  },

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

  goSuggest(e) {
    const id = e.currentTarget.dataset.id;
    analytics.track('favorites_suggestion_open', { exercise_id: id });
    wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
  },

  onSuggestImgError(e) {
    const id = e.currentTarget.dataset.id;
    const idx = this.data.suggestions.findIndex(it => it.id === id);
    if (idx > -1) {
      const patch = {};
      patch['suggestions[' + idx + ']._err'] = true;
      this.setData(patch);
    }
  },

  goLibrary() {
    analytics.track('favorites_empty_cta', { target: 'library' });
    wx.switchTab({ url: '/pages/index/index' });
  },

  goPlans() {
    analytics.track('favorites_empty_cta', { target: 'plans' });
    wx.switchTab({ url: '/pages/plans/plans' });
  },

  // 转发给好友：个人收藏页无独立内容，落地到动作库首页并引导收藏功能
  onShareAppMessage() {
    return {
      title: 'FitFlow 健身动作库 · 一键收藏你喜欢的标准动作',
      path: 'pages/index/index'
    };
  },

  // 分享到朋友圈：同样落地到动作库首页，避免入口灰掉
  onShareTimeline() {
    return {
      title: 'FitFlow 健身动作库 · 一键收藏标准动作',
      query: ''
    };
  },

  // 原生菜单「收藏」：定制收藏卡片标题
  onAddToFavorites() {
    return { title: 'FitFlow 我的收藏 · 一键收藏标准动作' };
  }
});
