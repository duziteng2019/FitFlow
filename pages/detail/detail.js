const exercises = require('../../utils/exercises.js');
const favGuide = require('../../utils/favGuide.js');
const analytics = require('../../utils/analytics.js');

const FAV_KEY = 'ff_favorites';
function getFavs() {
  try { return wx.getStorageSync(FAV_KEY) || []; } catch (e) { return []; }
}
function setFavs(arr) {
  wx.setStorageSync(FAV_KEY, arr);
}

// 生成详情页的说明与常见问题：既是给用户看的补充信息，也是可被搜索索引的正文。
function buildFaqs(ex, name) {
  const faqs = [];
  const muscles = (ex.secondaryMusclesLabel || []).join('、');
  faqs.push({
    q: name + '练哪里？',
    a: '主要刺激' + ex.targetLabel + (muscles ? '，同时会带动' + muscles : '') + '。'
  });
  faqs.push({
    q: name + '需要什么器械？',
    a: '使用' + ex.equipmentLabel + '完成，属于' + ex.bodyPartLabel + '训练动作。'
  });
  if (ex.steps && ex.steps.length > 0) {
    faqs.push({
      q: name + '怎么做？',
      a: ex.steps.slice(0, 2).join('。') + '。'
    });
  }
  return faqs;
}

Page({
  data: {
    ex: null,
    fav: false,
    displayName: '',
    faqs: []
  },

  onLoad(query) {
    const ex = exercises.getById(query.id);
    if (ex) {
      const displayName = ex.nameZh || ex.name || '健身动作';
      wx.setNavigationBarTitle({ title: displayName + '标准动作图解' });
      analytics.track('exercise_view', { exercise_id: ex.id, name: displayName });
      this.setData({
        ex: ex,
        fav: getFavs().indexOf(query.id) > -1,
        displayName: displayName,
        faqs: buildFaqs(ex, displayName)
      });
    } else {
      this.setData({ ex: null, fav: false, faqs: [] });
    }
    // P2 浏览计数：每查看一个动作详情 +1
    favGuide.incBrowsedCount();
  },

  onErr() {
    if (!this.data.ex._useStatic && this.data.ex.image) {
      this.setData({ 'ex._useStatic': true });
      return;
    }
    this.setData({ 'ex._mediaError': true });
  },

  toggleFav() {
    const ex = this.data.ex;
    if (!ex) return;
    const id = ex.id;
    const favs = getFavs();
    const has = favs.indexOf(id) > -1;
    const next = has ? favs.filter(x => x !== id) : favs.concat(id);
    setFavs(next);
    this.setData({ fav: !has });
    analytics.track(has ? 'favorite_remove' : 'favorite_add', { exercise_id: id });
    wx.showToast({ title: has ? '已取消收藏' : '已收藏', icon: 'none' });
    // P0：首次收藏成功，趁正向时刻引导添加到我的小程序（轻量模态）
    if (!has) {
      const n = getFavs().length;
      const comp = this.selectComponent('#favGuide');
      favGuide.tryGuide(comp, {
        mode: 'modal',
        title: `已收藏 ${n} 个动作`,
        text: '添加到「我的小程序」，你收藏的动作随时都在，下拉就能练。'
      });
    }
  },

  // 转发给好友：携带动作 id，打开直达对应动作详情
  onShareAppMessage() {
    const ex = this.data.ex;
    analytics.track('share_menu', { page: 'detail', exercise_id: ex ? ex.id : '' });
    if (!ex || !ex.id) {
      return { title: 'FitFlow 健身动作库', path: 'pages/index/index' };
    }
    const share = {
      title: `${ex.name || '健身动作'} · 标准动作动态图解 | FitFlow`,
      path: `pages/detail/detail?id=${ex.id}`
    };
    if (ex.image) share.imageUrl = ex.image;
    return share;
  },

  // 分享到朋友圈：query 携带动作 id，缩略图用动作配图
  onShareTimeline() {
    const ex = this.data.ex;
    if (!ex || !ex.id) {
      return { title: 'FitFlow 健身动作库', query: '' };
    }
    const res = {
      title: `${ex.name || '健身动作'} · 标准动作动态图解`,
      query: `id=${ex.id}`
    };
    if (ex.image) res.imageUrl = ex.image;
    return res;
  },

  // 原生菜单「收藏」：定制收藏卡片
  onAddToFavorites() {
    const ex = this.data.ex;
    const res = { title: (ex && ex.name ? ex.name + ' · ' : '') + 'FitFlow 健身动作库' };
    if (ex && ex.image) res.imageUrl = ex.image;
    return res;
  },

  onShow() {
    // 通过分享卡片进入动作详情：引导添加到我的小程序
    if (favGuide.isShareEntry()) {
      const comp = this.selectComponent('#favGuide');
      favGuide.tryGuide(comp, { text: '喜欢这个动作？添加到「我的小程序」，训练时一点就到 ↗' });
    }
  }
});
