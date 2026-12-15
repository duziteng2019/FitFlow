const exercises = require('../../utils/exercises.js');
const favGuide = require('../../utils/favGuide.js');
const records = require('../../utils/records.js');
const stats = require('../../utils/stats.js');
const analytics = require('../../utils/analytics.js');

const FAV_KEY = 'ff_favorites';
function getFavs() {
  try { return wx.getStorageSync(FAV_KEY) || []; } catch (e) { return []; }
}

Page({
  data: {
    total: 0,
    favCount: 0,
    trainingCount: 0,
    lastTrainingLabel: '暂未训练',
    streak: 0,
    streakLabel: '今天开始',
    bestStreak: 0,
    bestStreakLabel: '',
    weekSessions: 0,
    weekGoal: 3,
    weekPercent: 0,
    weekDone: false,
    weekHint: '再完成 3 次达标',
    weekDaysList: [],
    recentRecords: []
  },

  onShow() {
    const rawRecords = records.getRecords();
    const history = rawRecords.map(records.decorateRecord);
    const week = stats.getStats(rawRecords);
    this.setData({
      total: exercises.EXERCISES.length,
      favCount: getFavs().length,
      trainingCount: history.length,
      lastTrainingLabel: history.length ? history[0].dateLabel.split(' ')[0] : '暂未训练',
      streak: week.streak,
      streakLabel: week.streakLabel,
      bestStreak: week.bestStreak,
      bestStreakLabel: week.bestStreakLabel,
      weekSessions: week.weekSessions,
      weekGoal: week.weekGoal,
      weekPercent: week.weekPercent,
      weekDone: week.weekDone,
      weekHint: week.weekHint,
      weekDaysList: week.weekDaysList,
      recentRecords: history.slice(0, 5)
    });

    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3 });
    }

    const comp = this.selectComponent('#favGuide');
    if (this.data.favCount > 0) {
      // Prompt existing users to keep the mini program entry handy.
      favGuide.tryGuide(comp, {
        text: `你已收藏 ${this.data.favCount} 个动作，添加到「我的小程序」，下次打开更方便。`
      });
    } else if (favGuide.isShareEntry()) {
      favGuide.tryGuide(comp, { text: '把 FitFlow 放进「我的小程序」，下拉就能练，不用再搜。' });
    }
  },

  goPlans() {
    wx.switchTab({ url: '/pages/plans/plans' });
  },

  goWeeklyReport() {
    analytics.track('weekly_report_open', { from: 'profile' });
    wx.navigateTo({ url: '/pages/weekly-report/weekly-report' });
  },

  goFavorites() {
    wx.navigateTo({ url: '/pages/favorites/favorites' });
  },

  goRecords() {
    wx.switchTab({ url: '/pages/records/records' });
  },

  // 转发给好友：个人中心无独立内容，落地到动作库首页
  onShareAppMessage() {
    return {
      title: 'FitFlow 健身动作库 · 千余条动作动态图解与训练计划',
      path: 'pages/index/index'
    };
  },

  // 分享到朋友圈：同样落地到动作库首页，避免入口灰掉
  onShareTimeline() {
    return {
      title: 'FitFlow 健身动作库 · 千余条动作动态图解与训练计划',
      query: ''
    };
  },

  // 原生菜单「收藏」：定制收藏卡片标题
  onAddToFavorites() {
    return { title: 'FitFlow 健身动作库 · 科学训练指南' };
  },

  // 打开数据源仓库
  openRepo() {
    wx.setClipboardData({
      data: 'https://github.com/hasaneyldrm/exercises-dataset',
      success: () => wx.showToast({ title: '仓库链接已复制', icon: 'none' }),
      fail: () => wx.showToast({ title: '请先同意隐私协议后再复制', icon: 'none' })
    });
  },

  // 打开媒体版权方
  openGymvisual() {
    wx.setClipboardData({
      data: 'https://gymvisual.com/',
      success: () => wx.showToast({ title: '版权方链接已复制', icon: 'none' }),
      fail: () => wx.showToast({ title: '请先同意隐私协议后再复制', icon: 'none' })
    });
  }
});
