// 营养食材详情（分包页）
const { getById } = require('../../utils/nutrition.js');
const { sodiumToMg } = require('../../utils/nutrition-format.js');

Page({
  data: {
    item: null
  },

  onLoad(opt) {
    const id = Number(opt.id);
    const source = getById(id);
    if (!source) {
      wx.setNavigationBarTitle({ title: '食材详情' });
      this.setData({ item: null });
      return;
    }
    const item = Object.assign({}, source);
    // Normalize empty values and convert stored sodium grams to milligrams.
    ['protein', 'carbs', 'fat', 'fiber', 'sodium'].forEach(function (k) {
      if (item[k] === null || item[k] === undefined) item[k] = '—';
    });
    item.sodium = sodiumToMg(source.sodium);
    wx.setNavigationBarTitle({ title: item.name });
    this.setData({ item: item });
  }
});
