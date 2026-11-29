// 营养食材库 · 列表页（分包入口）
const { NUTRITION, searchNutrition } = require('../../utils/nutrition.js');
const { buildNutritionPage } = require('../../utils/nutrition-format.js');

const PAGE_SIZE = 60;

Page({
  data: {
    keyword: '',
    list: [],
    total: 0,
    hasMore: false
  },

  // 当前筛选结果全集（用于分页）
  _all: [],

  onLoad() {
    this._render('');
  },

  _render(q) {
    const state = buildNutritionPage(NUTRITION, q, searchNutrition, PAGE_SIZE);
    this._all = state.all;
    this.setData({
      total: state.total,
      list: state.visible,
      hasMore: state.hasMore
    });
  },

  onSearch(e) {
    const q = (e.detail.value || '').trim();
    this.setData({ keyword: q });
    this._render(q);
  },

  clearKeyword() {
    this.setData({ keyword: '' });
    this._render('');
  },

  onReachBottom() {
    if (!this.data.hasMore) return;
    const next = this.data.list.length + PAGE_SIZE;
    const slice = this._all.slice(0, next);
    this.setData({
      list: slice,
      hasMore: next < this._all.length
    });
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/packageNutrition/pages/detail/detail?id=' + id });
  }
});
